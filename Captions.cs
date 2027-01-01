using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using System.Windows.Threading;
using System.Runtime.InteropServices;
using System.Globalization;
using System.Diagnostics;

// The overlay is independent of the main form, including when that form is minimized.
sealed class Captions : Window
{
    const int GWL_EXSTYLE=-20, TRANSPARENT=0x20, TOOLWINDOW=0x80, NOACTIVATE=0x08000000;
    [DllImport("user32.dll",EntryPoint="GetWindowLongW")] static extern int WindowFlags(IntPtr h,int n);
    [DllImport("user32.dll",EntryPoint="SetWindowLongW")] static extern int SetStyle(IntPtr h,int n,int flags);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr pos, int x, int y, int w, int height,uint flags);
    readonly string[] fonts={"Segoe UI Black","Segoe UI","Arial","Calibri","Verdana","Tahoma","Trebuchet MS","Georgia","Comic Sans MS"};
    readonly string[] motions={"Float","Pop","Slide","Fade","None"};
    string font="Segoe UI Black",motion="Float",caption="",key="";
    int size=32, seconds=4;
    readonly Canvas panel=new Canvas {IsHitTestVisible=false};
    readonly Canvas letters=new Canvas {IsHitTestVisible=false};
    readonly ScaleTransform zoom=new ScaleTransform(1,1);
    readonly TranslateTransform shift=new TranslateTransform();
    readonly Path edge=new Path(),rim=new Path(),face=new Path();
    readonly Stopwatch clock=Stopwatch.StartNew();
    readonly DispatcherTimer ticker=new DispatcherTimer();
    readonly List<KeyValuePair<string,string>> pending=new List<KeyValuePair<string,string>>();
    long started,updated;
    bool exiting,testing;
    public bool Enabled {get;private set;}
    public Captions(){
#if CHECK
        Opacity=0;
#endif
        Title="TinyASR floating captions";
        WindowStyle=WindowStyle.None;ResizeMode=ResizeMode.NoResize;
        AllowsTransparency=true;Background=Brushes.Transparent;ShowInTaskbar=false;
        ShowActivated=false;Topmost=true;Focusable=false;IsHitTestVisible=false;
        WindowStartupLocation=WindowStartupLocation.Manual;
        SourceInitialized+=delegate{
            IntPtr h=new WindowInteropHelper(this).Handle;
            SetStyle(h,GWL_EXSTYLE,WindowFlags(h,GWL_EXSTYLE)|TRANSPARENT|TOOLWINDOW|NOACTIVATE);
            HwndSource.FromHwnd(h).AddHook(HandleWindowMessage);
        };
        edge.Stroke=new SolidColorBrush(Color.FromArgb(135,8,40,112));
        edge.StrokeLineJoin=rim.StrokeLineJoin=face.StrokeLineJoin=PenLineJoin.Round;
        edge.RenderTransform=new TranslateTransform(0,1.6);
        rim.Stroke=Brushes.White;
        face.Fill=new LinearGradientBrush(Color.FromRgb(38,165,255),Color.FromRgb(15,86,242),90);
        face.Stroke=new SolidColorBrush(Color.FromRgb(20,108,238));
        letters.Children.Add(edge);letters.Children.Add(rim);letters.Children.Add(face);
        TransformGroup group=new TransformGroup();group.Children.Add(zoom);group.Children.Add(shift);
        letters.RenderTransform=group;
        panel.Children.Add(letters);Content=panel;
        ticker.Interval=TimeSpan.FromMilliseconds(60);ticker.Tick+=Tick;
        SizeToContent=SizeToContent.Manual;
        PositionOverlay();
    }
    IntPtr HandleWindowMessage(IntPtr hwnd,int msg,IntPtr w,IntPtr l,ref bool handled){
        if(msg==0x84){handled=true;return new IntPtr(-1);}
        if(msg==0x7E||msg==0x1A)Dispatcher.BeginInvoke(new Action(delegate{if(IsVisible){PositionOverlay();Draw();}}));
        return IntPtr.Zero;
    }
    void PositionOverlay(){
        Rect area=SystemParameters.WorkArea;
        Width=Math.Max(240,Math.Min(area.Width-54, Math.Min(660,Math.Max(435,area.Width*.38))));
        Height=Math.Min(310,area.Height*.48);
        Left=area.Right-Width-16;Top=area.Top+11;
        panel.Width=letters.Width=Width;panel.Height=letters.Height=Height;
        zoom.CenterX=Width-16;zoom.CenterY=37;
    }
    public void Configure(string[] values){
        if(values.Length!=5)return;
        bool on=values[0]=="1";int number;
        if(Array.IndexOf(fonts,values[1])>=0)font=values[1];
        if(Array.IndexOf(motions,values[2])>=0)motion=values[2];
        if(int.TryParse(values[3],out number))size=Math.Min(46,Math.Max(20,number));
        if(int.TryParse(values[4],out number))seconds=Math.Min(10,Math.Max(2,number));
        Enabled=on;
        if(!on){Clear();return;}
        if(IsVisible){Draw();Animate();updated=clock.ElapsedMilliseconds;}
    }
    FormattedText Shape(string value){
        bool rtl=false;
        foreach(char ch in value){
            if(!char.IsLetter(ch))continue;
            rtl=ch>=0x590&&ch<0x900;break;
        }
        Typeface type=new Typeface(new FontFamily(font),FontStyles.Normal,
            font=="Segoe UI Black"?FontWeights.Black:FontWeights.Bold,FontStretches.Normal);
        FormattedText ft=new FormattedText(value,CultureInfo.CurrentUICulture,
            rtl?FlowDirection.RightToLeft:FlowDirection.LeftToRight,type,size,Brushes.White,1.0);
        ft.MaxTextWidth=Width-38;ft.TextAlignment=rtl?TextAlignment.Left:TextAlignment.Right;
        ft.Trimming=TextTrimming.None;return ft;
    }
    void Draw(){
        // As long sentences grow, show the most recent whole words without splitting a text element.
        string t=caption;
        var ft=Shape(t);
        double fit=Math.Min(Height-34,size*5.1);
        if(ft.Height>fit){
            var indices=StringInfo.ParseCombiningCharacters(t);
            int low=0,high=indices.Length-1;
            while(low<high){
                int mid=(low+high)/2;
                if(Shape("… "+t.Substring(indices[mid])).Height>fit)low=mid+1;
                else high=mid;
            }
            int offset=indices[low],space=t.IndexOf(' ',offset);
            if(space>=offset&&space-offset<18&&space<t.Length-6)offset=space+1;
            ft=Shape("… "+t.Substring(offset).TrimStart());
        }
        var geom=ft.BuildGeometry(new Point(0,0));
        Rect b=geom.Bounds;
        if(b.IsEmpty)return;
        geom.Transform=new TranslateTransform(Width-16-b.Right,15-b.Top);
        geom.Freeze();edge.Data=rim.Data=face.Data=geom;
        edge.StrokeThickness=size*.209;rim.StrokeThickness=size*.153;
        face.StrokeThickness=size*.020;
    }
    void Tween(Animatable obj,DependencyProperty property,double from,double to,int ms,bool pop){
        DoubleAnimation anim=new DoubleAnimation(from,to,TimeSpan.FromMilliseconds(ms));
        if(pop)anim.EasingFunction=new BackEase {Amplitude=.58,EasingMode=EasingMode.EaseOut};
        else anim.EasingFunction=new CubicEase {EasingMode=EasingMode.EaseOut};
        obj.BeginAnimation(property,anim);
    }
    void Animate(){
        exiting=false;
        letters.BeginAnimation(UIElement.OpacityProperty,null);letters.Opacity=1;
        zoom.BeginAnimation(ScaleTransform.ScaleXProperty,null);zoom.BeginAnimation(ScaleTransform.ScaleYProperty,null);
        shift.BeginAnimation(TranslateTransform.XProperty,null);shift.BeginAnimation(TranslateTransform.YProperty,null);
        if(motion=="None")return;
        letters.BeginAnimation(UIElement.OpacityProperty,new DoubleAnimation(.10,1,TimeSpan.FromMilliseconds(motion=="Fade"?285:165)));
        if(motion=="Float")Tween(shift,TranslateTransform.YProperty,18,0,420,false);
        if(motion=="Slide")Tween(shift,TranslateTransform.XProperty,42,0,325,false);
        if(motion=="Pop"){
            Tween(zoom,ScaleTransform.ScaleXProperty,.79,1,340,true);
            Tween(zoom,ScaleTransform.ScaleYProperty,.79,1,340,true);
        }
    }
    public void Preview(){
        if(IsVisible&&!testing)return;
        Clear();testing=true;Present("preview","Your words float here.");
    }
    public void Receive(string id,string text){
        if(!Enabled||String.IsNullOrWhiteSpace(text)||text.Length>16000)return;
        if(testing)Clear();
        if(key==id&&IsVisible){
            if(caption!=text){caption=text;Draw();updated=clock.ElapsedMilliseconds;if(exiting)Animate();}
            return;
        }
        if(pending.Count>0||IsVisible&&clock.ElapsedMilliseconds-started<620){
            int i=pending.FindIndex(p=>p.Key==id);
            var row=new KeyValuePair<string,string>(id,text);
            if(i>=0)pending[i]=row;
            else{pending.Add(row);if(pending.Count>3)pending.RemoveAt(0);}
            return;
        }
        Present(id,text);
    }
    void Present(string id,string text){
        key=id;caption=text;updated=started=clock.ElapsedMilliseconds;
        PositionOverlay();Draw();Animate();
        if(!IsVisible)Show();
        SetWindowPos(new WindowInteropHelper(this).Handle,new IntPtr(-1),0,0,0,0,0x13);
        ticker.Start();
    }
    void Tick(object s,EventArgs e){
        long now=clock.ElapsedMilliseconds;
        if(pending.Count>0&&now-started>=620){
            var next=pending[0];pending.RemoveAt(0);Present(next.Key,next.Value);return;
        }
        long elapsed=now-updated-(testing?2600:seconds*1000);
        if(elapsed<0)return;
        if(motion=="None"||elapsed>280){Clear();return;}
        if(exiting)return;
        exiting=true;
        letters.BeginAnimation(UIElement.OpacityProperty,new DoubleAnimation(1,0,TimeSpan.FromMilliseconds(235)));
        if(motion=="Float")Tween(shift,TranslateTransform.YProperty,0,-12,250,false);
    }
    public void Clear(){
        ticker.Stop();if(IsVisible)Hide();
        caption=key="";testing=exiting=false;pending.Clear();edge.Data=rim.Data=face.Data=null;
    }
#if CHECK
    public string Inspect(string path){
        IntPtr h=new WindowInteropHelper(this).Handle;
        if(!IsVisible||h==IntPtr.Zero||face.Data==null)return "hidden";
        var snap=new System.Windows.Media.Imaging.RenderTargetBitmap((int)Width,(int)Height,96,96,PixelFormats.Pbgra32);
        snap.Render(panel);
        var enc=new System.Windows.Media.Imaging.PngBitmapEncoder();
        enc.Frames.Add(System.Windows.Media.Imaging.BitmapFrame.Create(snap));
        using(var f=System.IO.File.Create(path))enc.Save(f);
        return String.Format("{0} / {1} / {2} / pos {3:0}x{4:0} / styles {5:x} / {6}",font,motion,size,Left,Top,WindowFlags(h,GWL_EXSTYLE),caption);
    }
#endif
}

