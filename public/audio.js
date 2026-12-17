import {pauses} from './engine.js'
export async function decode(blob){
 const Ctx=window.OfflineAudioContext||window.webkitOfflineAudioContext
 const tmp=new Ctx(1,1,16000)
 const track=await tmp.decodeAudioData(await blob.arrayBuffer())
 const data=track.getChannelData(0)
 const gaps=pauses(data,track.sampleRate)
 if(!gaps) throw Error('录音音量太低，检查麦克风后再试。')
 return {samples:data,gaps,duration:track.duration}
}
let active
export function cancelSpeech(){active?.()}
export function transcribe(samples,status,precise=false){
 return new Promise((resolve,reject)=>{
  const w=new Worker('./speech-worker.js',{type:'module'})
  function end(result){clearTimeout(timer);w.terminate();active=null;result?.text?.trim()?resolve(result):reject(Error('此设备暂时无法转写。请保留页面并重试。'))}
  const timer=setTimeout(()=>end(),precise?300000:180000)
  active=()=>end()
  w.onmessage=({data})=>data.type==='status'?status(data.text):end(data.type==='result'?data:null)
  w.onerror=()=>end()
  w.postMessage({samples:samples.buffer,precise},[samples.buffer])
 })
}
export async function recorder(onStop){
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('当前浏览器无法录音，请用 Safari 或 Chrome，或试试免麦演示。')
 const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},autoGainControl:{ideal:true},noiseSuppression:{ideal:true},echoCancellation:{ideal:true}}})
 const close=()=>stream.getTracks().forEach(t=>t.stop())
 try{
 const mimeType=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(m=>MediaRecorder.isTypeSupported(m))
 const rec=new MediaRecorder(stream,mimeType?{mimeType}:undefined),parts=[]
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 rec.onstop=()=>{close();onStop(new Blob(parts,{type:rec.mimeType||mimeType}))}
 rec.start(750)
 return ()=>{if(rec.state!=='inactive')rec.stop();close()}
 }catch(e){close();throw e}
}
