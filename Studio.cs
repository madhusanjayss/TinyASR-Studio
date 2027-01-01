using System;
using System.IO;
using System.Text;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Reflection;
[assembly: AssemblyTitle("TinyASR Studio")]
[assembly: AssemblyDescription("Local speech recognition with live 2D and 3D views")]
[assembly: AssemblyVersion("1.1.0.0")]
class Studio : Form
{
    const string Origin = "https://studio.tinyasr.example/";
    const string AppName = "TinyASR Studio";
    readonly WebView2 browser = new WebView2();
    readonly Captions captions = new Captions();
    Playback playback;
    bool permitMic;
    string appDir = AppDomain.CurrentDomain.BaseDirectory;
    [STAThread] static void Main(){
#if CHECK
        Application.ThreadException+=delegate(object s,System.Threading.ThreadExceptionEventArgs e){
            File.AppendAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,@"..\overlay-test.txt"),e.Exception.ToString());Application.Exit();
        };
#endif
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Studio());
    }
    Studio(){
        Text=AppName+" - Loading";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;
        AutoScaleMode=AutoScaleMode.None;
        var area=Screen.PrimaryScreen.WorkingArea;
        var scale=1f;
        using(var g=Graphics.FromHwnd(IntPtr.Zero)){scale=g.DpiX/96f;}
        MinimumSize=new Size(Math.Min((int)(780*scale),area.Width),Math.Min((int)(590*scale),area.Height));
        Size=new Size(Math.Min((int)(1210*scale),area.Width-40),Math.Min((int)(830*scale),area.Height-36));
        BackColor=Color.FromArgb(246,246,251);
        browser.DefaultBackgroundColor=BackColor;
        browser.Dock=DockStyle.Fill;
        Controls.Add(browser);
        FormClosing+=delegate{StopPlayback();captions.Clear();captions.Close();};
        Shown+=Open;
#if CHECK
        Opacity=0;ShowInTaskbar=false;
#endif
    }
    async void Open(object sender,EventArgs e){
        try{
            string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"TinyASR Studio","WebView");
            var opt=new CoreWebView2EnvironmentOptions();
#if CHECK
            profile=Path.GetFullPath(Path.Combine(appDir,@"..\test-profile"));
            opt.AdditionalBrowserArguments="--mute-audio --use-fake-device-for-media-stream --use-file-for-fake-audio-capture=\""+Path.Combine(appDir,@"app\sample.wav")+"\"";
#endif
            var env=await CoreWebView2Environment.CreateAsync(null,profile,opt);
            await browser.EnsureCoreWebView2Async(env);
            var w=browser.CoreWebView2;
            w.SetVirtualHostNameToFolderMapping("studio.tinyasr.example",Path.Combine(appDir,"app"),CoreWebView2HostResourceAccessKind.Deny);
            w.Settings.AreDefaultContextMenusEnabled=false;
            w.Settings.AreDevToolsEnabled=false;
            w.Settings.AreBrowserAcceleratorKeysEnabled=false;
            w.Settings.IsStatusBarEnabled=false;
            w.Settings.IsSwipeNavigationEnabled=false;
            w.Settings.IsZoomControlEnabled=false;
            w.Settings.IsGeneralAutofillEnabled=false;
            w.Settings.IsPasswordAutosaveEnabled=false;
            w.Settings.AreHostObjectsAllowed=false;
            w.NavigationStarting+=(a,b)=>{b.Cancel=b.Uri!=Origin+"index.html";};
            w.NewWindowRequested+=(a,b)=>{b.Handled=true;};
            w.PermissionRequested+=Ask;
            w.ProcessFailed+=delegate(object obj,CoreWebView2ProcessFailedEventArgs err){
                if(err.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited||
                   err.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited){
                    StopPlayback();captions.Clear();
                }
            };
            w.NavigationCompleted+=delegate{StopPlayback();captions.Clear();};
            w.WebMessageReceived+=Message;
            w.Navigate(Origin+"index.html");
#if CHECK
            await Test(w);
#endif
        }catch(Exception ex){
#if CHECK
            Log(ex.ToString());Close();
#else
            MessageBox.Show(this,"Could not open TinyASR Studio.\r\n"+ex.Message,AppName,MessageBoxButtons.OK,MessageBoxIcon.Error);
            Close();
#endif
        }
    }
    void Ask(object sender,CoreWebView2PermissionRequestedEventArgs e){
        e.SavesInProfile=false;
        e.State=CoreWebView2PermissionState.Deny;
        if(!e.Uri.StartsWith(Origin,StringComparison.OrdinalIgnoreCase))return;
        if(e.PermissionKind!=CoreWebView2PermissionKind.Microphone)return;
#if CHECK
        Log("Synthetic microphone request "+e.Uri);permitMic=true;
#else
        if(!permitMic){
            var deferral=e.GetDeferral();
            BeginInvoke(new Action(delegate(){
                try{
                    permitMic=MessageBox.Show(this,"Allow TinyASR Studio to use the default microphone in this window?\r\n\r\nSpeech is processed on this PC. Click Stop microphone to end capture.",AppName,MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes;
                    if(permitMic)e.State=CoreWebView2PermissionState.Allow;
                }finally{deferral.Complete();}
            }));
            return;
        }
#endif
        if(permitMic)e.State=CoreWebView2PermissionState.Allow;
    }
    void StopPlayback(){
        if(playback!=null){playback.Dispose();playback=null;}
    }
    void Send(string value){
        if(!IsDisposed&&browser.CoreWebView2!=null)browser.CoreWebView2.PostWebMessageAsString(value);
    }
    void Message(object sender, CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source!=Origin+"index.html")return;
        string data=e.TryGetWebMessageAsString();
        if(data=="ready:1.1"){Text=AppName+" - Live captions";return;}
        if(String.IsNullOrWhiteSpace(data)||data.Length<=5)return;
        if(data=="loop:stop"){StopPlayback();Send("loop:stopped");return;}
        if(data=="loop:start"){
            try{
                StopPlayback();playback=new Playback(this,Send);playback.Start();
            }catch(Exception ex){
#if CHECK
                Log(ex.ToString());
#else
                System.Diagnostics.Debug.WriteLine(ex.Message);
#endif
                StopPlayback();Send("loop:error:Could not start system audio. Select a shared playback device in Windows and try again.");
            }
            return;
        }
        if(data.StartsWith("style:",StringComparison.Ordinal)){captions.Configure(data.Substring(6).Split('|'));return;}
        if(data=="overlay:hide"){captions.Clear();return;}
        if(data=="overlay:preview"){captions.Preview();return;}
        if(data.StartsWith("line:",StringComparison.Ordinal)){
            int sep=data.IndexOf(':',5);
            if(sep>5)captions.Receive(data.Substring(5,sep-5),data.Substring(sep+1));
            return;
        }
        BeginInvoke(new Action(delegate(){
            try{
                if(data.StartsWith("save:",StringComparison.Ordinal)){
                    using(var d=new SaveFileDialog()){
                        d.Filter="Text document (*.txt)|*.txt";
                        d.DefaultExt="txt";d.AddExtension=true;
                        d.Title="Save transcript";
                        d.FileName="TinyASR "+DateTime.Now.ToString("yyyy-MM-dd HH-mm-ss")+".txt";
                        d.OverwritePrompt=true;
                        if(d.ShowDialog(this)!=DialogResult.OK)return;
                        File.WriteAllText(d.FileName,data.Substring(5).Replace("\r\n","\n").Replace("\n","\r\n"),new UTF8Encoding(true));
                        browser.CoreWebView2.PostWebMessageAsString("Transcript saved");
                    }
                }else if(data.StartsWith("copy:",StringComparison.Ordinal)){
                    Clipboard.SetText(data.Substring(5));browser.CoreWebView2.PostWebMessageAsString("Transcript copied");
                }
            }catch(Exception ex){MessageBox.Show(this,ex.Message,AppName,MessageBoxButtons.OK,MessageBoxIcon.Warning);}
        }));
    }
#if CHECK
    void Log(string text){File.AppendAllText(Path.GetFullPath(Path.Combine(appDir,@"..\loop-test.txt")),text+Environment.NewLine);}
    async Task Test(CoreWebView2 w){
        for(int i=0;i<100;i++){
            await Task.Delay(250);
            if(await w.ExecuteScriptAsync("!!document.querySelector('#mic:enabled')")=="true")break;
        }
        string state="[phase,mode,overlay,source,document.querySelector('#alert span').textContent,document.querySelector('time').textContent,document.querySelector('#steps').textContent,detected,/every voice/i.test(txt()),/different sound/i.test(txt()),visibleLines.length]";
        Log("Ready "+await w.ExecuteScriptAsync(state));
        using(var devices=new NAudio.CoreAudioApi.MMDeviceEnumerator())
        using(var dev=devices.GetDefaultAudioEndpoint(NAudio.CoreAudioApi.DataFlow.Render,NAudio.CoreAudioApi.Role.Multimedia)){
            for(int i=0;i<10;i++){
                if(dev.AudioMeterInformation.MasterPeakValue>0.0001){Log("Existing playback, skipping audio check");Close();return;}
                await Task.Delay(50);
            }
        }
        await w.ExecuteScriptAsync("$('systemMode').click();if(!overlay)$('floating').click();$('mic').click()");
        await Task.Delay(650);
        Log("Starting "+await w.ExecuteScriptAsync(state));
        using(var sound=new System.Media.SoundPlayer(Path.Combine(appDir,@"..\quiet-test.wav"))){
            sound.Load();sound.Play();WindowState=FormWindowState.Minimized;
            await Task.Delay(3450);
            Log("Playing "+await w.ExecuteScriptAsync(state));
            await Task.Delay(1350);
        }
        Log("After "+await w.ExecuteScriptAsync(state));
        await w.ExecuteScriptAsync("if(phase==='live')stop()");
        await Task.Delay(1500);
        Log("Final "+await w.ExecuteScriptAsync(state));
        Log("Finished");Close();
    }
#endif
}

