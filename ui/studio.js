'use strict';
const $=id=>document.getElementById(id);
const paths={
  settings:'M10 2h4l.6 2.6 1.8 1 2.5-.8 2.1 3.5-2 1.9v3.6l2 1.9-2.1 3.5-2.5-.8-1.8 1L14 22h-4l-.6-2.6-1.8-1-2.5.8L3 15.7l2-1.9v-3.6L3 8.3l2.1-3.5 2.5.8 1.8-1z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  speaker:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  monitor:'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2z M12 17v4 M8 21h8',
  cc:'M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z M10 10a2.8 2.8 0 1 0 0 4 M18 10a2.8 2.8 0 1 0 0 4',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 11v1a7 7 0 0 0 14 0v-1 M12 19v3 M9 22h6',
  cube:'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5',
  type:'M3 10v4 M7.5 6v12 M12 2v20 M16.5 8v8 M21 10v4',
  help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0 M9.2 9a2.8 2.8 0 1 1 4.8 2c-1 .9-2 1.2-2 2.6 M12 17h.01',
  globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0 M2 12h20 M12 2c-5.4 5-5.4 15 0 20 5.4-5 5.4-15 0-20',
  play:'M6 4a1 1 0 0 1 1.5-.86l13 8a1 1 0 0 1 0 1.72l-13 8A1 1 0 0 1 6 20z',
  stop:'M6 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  audio:'M3 11v2 M7.5 7v10 M12 3v18 M16.5 8v8 M21 10v4',
  doc:'M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M13 2v6h6 M8 12h7 M8 16h5',
  copy:'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1',
  save:'M12 3v12 M7 10l5 5 5-5 M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  trash:'M3 6h18 M9 6V3h6v3 M5 6l1.3 14a2 2 0 0 0 2 1.5h7.4a2 2 0 0 0 2-1.5L19 6 M10 10v7 M14 10v7',
  chat:'M7 3h10a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H9l-5 3v-4a4 4 0 0 1-1-3V7a4 4 0 0 1 4-4z M7 11h.2 M10.3 8v6 M13.7 9v4 M17 11h.2',
  shield:'M12 2C9 4 6 5 3.5 5.5V11c0 5.5 4.5 9 8.5 11 4-2 8.5-5.5 8.5-11V5.5Q16 5 12 2z M8 12l3 3 5-6',
  arrow:'M4 12h16 M14 6l6 6-6 6',
  pause:'M8 5v14 M16 5v14',
  rotate:'M18 9c2.5.8 4 2 4 3.5 0 3-4.4 5-10 5s-10-2-10-5c0-2.4 3.5-4.5 9-4.5h3 M11 5l3 3-3 3',
  reset:'M4 10a8.5 8.5 0 1 1 1 7 M4 4v6h6',
  layers:'M12 3 2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0 M12 11v6 M12 7h.01',
  close:'M5 5l14 14 M19 5 5 19'
};
function icon(key){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  p.setAttribute('d',paths[key]);if(['play','stop'].includes(key))p.setAttribute('fill','currentColor');
  if(key==='pause')p.setAttribute('stroke-width','4');
  svg.append(p);return svg;
}
for(const n of document.querySelectorAll('[data-icon]'))n.prepend(icon(n.dataset.icon));
const views=createViews();
let phase='boot',source='',last='',samples=0,attempts=0,holdText='',committed='',partial='',micText='',demoText='';
let stream,ctx,input,worklet,engine,stopTimeout,toastTimeout,waitStart,skipped=false,detected=false;
let pending=0,noSignal=0;
const native=window.chrome?.webview;
let mode='mic',overlay=false,serial=0,completed=0,visibleLines=[],audioActive=false;
const fields=['font','motion','fontSize','dwell'];
try{
  const config=JSON.parse(localStorage.getItem('captions')||'{}');
  mode=config.mode==='system'?'system':'mic';overlay=config.overlay===true;
  for(const id of fields)if([...$(id).options].some(o=>o.value===config[id]))$(id).value=config[id];
}catch{}
function styleChanged(animate=false){
  const config={mode,overlay};
  for(const id of fields)config[id]=$(id).value;
  try{localStorage.setItem('captions',JSON.stringify(config))}catch{}
  $('floating').setAttribute('aria-checked',String(overlay));
  native?.postMessage('style:'+[overlay?1:0,...fields.map(id=>config[id])].join('|'));
  const word=$('wordPreview');
  word.style.fontFamily='"'+config.font+'", "Segoe UI", sans-serif';
  word.style.fontSize=Math.round(+config.fontSize*.84)+'px';
  word.style.fontWeight=config.font==='Segoe UI Black'?'900':'700';
  if(animate){
    word.getAnimations().forEach(a=>a.cancel());
    const init={Float:'translateY(15px)',Slide:'translateX(38px)',Fade:'none',Pop:'scale(.75)'}[config.motion];
    if(init)word.animate([{transform:init,opacity:.1},{transform:'none',opacity:1}],{duration:360,easing:config.motion==='Pop'?'cubic-bezier(.2,1.7,.4,1)':'ease-out'});
  }
}
function postCaption(line){
  if(overlay&&line)native?.postMessage('line:'+serial+'-'+line.id+':'+line.text);
}
function clearCaption(){
  serial++;completed=0;visibleLines=[];native?.postMessage('overlay:hide');
}
const boundaries=new Intl.Segmenter(undefined,{granularity:'sentence'});
function captionsFrom(events){
  if(!events.length)return;
  const updates=new Map();
  for(const event of events){
    if(!['partial','replace','commit'].includes(event.type))continue;
    if(event.type==='replace')completed=0;
    const phrase=words(event.type==='partial'?[...event.open,...event.tail]:event.words).trim();
    if(!phrase)continue;
    const pieces=Array.from(boundaries.segment(phrase),s=>s.segment.trim()).filter(Boolean);
    for(let i=0;i<pieces.length;i++){
      const id=completed+i,text=pieces[i];
      if(event.type==='replace'&&i<pieces.length-1)continue;
      if(visibleLines.find(o=>o.id===id)?.text!==text)updates.set(id,{id,text});
    }
    if(event.type!=='partial')completed+=pieces.length;
  }
  for(const line of updates.values()){
    visibleLines=visibleLines.filter(o=>o.id<line.id).slice(-2);
    visibleLines.push(line);postCaption(line);
  }
}
function changeSource(newMode){
  if(phase!=='idle')return;
  mode=newMode;message();styleChanged();updateUI();
}
$('microphoneMode').onclick=()=>changeSource('mic');
$('systemMode').onclick=()=>changeSource('system');
$('settings').onclick=()=>{$('preferences').showModal();styleChanged(true)};
$('closePrefs').onclick=$('done').onclick=()=>$('preferences').close();
$('tryStyle').onclick=()=>{
  if(!native){toast('Open TinyASR Studio on Windows to preview floating captions.');return}
  native.postMessage('overlay:preview');
};
for(const id of fields)$(id).onchange=()=>styleChanged(true);
$('floating').onclick=()=>{
  overlay=!overlay;styleChanged();
  if(!overlay){native?.postMessage('overlay:hide');return}
  if(phase==='live')postCaption(visibleLines.at(-1));
  else native?.postMessage('overlay:preview');
};
styleChanged();
const txt=()=>[holdText,combine(committed,partial)].filter(Boolean).join('\n\n').trim();
const combine=(a,b)=>[a,b].filter(Boolean).join(' ');
const words=arr=>arr.reduce((s,w)=>s+(s&&!w.join?' ':'')+w.text,'');
function label(btn,k,t){$(btn).replaceChildren(icon(k),document.createTextNode(t))}
function message(s){$('alert').hidden=!s;$('alert').firstElementChild.textContent=s||''}
function toast(s){
  clearTimeout(toastTimeout);$('toast').textContent=s;$('toast').hidden=false;
  toastTimeout=setTimeout(()=>$('toast').hidden=true,2700);
}
function selectTab(lab){
  $('write').hidden=lab;$('lab').hidden=!lab;
  $('transcribe').setAttribute('aria-selected',String(!lab));$('inside').setAttribute('aria-selected',String(lab));
  $('heading').textContent=lab?'Live processing':'Live transcription';
  if(lab)$('liveText').scrollTop=$('liveText').scrollHeight;
  else $('text').scrollTop=$('text').scrollHeight;
  views.render();
}
$('transcribe').onclick=()=>selectTab(false);
$('inside').onclick=$('explore').onclick=()=>selectTab(true);
document.querySelector('nav').onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){selectTab(!$('write').hidden);$($('write').hidden?'inside':'transcribe').focus()}
};
$('help').onclick=()=>$('guide').showModal();
$('closeGuide').onclick=()=>$('guide').close();
$('dismiss').onclick=()=>message();
try{const code=localStorage.getItem('lang');if([...$('language').options].some(o=>o.value===code))$('language').value=code}catch{}
$('language').onchange=()=>{try{localStorage.setItem('lang',$('language').value)}catch{}};
function plotInfo(){
  const moving=phase==='live'||phase==='ending';
  $('plotState').textContent=views.frozen?'Charts paused':skipped?'Using context pass only':moving?
    (pending>25?'Processing audio…':'Live · Last 4 seconds'):samples?'Last 4 seconds':'English sample preview';
  $('freeze').disabled=!moving&&!views.frozen||!views.hasData;
}
function updateUI(){
  const ready=phase==='idle',live=phase==='live',mic=live&&source!=='sample',demo=live&&source==='sample',system=mode==='system';
  $('microphoneMode').setAttribute('aria-pressed',String(!system));$('systemMode').setAttribute('aria-pressed',String(system));
  $('microphoneMode').disabled=$('systemMode').disabled=!ready;
  $('tryStyle').disabled=!ready;
  document.body.classList.toggle('running',mic);document.body.classList.toggle('demo',demo);
  $('mic').disabled=!(ready||mic);$('sample').disabled=!(ready||demo);
  $('language').disabled=!ready;
  label('mic',mic?'stop':system?'speaker':'mic',system?(mic?'Stop captions':'Start captions'):(mic?'Stop microphone':'Start microphone'));
  label('sample',demo?'stop':'play',demo?'Stop sample':'Play sample');
  const status=({boot:'Loading model…',failed:'Engine unavailable',starting:'Preparing…',ending:'Finishing…',
      live:demo?'Playing sample':system?'Captioning':'Listening',idle:last==='sample'?'Sample finished':last?'Stopped':'Ready'})[phase];
  document.querySelectorAll('.status').forEach(o=>o.textContent=status);
  label('inputName',system&&!demo?'speaker':'audio',demo?'English voice sample':system?'Windows playback · Microphone off':'Default microphone');
  $('emptyTitle').textContent=live?'Listening for speech…':samples?'No speech recognized':system?'System captions will appear here':'Your words will appear here';
  $('emptyText').textContent=live?(system&&!demo?'Play speech on your default speakers or headphones.':'Words appear as TinyASR recognizes them.'):samples?'Check your input and speech language, then try again.':system?'Start captions to follow audio playing on this PC.':'Start the microphone or try the voice sample.';
  $('return').hidden=!(ready&&last==='sample'&&micText);
  $('confirm').querySelector('p').textContent=last==='sample'&&micText?'This clears the sample and brings back your microphone transcript.':'This removes the transcript and chart history from this window.';
  plotInfo();showText();
}
function showText(){
  const text=txt(),box=$('text'),follow=box.scrollHeight-box.clientHeight-box.scrollTop<65||box.hidden;
  $('blank').hidden=!!text;box.hidden=!text;
  $('final').textContent=holdText+(holdText&&(committed||partial)?'\n\n':'')+committed;
  $('partial').textContent=(committed&&partial?' ':'')+partial;
  $('count').textContent=(text?text.split(/\s+/).length:0)+(text&&!/\s/.test(text)?' word':' words');
  $('copy').disabled=$('save').disabled=!text;
  $('clear').disabled=!['idle','failed'].includes(phase)||!(text||samples);
  $('liveText').textContent=text||(phase==='live'?'Listening for words…':'Speak or play the sample to see how the decoder builds words.');
  $('liveText').classList.toggle('hasText',!!text);
  $('liveText').scrollTop=$('liveText').scrollHeight;
  if(follow)box.scrollTop=box.scrollHeight;
}
function clock(){
  const t=Math.floor(samples/1600),pad=n=>String(n).padStart(2,'0');
  const val=pad(Math.floor(t/600))+':'+pad(Math.floor(t/10)%60)+'.'+t%10;
  document.querySelectorAll('time').forEach(n=>{if(n.textContent!==val)n.textContent=val});
}
function resetMeters(active){
  samples=attempts=pending=noSignal=0;skipped=detected=false;clock();views.clear(active);
  $('vad').style.width='0';$('prob').textContent='—';$('steps').textContent='0 context checks';$('pieces').replaceChildren();
}
function consume(m){
  if(m.type==='audio')pending--;
  views.ingest(m);skipped=m.streamOff;
  if(m.vad!=null){
    const p=Math.round(m.vad*100)+'%';$('prob').textContent=p;$('vad').style.width=p;
    if(m.speech)detected=true;
  }
  if(m.passes){
    attempts+=m.passes;$('steps').textContent=attempts+(attempts===1?' context check':' context checks');
    $('steps').title='Last full-context pass took '+Math.round(m.passTime)+' ms';
  }
  if(m.tokens.length){
    const list=$('pieces');
    for(const t of m.tokens){
      const a=document.createElement('span');
      a.textContent=t.piece;a.title='First pass at '+t.at.toFixed(2)+' s · '+(100*t.p).toFixed(1)+'% token probability';
      list.append(a);
      while(list.childElementCount>16)list.firstElementChild.remove();
    }
  }
  for(const e of m.events){
    if(e.type==='partial')partial=words([...e.open,...e.tail]);
    if(e.type==='commit'||e.type==='replace'){
      committed=e.type==='replace'?words(e.words):combine(committed,words(e.words));
      partial='';
    }
  }
  if(m.events.length){captionsFrom(m.events);showText()}
  plotInfo();
  if(m.type==='end'){
    committed=combine(committed,partial);partial='';
    if(source!=='sample')micText=txt();else demoText=txt();
    phase='idle';source='';updateUI();
  }
}
function init(){
  if(engine)engine.terminate();
  engine=new Worker('engine.js');
  engine.onmessage=({data:m})=>{
    if(m.type==='error'){fail(m.message);return}
    if(m.type==='ready'){
      $('version').textContent='TinyASR v'+m.version+'  ·  10 installed languages  ·  Local recognition';
      if(native)native.postMessage('ready:1.1');
      phase='idle';updateUI();
    }else if(m.type==='started'){if(waitStart){waitStart();waitStart=null}}
    else consume(m);
  };
  engine.onerror=e=>{fail(e.message||'Could not start the speech worker.')};
  engine.postMessage({type:'init',lang:$('language').value});
}
function release(){
  clearTimeout(stopTimeout);
  if(audioActive){audioActive=false;native?.postMessage('loop:stop')}
  if(stream)stream.getTracks().forEach(t=>{t.onended=null;t.stop()});
  if(input){input.onended=null;try{input.stop()}catch{}input.disconnect()}
  if(worklet){worklet.port.onmessage=null;worklet.disconnect()}
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
  worklet=ctx=stream=input=null;
}
function fail(reason){
  if(phase==='failed')return;
  release();if(engine)engine.terminate();waitStart=null;
  if(last!=='sample')micText=txt();
  clearCaption();
  phase='failed';message(reason+'  Close and reopen TinyASR Studio to reload the model.');updateUI();
}
function enqueue(pcm){
  if(!pcm?.length)return;
  samples+=pcm.length;clock();views.pcm(pcm);
  if(!detected&&source==='mic'&&samples>80000&&!noSignal){
    noSignal=1;toast('No speech detected yet. Check the default Windows microphone.');
  }
  pending++;engine.postMessage({type:'audio',pcm},[pcm.buffer]);
  if(pending>750&&phase==='live'){message('Recognition fell behind. Finishing the audio received so far.');stop()}
}
function beginEngine(kind){
  return new Promise(resolve=>{
    waitStart=resolve;engine.postMessage({type:'begin',lang:kind==='sample'?'en':$('language').value});
  });
}
function prepare(kind){
  last=kind;holdText=kind!=='sample'?micText:'';committed=partial='';resetMeters(true);clearCaption();
}
async function start(kind){
  if(phase!=='idle')return;
  message();phase='starting';source=kind;updateUI();
  try{
    if(kind==='system'){
      if(!native)throw Error('Open TinyASR Studio on Windows to capture system audio.');
      await beginEngine(kind);
      audioActive=true;
      native.postMessage('loop:start');
      return;
    }
    ctx=new AudioContext({sampleRate:16000,latencyHint:'interactive'});
    if(ctx.sampleRate!==16000)throw Error('This audio device could not start a 16 kHz stream.');
    await ctx.resume();
    if(kind==='mic'){
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
      input=ctx.createMediaStreamSource(stream);
    }else{
      const audio=await ctx.decodeAudioData(await (await fetch('sample.wav')).arrayBuffer());
      input=ctx.createBufferSource();input.buffer=audio;
    }
    await ctx.audioWorklet.addModule('capture.js');
    worklet=new AudioWorkletNode(ctx,'capture',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});
    await beginEngine(kind);
    prepare(kind);
    worklet.port.onmessage=e=>{
      if(!e.data){finish();return}
      if(phase==='live'||phase==='ending')enqueue(e.data);
    };
    input.connect(worklet);worklet.connect(ctx.destination);
    phase='live';updateUI();
    if(kind==='sample'){
      input.connect(ctx.destination);input.onended=stop;input.start();
    }else{
      const track=stream.getAudioTracks()[0];
      track.onended=()=>{message('The microphone was disconnected. Check the Windows input device.');stop()};
      if(track.readyState==='ended')track.onended();
    }
  }catch(e){
    release();phase='idle';source='';
    const reasons={NotAllowedError:'Microphone access was declined. Click Start microphone to try again. If needed, allow desktop microphone access in Windows privacy settings.',
      NotFoundError:'No microphone was found. Connect one and select it as the default Windows input.',
      NotReadableError:'Windows could not open the microphone. Check the default input or close other apps using it.'};
    message(reasons[e.name]||e.message||'Unable to open audio input.');updateUI();
  }
}
function stop(){
  if(phase!=='live')return;
  phase='ending';updateUI();
  if(source==='system'){
    native.postMessage('loop:stop');stopTimeout=setTimeout(finish,1600);return;
  }
  if(source==='sample'){input.onended=null;try{input.stop()}catch{}}
  if(stream)stream.getTracks().forEach(t=>{t.onended=null;t.stop()});
  input.disconnect();worklet.port.postMessage('flush');
  stopTimeout=setTimeout(finish,500);
}
function finish(){
  if(phase!=='ending'||(!ctx&&!audioActive))return;
  audioActive=false;
  release();engine.postMessage({type:'end'});
}
$('mic').onclick=()=>phase==='live'?stop():start(mode);
$('sample').onclick=()=>phase==='live'?stop():start('sample');
$('return').onclick=()=>{holdText=micText;partial=committed='';last=mode;clearCaption();resetMeters(false);updateUI()};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(txt());toast('Transcript copied')}
  catch{if(native)native.postMessage('copy:'+txt());else message('Select the transcript and use Ctrl+C to copy.')}
};
$('save').onclick=()=>{
  if(native){native.postMessage('save:'+txt());return}
  const a=document.createElement('a');a.download='TinyASR.txt';a.href=URL.createObjectURL(new Blob([txt()],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
if(native)native.addEventListener('message',e=>{
  const value=e.data;
  if(typeof value!=='string')return;
  if(value.startsWith('pcm:')){
    if(!audioActive||source!=='system'||(phase!=='live'&&phase!=='ending'))return;
    const raw=atob(value.slice(4));
    const data=new Float32Array(raw.length/2);
    for(let i=0;i<data.length;i++){
      const v=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
      data[i]=(v>32767?v-65536:v)/32768;
    }
    enqueue(data);return;
  }
  if(value.startsWith('loop:')){
    if(!audioActive||source!=='system')return;
    if(value==='loop:started'&&phase==='starting'){
      prepare('system');phase='live';updateUI();
    }else if(value==='loop:stopped')finish();
    else if(value.startsWith('loop:error:')){
      message(value.slice(11));
      if(phase==='starting'){audioActive=false;phase='idle';source='';updateUI()}
      else{phase='ending';updateUI();finish()}
    }
    return;
  }
  toast(value);
});
$('clear').onclick=()=>{$('confirm').showModal();$('keep').focus()};
$('keep').onclick=()=>$('confirm').close();
$('remove').onclick=()=>{
  $('confirm').close();
  if(last==='sample'&&micText){$('return').click();demoText='';return}
  holdText=micText=demoText=committed=partial=last='';clearCaption();resetMeters(false);message();updateUI();
};
window.addEventListener('pagehide',release);
updateUI();views.render();init();
