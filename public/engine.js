export const limits=[18,25,15]
const words=/[a-z]+(?:['’][a-z]+)*|\d+|[\u3400-\u9fff]/gi
export const size=s=>(s.match(words)||[]).length
export function trimWords(s,n){
 const matches=[...s.matchAll(words)]
 return matches.length<=n?s:s.slice(0,matches[n].index).trimEnd()
}
const clean=s=>s.toLowerCase().replaceAll('’',"'").match(/[a-z]+(?:'[a-z]+)*|\d+/g)||[]
export function smallEdit(a,b){
 const x=clean(a),y=clean(b),cap=x.length>24?2:1
 if(!y.length||Math.abs(a.length-b.length)>22||Math.abs(x.length-y.length)>cap)return false
 let row=Array.from({length:y.length+1},(_,i)=>i)
 for(let i=1;i<=x.length;i++){
  const next=[i]
  for(let j=1;j<=y.length;j++)next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+Number(x[i-1]!==y[j-1]))
  row=next
 }
 return row.at(-1)<=cap
}
export function pauses(samples,rate=16000){
 const step=Math.round(rate*.02),levels=[]
 for(let i=0;i<samples.length;i+=step){
  let power=0
  for(let j=i;j<i+step&&j<samples.length;j++)power+=samples[j]**2
  levels.push(Math.sqrt(power/step))
 }
 const peak=Math.max(...levels)
 if(peak<.003)return null
 const cutoff=Math.max(.001,Math.min(.025,peak*.045)),runs=[]
 let prior=-1
 for(let i=0;i<levels.length;i++)if(levels[i]>=cutoff){
  if(prior>=0&&(i-prior-1)*step>rate*1.5)runs.push({start:(prior+1)*step/rate,end:i*step/rate})
  prior=i
 }
 return runs
}
const basic=new Set('important good very really think bad great nice thing things big interesting like happy people a_lot'.split(' '))
export function analyze({text,duration,gaps=[],chunks=[]}){
 const all=clean(text),counts=new Map()
 for(const w of all)if(basic.has(w))counts.set(w,(counts.get(w)||0)+1)
 const repeats=[...counts].filter(([,n])=>n>=3)
 const marks=[],fillers=[...text.matchAll(/\b(?:umm*|uh+|erm?|you\s+know|actually|well|like)\b/gi)]
 const used=new Set()
 for(const m of fillers){
  const before=text.slice(0,m.index)
  if(/^like$/i.test(m[0])&&/\b(?:i|we|they|you|really|feel|looks?|sounds?|seems?|would|don't|doesn't|i'd|i’d|didn't|just|things|to)\s+$/i.test(before))continue
  marks.push({pos:m.index,len:m[0].length,type:'fill'});used.add(m.index)
 }
 for(const m of text.matchAll(/\b[a-z]+\b/gi))if(!used.has(m.index)&&repeats.some(([w])=>w===m[0].toLowerCase()))marks.push({pos:m.index,len:m[0].length,type:'repeat'})
 const boundaries=[...text.matchAll(/\S+/g)]
 for(const gap of gaps){
  let time=(gap.start+gap.end)/2,idx=0
  for(const chunk of chunks){
   if((chunk.timestamp?.[0]??0)>=time)break
   idx+=chunk.text.trim().split(/\s+/).length
  }
  if(idx<=0||idx>=boundaries.length)idx=Math.round(time/duration*boundaries.length)
  let pos=boundaries[idx]?.index??text.length
  const overlap=marks.find(m=>m.pos<pos&&pos<m.pos+m.len)
  if(overlap)pos=overlap.pos
  marks.push({pos,len:0,type:'pause',time:gap.start})
 }
 return {wpm:Math.round(all.length*60/duration),count:all.length,fill:used.size,repeat:repeats.reduce((s,[,n])=>s+n,0),repeats,marks:marks.sort((a,b)=>a.pos-b.pos||a.len-b.len)}
}
export function targetOf(item){return item.target||item.upgrade.split(/[(（]/)[0].trim().replace(/[.!?]$/,'')}
export function hit(text,target){
 const normalize=s=>' '+clean(s).join(' ')+' '
 return !!clean(target).length&&normalize(text).includes(normalize(target))
}
export function localTips(text){
 const rules=[
 [/\bvery important to me\b/i,'想说这件事对你意义很大。','means a lot to me','谈个人感受时可以直接说出它对你的意义。'],
 [/\bdiscuss(?:ed|ing)? about\b/i,'讨论一件事。','talk about','talk 后接 about，discuss 后面可以直接接讨论的对象。'],
 [/\bmore better\b/i,'想强调有明显改善。','much better','better 已是比较级，强调程度时用 much。'],
 [/\bvery good at\b/i,'想说某人很擅长一件事。','really good at','日常交流中可以用 really 加强语气。'],
 [/\b(?:I am|I'm|I’m) agree\b/i,'表示自己赞同。','I agree','agree 已经是动词，可以直接跟在主语后。'],
 [/\bdepends? of\b/i,'说明某事取决于一个条件。','depends on','常用搭配是 depend on，主语是 it 时用 depends。'],
 [/\bin my opinion\b/i,'引出自己的看法。','the way I see it','口头分享时可以这样引出个人观点。'],
 [/\bfor example\b/i,'想引出一个例子。','for instance','换一种常用的说法引出例子。'],
 [/\bI think\b/i,'想表达个人看法。','I feel that','如果接下来是个人感受，可以换用这个开头。']
 ]
 return rules.flatMap(([re,intent,upgrade,why])=>{const match=text.match(re);return match?[{original:match[0],intent,upgrade:upgrade+'（日常口语）',why,target:upgrade}]:[]}).slice(0,3)
}
export function buildRecord(run){
 const [one,two]=run.takes
 const targets=run.goals??run.selected.map(i=>({phrase:targetOf(run.tips[i]),assisted:run.peeked}))
 const goals=targets.map(({phrase,assisted})=>{const found=hit(two.text,phrase)
 return {phrase,found,assisted,status:found?'已尝试':'待巩固'}})
 if(run.goals)return {...run,goals}
 return {id:run.id,date:Date.now(),topic:run.card.zh,prompt:run.card.prompt,notes:run.notes,goals,takes:[one,two],mode:run.mode,seconds:run.seconds}
}
