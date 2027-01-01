const fs=require('fs'),{PNG}=require('pngjs'),{execFileSync}=require('child_process');
process.chdir(__dirname);
const sizes=[16,24,32,48,64,128,256],header=Buffer.alloc(6+sizes.length*16),images=[];
header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);
let offset=header.length;
for(let i=0;i<sizes.length;i++){
  const n=sizes[i],p=new PNG({width:n,height:n}),idx=6+16*i;
  for(let j=0;j<n;j++)for(let k=0;k<n;k++){
    const x=((k+.5)/n-.5)*36,y=((j+.5)/n-.5)*36,l=(j*n+k)*4,t=(k+j)/2/n;
    const corners=Math.hypot(Math.max(0,Math.abs(x)-7),Math.max(0,Math.abs(y)-7));
    const white=[9,17,25,14,7].some((a,g)=>Math.hypot(x-(g-2)*5.5,Math.max(0,Math.abs(y)-(a-3)/2))<1.5);
    p.data[l]=white?255:Math.round(135-t*52);p.data[l+1]=white?255:Math.round(100-t*61);p.data[l+2]=white?255:Math.round(255-41*t);p.data[l+3]=Math.round(255*Math.min(1,Math.max(0,(10.6-corners)*n/36+.5)));
  }
  const b=PNG.sync.write(p);images.push(b);
  header[idx]=header[idx+1]=n%256;header.writeUInt16LE(1,idx+4);header.writeUInt16LE(32,idx+6);header.writeUInt32LE(b.length,idx+8);header.writeUInt32LE(offset,idx+12);offset+=b.length;
}
fs.writeFileSync('studio.ico',Buffer.concat([header,...images]));
for(let name of fs.readdirSync('ui'))fs.copyFileSync('ui/'+name,'build/app/'+name);
for(let check of [false]){
  const args=['/nologo','/target:winexe','/optimize+','/platform:x64','/win32icon:studio.ico','/win32manifest:studio.manifest','/reference:build/Microsoft.Web.WebView2.Core.dll','/reference:build/Microsoft.Web.WebView2.WinForms.dll','/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/out:build/'+(check?'Check':'TinyASR Studio')+'.exe'];
  if(check)args.push('/define:CHECK');
  const framework='C:/Windows/Microsoft.NET/Framework64/v4.0.30319/';
  for(const lib of ['netstandard','System.Xaml','WPF/PresentationFramework','WPF/PresentationCore','WPF/WindowsBase'])args.push('/reference:'+framework+lib+'.dll');
  args.push('/reference:build/NAudio.Core.dll','/reference:build/NAudio.Wasapi.dll','/codepage:65001');
  execFileSync(framework+'csc.exe',[...args,'Studio.cs','Captions.cs','Playback.cs'],{stdio:'inherit'});
}

