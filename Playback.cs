using System;
using System.Diagnostics;
using System.Windows.Forms;
using NAudio.CoreAudioApi;
using NAudio.Wave;

// Windows performs mixing and sample-rate conversion before sending 16-bit mono packets.
// Only the active playback session is allowed to enqueue audio for recognition.
sealed class Playback : IDisposable {
    readonly Action<string> send;
    readonly Control window;
    readonly MMDeviceEnumerator devices=new MMDeviceEnumerator();
    readonly Stopwatch clock=Stopwatch.StartNew();
    readonly Timer pulse = new Timer { Interval=40 };
    WasapiLoopbackCapture input;
    MMDevice endpoint;
    string deviceId;
    long lastPacket, lastCheck, lastSilence;
    bool disposed;
    static readonly string quiet="pcm:"+Convert.ToBase64String(new byte[1280]);
    public Playback(Control host,Action<string> receiver){
        window=host;send=receiver;pulse.Tick+=Poll;
    }
    public void Start(){
        Connect();
        send("loop:started");pulse.Start();
    }
    void Connect(){
        Detach();
        endpoint=devices.GetDefaultAudioEndpoint(DataFlow.Render,Role.Multimedia);
        deviceId=endpoint.ID;
        var capture=new WasapiLoopbackCapture(endpoint);
        input=capture;
        capture.WaveFormat=new WaveFormat(16000,16,1);
        capture.DataAvailable+=Receive;
        capture.RecordingStopped+=Ended;
        capture.StartRecording();
        lastCheck=lastPacket=lastSilence=clock.ElapsedMilliseconds;
    }
    void Receive(object sender,WaveInEventArgs args){
        if(args.BytesRecorded<2||window.IsDisposed||!window.IsHandleCreated)return;
        var encoded="pcm:"+Convert.ToBase64String(args.Buffer,0,args.BytesRecorded);
        try{
            window.BeginInvoke(new Action(delegate{
                if(disposed||sender!=input)return;
                lastPacket=lastSilence=clock.ElapsedMilliseconds;
                send(encoded);
            }));
        }catch(InvalidOperationException){}
    }
    void Poll(object sender,EventArgs e){
        if(disposed)return;
        long now=clock.ElapsedMilliseconds;
        // A silent playback endpoint can stop delivering packets. Keep VAD and finalization alive.
        if(now-lastPacket>=145){
            int n=(int)Math.Min(8,(now-lastSilence)/40);
            if(n>0){lastSilence+=n*40;for(int i=0;i<n;i++)send(quiet);}
        }
        if(now-lastCheck<1100)return;
        lastCheck=now;
        try{
            string id;
            using(var device=devices.GetDefaultAudioEndpoint(DataFlow.Render,Role.Multimedia)){id=device.ID;}
            if(id!=deviceId)Connect();
        }catch(Exception){Unavailable();}
    }
    void Ended(object sender,StoppedEventArgs e){
        if(disposed||sender!=input)return;
        try{
            string id;
            using(var device=devices.GetDefaultAudioEndpoint(DataFlow.Render,Role.Multimedia)){id=device.ID;}
            if(id==deviceId){Unavailable();return;}
            Connect();
        }catch(Exception){Unavailable();}
    }
    void Unavailable(){
        if(disposed)return;
        Dispose();send("loop:error:The playback device is unavailable. Check your Windows output and start captions again.");
    }
    void Detach(){
        var old=input;input=null;
        if(old!=null){
            old.DataAvailable-=Receive;old.RecordingStopped-=Ended;
            try{old.Dispose();}catch(Exception){}
        }
        if(endpoint!=null){endpoint.Dispose();endpoint=null;}
    }
    public void Dispose(){
        if(disposed)return;
        disposed=true;pulse.Stop();pulse.Dispose();
        Detach();devices.Dispose();
    }
}
