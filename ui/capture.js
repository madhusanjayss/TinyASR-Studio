'use strict';
class Capture extends AudioWorkletProcessor{
  constructor(){
    super();this.buffer=new Float32Array(640);this.used=0;this.closed=false;
    this.port.onmessage=()=>{
      if(this.closed)return;
      if(this.used)this.port.postMessage(this.buffer.slice(0,this.used));
      this.closed=true;this.port.postMessage(null);
    };
  }
  process(inputs){
    if(this.closed)return false;
    const row=inputs[0]?.[0];
    if(!row)return true;
    for(let j=0;j<row.length;j++){
      this.buffer[this.used++]=row[j];
      if(this.used===this.buffer.length){
        this.port.postMessage(this.buffer,[this.buffer.buffer]);
        this.buffer=new Float32Array(640);this.used=0;
      }
    }
    return true;
  }
}
registerProcessor('capture',Capture);
