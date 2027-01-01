'use strict';
function createViews(){
  const el=id=>document.getElementById(id);
  const wave=el('wave'),mini=el('mini'),flat=el('flat'),space=el('space');
  const clip=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
  const colors=[[17,19,45],[42,34,95],[89,54,184],[124,89,242],[73,153,246],[45,214,222],[116,255,222],[255,243,163]];
  const palette=Array.from({length:256},(_,i)=>{
    const t=i/255*(colors.length-1),a=Math.min(colors.length-2,Math.floor(t));
    return colors[a].map((v,j)=>Math.round(v+(colors[a+1][j]-v)*(t-a)));
  });
  const rgb=palette.map(c=>'rgb('+c.join(',')+')');
  function size(c){
    const b=c.getBoundingClientRect(),w=b.width,h=b.height,r=Math.min(2,devicePixelRatio||1);
    if(!w||!h) return null;
    const cw=Math.round(w*r),ch=Math.round(h*r);
    if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
    const ctx=c.getContext('2d');ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);
    return [ctx,w,h];
  }
  function line(ctx,x1,y1,x2,y2){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function grad(ctx,w,stops){
    const g=ctx.createLinearGradient(0,0,w,0);
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g;
  }
  function idle(ctx,w,h){
    const y0=h*.505;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const ink=grad(ctx,w,['#423580','#8955f9','#c775ff','#8750ff','#429dff','#30e4d8','#296f86']);
    ctx.strokeStyle=ink;
    const bell=(x,a,b)=>Math.exp(-((x-a)**2)/b);
    for(let k=0;k<3;k++){
      const count=k===2?22:38;
      for(let i=0;i<count;i++){
        const j=i/(count-1),a=j*2-1;
        ctx.globalAlpha=(i===0||i===count-1?.45:.068+.067*j);
        ctx.lineWidth=i===count-1?1.3:.84;
        ctx.beginPath();
        for(let x=0;x<=w+2;x+=2){
          const f=x/w;
          const env=.12+.88*Math.pow(Math.max(0,Math.sin(f*Math.PI)),1.45);
          const y=k===0?
            (.36*Math.sin(18*f-1.1+a*.9)+.5*Math.sin(31*f+.25+1.4*a)+.14*Math.sin(44*f-.6*a))*(.23+1.05*bell(f,.34,.013)+.78*bell(f,.675,.014)):
            k===1?(.6*Math.sin(21*f+3.1-.85*a)+.35*Math.sin(38*f+1.75*a))*(.25+.83*bell(f,.48,.023)+.85*bell(f,.73,.01)):
            (.43*Math.sin(26*f-2+1.5*a)+.3*Math.sin(12*f+a))*(.4+.7*bell(f,.44,.019));
          ctx.lineTo(x,y0+y*h*.32*env);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  let hist=[],mel=[],enc=[],preview,selected='mel',hold=null,channels=512,recorded=false,drawQueued=false,plotDirty=true;
  let yaw=-.50,pitch=.47,drag=null;
  let info=null,painting=false;
  const off=document.createElement('canvas');
  const recent=(a,n)=>a.length>n?a.slice(-n):a;
  function paintWave(){
    const small=el('write').hidden;
    const c=small?mini:wave, s=size(c);
    if(!s)return;
    const [ctx,w,h]=s;
    if(!small){
      ctx.fillStyle='#e1dbff25';
      for(let x=10;x<w;x+=20)for(let y=h/2%20;y<h;y+=20)ctx.fillRect(x,y,1,1);
    }
    if(!recorded&&!small){idle(ctx,w,h);return}
    const n=small?Math.floor(w/3):Math.floor(w/3.9),stride=small?3:3.9;
    ctx.strokeStyle=small?grad(ctx,w,['#9b80f7','#603ce2','#2997cc']):grad(ctx,w,['#7451d4','#c18aff','#9e74ff','#4dbeff','#59f3d8']);
    ctx.lineWidth=small?1.8:2.15;ctx.lineCap='round';
    ctx.globalAlpha=recorded?1:.53;
    ctx.beginPath();
    for(let i=0;i<n;i++){
      const a=Math.floor(i*400/n),b=Math.floor((i+1)*400/n);
      let peak=0;for(let j=a;j<Math.max(b,a+1);j++)peak=Math.max(peak,hist[hist.length-400+j]||0);
      const d=clip(Math.pow(peak,.67)*1.24)*(small?.44*h:Math.max(12,h*.5-52))+(small?.3:.58);
      const x=(i+.5)*stride;ctx.moveTo(x,h/2-d);ctx.lineTo(x,h/2+d);
    }
    ctx.stroke();ctx.globalAlpha=1;
  }
  function getData(){
    const isMel=selected==='mel',n=isMel?400:100,bins=isMel?80:64;
    const source=hold||(!recorded&&preview?preview:{mel,enc});
    const frames=source[selected];
    const value=(t,k)=>frames[frames.length-n+t]?.[k];
    const scale=v=>v===undefined?0:clip(isMel?(v+14.5)/18:v/.26);
    return {isMel,n,bins,value,scale};
  }
  function drawFlat(d){
    const s=size(flat);if(!s)return;
    const [ctx,w,h]=s,{n,bins,isMel,value,scale}=d;
    const left=isMel?45:32,top=13,W=Math.floor(w-left-8),H=Math.floor(h-top-27);
    if(H<2||W<2)return;
    if(off.width!==n||off.height!==bins){off.width=n;off.height=bins}
    const o=off.getContext('2d'),im=o.createImageData(n,bins);
    for(let i=0;i<n;i++){
      for(let j=0;j<bins;j++){
        const k=((bins-1-j)*n+i)*4,v=palette[Math.round(scale(value(i,j))*255)];
        im.data[k]=v[0];im.data[k+1]=v[1];im.data[k+2]=v[2];im.data[k+3]=255;
      }
    }
    o.putImageData(im,0,0);
    ctx.imageSmoothingEnabled=true;ctx.drawImage(off,left,top,W,H);
    ctx.strokeStyle='#c2c0ed29';ctx.lineWidth=.8;ctx.fillStyle='#c4c3de';ctx.font='12px "Segoe UI"';
    ctx.textAlign='right';ctx.textBaseline='middle';
    for(let j=0;j<=4;j++){
      const k=j/4,y=top+(1-k)*H;
      line(ctx,left,y,left+W,y);
      const f=700*((1+20/700)*Math.pow(8300/720,k)-1);
      const label=isMel?(j===0?'20 Hz':f<1000?Math.round(f)+'':(f/1000).toFixed(1)+'k'):Math.max(1,j*16);
      ctx.fillText(label,left-7,y);
    }
    for(let i=0;i<=4;i++){
      const x=left+W*i/4;line(ctx,x,top,x,top+H);
      ctx.textAlign=i===0?'left':i===4?'right':'center';
      ctx.fillText(i===4?'Latest':'−'+(4-i)+' s',x,top+H+15);
    }
    info={left,top,W,H,...d};
  }
  flat.onpointermove=e=>{
    const box=el('hover');
    if(!info)return;
    const {left,top,W,H,isMel,bins,n,value}=info;
    const t=Math.floor((e.offsetX-left)/W*n),k=bins-1-Math.floor((e.offsetY-top)/H*bins);
    const v=value(t,k);
    if(t<0||t>=n||k<0||k>=bins||v===undefined){box.hidden=true;return}
    const f=Math.round(720*Math.pow(8300/720,(k+1)/81)-700);
    box.textContent=(isMel?f+' Hz  ·  '+(v*10/Math.LN10).toFixed(1)+' dB (rel.)':'Group '+(k+1)+'  ·  RMS '+v.toFixed(3))+'  ·  −'+((n-1-t)*4/n).toFixed(2)+' s';
    box.hidden=false;box.style.left=clip(e.offsetX+12,0,Math.max(0,flat.clientWidth-box.offsetWidth))+'px';box.style.top=Math.max(0,e.offsetY-32)+'px';
  };
  flat.onpointerleave=()=>{el('hover').hidden=true};
  function drawSurface(d){
    const s=size(space);if(!s)return;
    const [ctx,w,h]=s,{isMel,bins,n,scale,value}=d;
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),r=Math.sin(pitch);
    const sx=1.60,sz=1.05,sy=1.01;
    const spanX=Math.abs(a)*sx+Math.abs(b)*sz, spanZ=Math.abs(b)*sx+Math.abs(a)*sz;
    const factor=Math.min((w-56)/(spanX*2),(h-31)/(2*spanZ*r+sy*c));
    function pt(x,z,y){
      const X=x*sx,Z=z*sz,D=-b*X+a*Z;
      const Y=sy*(y-.5),persp=9/(9-D*c-Y*r);
      return [w*.50+factor*(a*X+b*Z)*persp,h*.44+factor*(D*r-Y*c)*persp];
    }
    const edge=(p,q)=>line(ctx,p[0],p[1],q[0],q[1]);
    ctx.lineWidth=.8;ctx.strokeStyle='#9184e24d';
    for(let i=-1;i<=1.001;i+=.25){edge(pt(i,-1,0),pt(i,1,0));edge(pt(-1,i,0),pt(1,i,0))}
    const nearX=b<0?1:-1,nearZ=a>0?1:-1;
    const rows=50,cols=bins-1;
    let last;
    ctx.lineJoin='round';
    // Orthogonal grid in 3D, drawn from the back towards the camera. Each depth
    // strip represents 80 ms, using the maximum within that interval.
    for(let j=0;j<rows;j++){
      const z=nearZ*(j/(rows-1)*2-1);
      const t=Math.round((z+1)*.5*(rows-1))*(n/rows),points=[];
      for(let i=0;i<=cols;i++){
        const k=nearX===1?i:cols-i;
        let v=0;
        for(let q=0;q<n/rows;q++)v=Math.max(v,scale(value(t+q,k)));
        const p=pt(k/cols*2-1,z,v);
        points.push([p[0],p[1],v]);
      }
      if(last){
        ctx.lineWidth=.8;
        for(let i=1;i<=cols;i++){
          const p=last[i-1],q=last[i],u=points[i],v=points[i-1];
          const level=(p[2]+q[2]+u[2]+v[2])*.25;
          ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.lineTo(u[0],u[1]);ctx.lineTo(v[0],v[1]);ctx.closePath();
          ctx.fillStyle=rgb[Math.round(13+level*223)];ctx.fill();
          ctx.strokeStyle=rgb[Math.round(22+level*220)];ctx.stroke();
        }
      }
      ctx.lineWidth=.8;ctx.strokeStyle='rgba(193,208,255,'+(.14+.27*j/rows)+')';
      ctx.beginPath();for(const p of points)ctx.lineTo(p[0],p[1]);ctx.stroke();
      last=points;
    }
    ctx.fillStyle='#d4d2ed';ctx.font='12px "Segoe UI"';ctx.textBaseline='middle';
    function label(txt,x,z,dx,dy){
      const [X,Y]=pt(x,z,0);
      ctx.textAlign='center';const m=ctx.measureText(txt).width/2;
      ctx.fillText(txt,clip(X+dx,m+1,w-m-1),clip(Y+dy,9,h-9));
    }
    label(isMel?'Frequency':'Channel group',0,nearZ,0,14);
    label('Latest',nearX,1,nearX*19,9);
    label('−4 s',nearX,-1,nearX*19,9);
  }
  function render(dirty=true){
    if(dirty)plotDirty=true;
    if(drawQueued)return;
    drawQueued=true;requestAnimationFrame(()=>{
      drawQueued=false;paintWave();
      if(!el('lab').hidden&&plotDirty){
        const d=getData();drawFlat(d);drawSurface(d);plotDirty=false;
      }
    });
  }
  function rotate(dx,dy){
    yaw+=dx;pitch=clip(pitch+dy,.16,1.25);render();
  }
  space.onpointerdown=e=>{space.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
  space.onpointermove=e=>{if(drag){rotate((e.clientX-drag[0])*.008,(e.clientY-drag[1])*.008);drag=[e.clientX,e.clientY]}};
  space.onlostpointercapture=()=>{drag=null};
  space.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();rotate(e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0,e.key==='ArrowDown'?.07:e.key==='ArrowUp'?-.07:0);
  };
  el('reset').onclick=()=>{yaw=-.50;pitch=.47;render()};
  function switchLayer(mode){
    selected=mode;const isMel=mode==='mel';
    for(let id of ['mel','enc'])el(id).setAttribute('aria-pressed',String(id===selected));
    el('flatName').textContent=isMel?'Mel spectrogram':'Encoder heat map';
    el('spaceName').textContent=isMel?'Sound energy':'Neural activity';
    el('flatNote').textContent=isMel?'TinyASR measures 80 frequency bands every 10 ms. Brighter colors mean more energy.':
      'The encoder combines nearby sounds into patterns. Each row shows one of 64 groups of output channels.';
    el('spaceNote').textContent=isMel?'The same bands rise into peaks. Height shows energy and depth shows time.':
      'Height shows the strength of each group across '+channels+' channels. Each ridge spans 80 ms of speech.';
    el('hover').hidden=true;render();
  }
  el('mel').onclick=()=>switchLayer('mel');el('enc').onclick=()=>switchLayer('enc');
  function setFreeze(val){
    hold=val?{mel:mel.slice(),enc:enc.slice()}:null;
    const btn=el('freeze');btn.title=val?'Resume charts':'Freeze charts';btn.setAttribute('aria-label',btn.title);
    btn.replaceChildren(icon(val?'play':'pause'));render();
  }
  el('freeze').onclick=()=>{setFreeze(!hold);updateUI()};
  new ResizeObserver(()=>render()).observe(document.querySelector('main'));
  window.addEventListener('resize',()=>render());
  fetch('preview.bin').then(r=>r.arrayBuffer()).then(b=>{
    const a=new Float32Array(b);
    if(a.length!==38400)return;
    preview={mel:Array.from({length:400},(_,i)=>a.subarray(80*i,80*i+80)),enc:Array.from({length:100},(_,i)=>a.subarray(32000+64*i,32000+64*i+64))};render();
  }).catch(()=>{});
  return {
    render,get frozen(){return !!hold},get hasData(){return mel.length>0||enc.length>0},
    clear(active){recorded=active;hist=[];mel=[];enc=[];channels=512;setFreeze(false);switchLayer(selected)},
    pcm(pcm){
      for(let i=0;i<pcm.length;i+=160){
        let peak=0;for(let j=i;j<Math.min(i+160,pcm.length);j++)peak=Math.max(peak,Math.abs(pcm[j]));
        hist.push(peak);
      }
      hist=recent(hist,400);render(false);
    },
    ingest(m){
      if(m.channels&&channels!==m.channels){channels=m.channels;switchLayer(selected)}
      if(!m.mel.length&&!m.enc.length)return;
      mel=recent(mel.concat(m.mel),400);enc=recent(enc.concat(m.enc),100);
      if(!hold&&(selected==='mel'||m.enc.length))render();
    }
  };
}
