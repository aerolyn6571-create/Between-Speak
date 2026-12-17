import {pipeline,env} from './speech-assets/vendor/transformers.min.js';
import {levelSpeech,recognitionOptions} from './speech-input.js';
// Keep every hosted static asset below the provider's individual file limit.
// The inference engine still receives the original, hash-verified ONNX bytes.
const fetchAsset=globalThis.fetch.bind(globalThis);
globalThis.fetch=async(input,options)=>{
 const url=typeof input==='string'?input:input.url||String(input);
 if(!url.endsWith('/decoder_model_merged_quantized.onnx'))return fetchAsset(input,options);
 const responses=await Promise.all([0,1,2,3].map(i=>fetchAsset(url+'.part'+i,options)));
 if(responses.some(r=>!r.ok))throw Error('The local speech model is incomplete.');
 const parts=await Promise.all(responses.map(r=>r.arrayBuffer())),size=parts.reduce((n,b)=>n+b.byteLength,0);
 return new Response(new Blob(parts),{status:200,headers:{'Content-Type':'application/octet-stream','Content-Length':String(size)}});
};
env.allowRemoteModels=false;
env.allowLocalModels=true;
env.localModelPath=new URL('./speech-assets/models/',import.meta.url).href;
env.backends.onnx.wasm.wasmPaths=new URL('./speech-assets/vendor/',import.meta.url).href;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.proxy=false;
env.useBrowserCache=true;
let recognizer;
self.onmessage=async({data})=>{try{
 const downloads=new Map();
 recognizer||=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny.en',{quantized:true,progress_callback:p=>{
  if(p.status==='progress'){downloads.set(p.file,{loaded:p.loaded||0,total:p.total||0});const all=[...downloads.values()],total=all.reduce((s,x)=>s+x.total,0),loaded=all.reduce((s,x)=>s+x.loaded,0);self.postMessage({type:'status',text:'正在加载本地语音模型'+(total?' · '+Math.min(99,Math.round(loaded/total*100))+'%':'' )});}
 }});
 self.postMessage({type:'status',text:'正在设备上识别英文，请保持页面打开…'});
 const pcm=levelSpeech(new Float32Array(data.samples));
 const result=await recognizer(pcm,recognitionOptions(pcm.length/16000,data.precise));
 self.postMessage({type:'result',text:result.text,chunks:result.chunks||[]});
}catch(e){self.postMessage({type:'error',message:String(e?.message||e)});}};
