// At 16 kHz, measure peaks every 20 ms. Only lift unusually quiet passages.
// A short look-ahead prevents clipping at the start of a louder syllable.
export function levelSpeech(input){
 const hop=320, peaks=new Float32Array(Math.ceil(input.length/hop))
 let loudest=0
 for(let i=0;i<input.length;i++){
  const a=Math.abs(input[i]),j=Math.floor(i/hop)
  if(a>peaks[j])peaks[j]=a
  if(a>loudest)loudest=a
 }
 const output=new Float32Array(input.length)
 let previous=1
 const target=Math.min(.22,Math.max(.08,loudest*.3))
 for(let j=0;j<peaks.length;j++){
  const next=Math.max(...peaks.subarray(Math.max(0,j-5),j+7))
  const region=peaks.subarray(Math.max(0,j-18),j+19)
  const peak=Math.max(...region)
  // Avoid turning a steady noise floor into speech during long pauses.
  const contrast=peak>Math.min(...region)*1.6
  const wanted=peak>.00015&&contrast?Math.max(1,Math.min(32,target/peak)):1
  const gain=Math.min(wanted,previous*1.65,Math.max(1,.95/(next||1)))
  for(let k=0;k<hop&&j*hop+k<input.length;k++){
   const i=j*hop+k
   output[i]=input[i]*(previous+(gain-previous)*(k+1)/hop)
  }
  previous=gain
 }
 return output
}
export function recognitionOptions(seconds,precise=false){
 // Keep a second window near the end of the 30 s context to recover trailing words.
 const chunk=precise?20:30
 return {chunk_length_s:chunk,stride_length_s:precise?3:5,
  return_timestamps:true,max_new_tokens:224,num_beams:precise?2:1}
}
