'use strict';
// The WebAssembly instance, voice detector and recognizer live in one dedicated worker.
let x, model=0, session=0, trace, pack, detector, streamOff;
const decoder=new TextDecoder();
const bytes=()=>new Uint8Array(x.memory.buffer);
function str(p){
  if(!p) return '';
  const b=bytes();
  return decoder.decode(b.subarray(p,b.indexOf(0,p)));
}
function put(b){
  const p=x.tinyasr_alloc(b.length);
  bytes().set(b,p);
  return p;
}
function observe(type,ptr,len,rows,v){
  if(type===6){trace.tail=true;return}
  if(type===5){trace.passes++;trace.passTime=v*1000;streamOff=!!rows;return}
  if(type===7){streamOff=true;return}
  if(trace.tail) return;
  if(type===4){trace.vad=v;trace.speech=!!rows;return}
  if(type===3){
    trace.tokens.push({piece:decoder.decode(bytes().subarray(ptr,ptr+len)),p:Math.exp(v),at:rows*.04});
    return;
  }
  if(!rows) return;
  const src=new Float32Array(x.memory.buffer,ptr,len), cols=len/rows;
  if(type===1){
    for(let i=0;i<rows;i++) trace.mel.push(src.slice(i*cols,(i+1)*cols));
  } else if(type===2){
    // Group adjacent output channels by RMS, preserving every encoder time step.
    trace.channels=cols;
    for(let r=0;r<rows;r++){
      const a=new Float32Array(64);
      for(let g=0;g<64;g++){
        const lo=Math.floor(g*cols/64), hi=Math.floor((g+1)*cols/64);
        let ss=0;
        for(let k=lo;k<hi;k++){const z=src[r*cols+k];ss+=z*z}
        a[g]=Math.sqrt(ss/(hi-lo));
      }
      trace.enc.push(a);
    }
  }
}
async function get(path,compressed=false){
  const r=await fetch(path);
  if(!r.ok) throw new Error('Missing local file '+path);
  const data=await r.arrayBuffer();
  if(!compressed || new Uint8Array(data)[0]!==31) return new Uint8Array(data);
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
async function load(lang){
  const group=({en:1,ru:1,uk:1,hi:2,mr:2,ur:2,ta:3,te:3,kn:3,ml:3})[lang];
  const next=['','en-ru-uk','hi-mr-ur','ta-te-kn-ml'][group];
  if(!next) throw new Error('Choose an installed language.');
  if(!x){
    const [bin,vad]=await Promise.all([get('tinyasr.wasm'),get('silero_vad.onnx.gz',true)]);
    detector=vad;
    x=(await WebAssembly.instantiate(bin,{env:{now:()=>performance.now()/1000,observe}})).instance.exports;
  }
  if(next!==pack || !model){
    const m=await get(next+'.tzf.gz',true);
    if(model){x.tinyasr_free(model); model=0}
    const a=put(m), b=put(detector), err=put(new Uint8Array(512));
    try{
      model=x.tinyasr_load(a,m.length,b,detector.length,err,512);
      if(!model) throw Error(str(err)||'Model failed to load.');
      pack=next;
    }finally{
      x.tinyasr_dealloc(a,m.length); x.tinyasr_dealloc(b,detector.length); x.tinyasr_dealloc(err,512);
    }
  }
}
async function begin(lang){
  if(session){x.tinyasr_session_free(session);session=0}
  await load(lang);
  const l=new TextEncoder().encode(lang+'\0'), p=put(l), err=put(new Uint8Array(512));
  streamOff=false;
  try{
    session=x.tinyasr_session_new(model,p,x.tinyasr_clock(),4,1,err,512);
    if(!session) throw Error(str(err)||'Could not start the speech engine.');
  }finally{x.tinyasr_dealloc(p,l.length);x.tinyasr_dealloc(err,512)}
}
function feed(pcm){
  trace={mel:[],enc:[],tokens:[],passes:0};
  if(!session) throw Error('No recognition session.');
  if(pcm){
    const p=put(new Uint8Array(pcm.buffer,pcm.byteOffset,pcm.byteLength));
    try{trace.events=JSON.parse(str(x.tinyasr_session_push(session,p,pcm.length)))}
    finally{x.tinyasr_dealloc(p,pcm.byteLength)}
  }else{
    trace.events=JSON.parse(str(x.tinyasr_session_finish(session)));
    x.tinyasr_session_free(session); session=0;
  }
  trace.streamOff=streamOff;
  return trace;
}
let queue=Promise.resolve();
onmessage=({data:m})=>{
  queue=queue.then(async()=>{
    if(m.type==='init'){
      await load(m.lang);postMessage({type:'ready',version:x.tinyasr_version()});
    }else if(m.type==='begin'){
      await begin(m.lang);postMessage({type:'started'});
    }else if(m.type==='audio' || m.type==='end'){
      postMessage({type:m.type,...feed(m.pcm)});
    }
  }).catch(e=>postMessage({type:'error',message:e.message}));
};

