import {icon} from './icons.js'
import {topics,groups,draw} from './topics.js'
import {sample,notes,suggestions} from './demo.js'
import {analyze,size,trimWords,limits,smallEdit,localTips,targetOf,buildRecord} from './engine.js'
import {decode,recorder,transcribe,cancelSpeech} from './audio.js'
import {save,list,remove} from './store.js'
import {searchDictionaries} from './dictionary-search.js'
const $=s=>document.querySelector(s),app=$('#app'),sheet=$('#sheet')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(action,label,cls='soft',disabled=false)=>`<button type="button" class="${cls}" data-do="${action}" ${disabled?'disabled':''}>${label}</button>`
const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
const lock=open=>`<svg class="padlock" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="${open?'M7 10V7a5 5 0 0 1 10-1':'M7 10V7a5 5 0 1 1 10 0v3'}M12 15v2"/></svg>`
const dice='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="4" transform="rotate(12 12 12)"/><path stroke-linecap="round" stroke-width="3" d="M8.5 7h.1M12 12h.1 M15.5 17h.1"/></svg>'
let demo=new URLSearchParams(location.search).get('demo')==='1',group=0,seconds=45,step=0,r,deadline,interval,peekTimeout,stopMic,request,toastTimer,loaded=[],urls=[],lookup,editing=false,busy=false,attempt=0,server=false

fetch('./api/status').then(x=>x.json()).then(x=>{server=x.review===true}).catch(()=>{})
function notify(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3000)}
function fresh(card){return {card,id:crypto.randomUUID(),notes:demo?[...notes]:['','',''],seconds,seen:[card.id],takes:[],tips:[],selected:[],peeked:false,mode:'local',consent:false}}
const steps=['抽题','独立备稿','第一遍','复盘','重说对比']
function shell(body){
 urls.forEach(x=>URL.revokeObjectURL(x));urls=[]
 app.innerHTML=`<header><div class="nav"><a class="logo" href="./"><img src="logo.svg" alt="">Between <b>Speak</b></a><nav>${demo?'<span class="tag demo">演示样例</span><a href="./">退出演示</a>':step===0&&!r?'<a class="try" href="?demo=1">'+icon('play')+'免麦演示</a>'+btn('history',icon('book-open')+'练习档案','link'):btn(r?.goals?'restart':'quit',r?.goals?'返回首页':'结束本轮','link')}</nav></div></header>
 <main>${step||demo?`<div class="steps">${steps.map((s,i)=>`<span class="${i===step?'current':i<step?'past':''}"><i>${i<step?'✓':i+1}</i>${s}</span>`).join('')}</div>`:''}${body}</main>`
 for(const a of document.querySelectorAll('[data-play]'))attach(a,r.takes[+a.dataset.play])
 window.scrollTo(0,0)
}
function attach(a,t){const src=t.src||URL.createObjectURL(t.blob);if(!t.src)urls.push(src);a.src=src}
document.addEventListener('play',e=>document.querySelectorAll('audio').forEach(a=>{if(a!==e.target)a.pause()}),true)
function home(){
 step=0;r=null
 shell(`<section class="hero"><div><div class="kicker"><i></i>雅思口语与真实话题小演讲</div><h1>先自己讲，<br>再把${demo?'这一句':'一句话'}<em>讲得更好。</em></h1><p>独立备稿，讲完再看反馈。关掉提示重说一遍，听听两次的差别。</p></div><img src="mic.svg" alt=""></section>
 <section class="panel setup"><div class="sectionTitle"><h2>开始一轮口语练习</h2><small>${icon('clock-3')} 约 5–8 分钟</small></div>
 <div class="categories">${groups.map((s,i)=>btn('group'+i,s,group===i?'selected':'')).join('')}</div>
 <div class="durations">${[45,120].map((d,i)=>btn('length'+d,`<span class="radio"></span><span><strong>${i?'2 分钟':'45 秒'} · ${i?'小演讲':'微观点'}</strong><small>${i?'展开经历，补充细节':'一个立场，一个例子'}</small></span>`,d===seconds?'selected':'')).join('')}</div>
 ${btn('draw',dice+'随机抽一题','primary wide')}
 <div class="mini">${lock(false)} 独立备稿 <i></i> ${icon('mic')} 第一次开口 <i></i> ${icon('sparkles')} 复盘后重说</div></section>
 <a class="demoBar" href="?demo=1"><span class="demoIcon">${icon('play')}</span><div><b>现在不方便开口？</b><p>30 秒体验两遍回答的变化，无需麦克风</p></div><strong>看演示</strong></a>
 <footer>录音仅保存在本机 · ${btn('about','隐私与数据来源','link')}</footer>`)
}
const topic=()=>`<div class="topic"><div class="kicker">${groups[r.card.category]} · ${r.seconds===45?'45 秒微观点':'2 分钟小演讲'}</div><h2 lang="en">${esc(r.card.prompt)}</h2><p>${esc(r.card.zh)}</p></div>`
function picked(){
 step=0
 shell(`<section class="panel chosen">${demo?'<div class="banner">30 秒免麦体验 · 两遍合成音频与预置复盘，演示不写入档案</div>':''}${topic()}
 <p class="hint">${r.card.kind==='official'?'雅思官方公开样题':'原创练习'} · ${seconds===45?'想一个具体例子，讲清一个观点。':'用一个经历说明你的看法。'}</p>
 ${demo?btn('tour',icon('play')+'一键看完整过程 · 约 16 秒','primary wide'):''}
 ${btn('prepare',demo?'自己逐步体验':'开始独立备稿',demo?'link wide':'primary wide')}
 ${demo?'':btn('redraw',r.seen.length===3?'先硬讲这一题吧':icon('rotate-ccw')+'换一题 · 还可换 '+(3-r.seen.length)+' 次','link wide',r.seen.length===3)}</section>`)
}
function clearClock(){clearInterval(interval);deadline=null}
function clock(n,done){
 clearClock();deadline=Date.now()+n*1000
 function tick(){
  const remaining=Math.max(0,deadline-Date.now())
  if($('#timer'))$('#timer').textContent=time(Math.ceil(remaining/1000))
  if($('#meter'))$('#meter').value=remaining/(n*1000)
  if(!remaining){clearClock();done()}
 }
 interval=setInterval(tick,100);tick()
}
function prepare(){
 step=1
 shell(`${topic()}<div class="grid"><section class="panel"><div class="sectionTitle"><h2>三行关键词</h2><b id="timer"></b></div>
 ${['我的立场 / 核心句','一个具体例子 / 理由','收尾 / 补充'].map((s,i)=>`<label class="line"><span>${s}<small id="count${i}">${size(r.notes[i])} / ${limits[i]} 词</small></span><input autocomplete="off" data-line="${i}" maxlength="200" placeholder="只写关键词" value="${esc(r.notes[i])}" ${demo?'readonly':''}></label>`).join('')}
 <div class="helpers">${btn('lookup',icon('search')+'查词')}<details><summary>视角破冰卡</summary><p>${r.card.angles.join(' · ')}</p></details></div></section>
 <aside><div class="locked">${lock(false)}<h3>独立思考中 · AI 教练已锁定</h3><p>备稿时不提供代写。讲完第一遍，再回看停顿和可以换个说法的地方。</p></div>
 ${demo?'<p class="hint">演示样例已填入三行提纲，跳过等待即可看第一遍。</p>':'<p class="hint">麦克风只在你点击录音后开启。首次本机转写按需加载约 55 MB。</p>'}
 ${btn('first',demo?'查看第一遍裸讲':'跳过倒计时，直接开讲','primary wide')}</aside></div>`)
 clock(seconds===45?120:180,()=>{if(sheet.open)sheet.close();$('[data-do=first]').textContent='准备时间到，开始录音';document.querySelectorAll('[data-line]').forEach(x=>x.readOnly=true)})
}
function lines(){return `<ol class="outline">${r.notes.map((x,i)=>`<li>${esc(x||['立场','例子','收尾'][i])}</li>`).join('')}</ol>`}
function takeScreen(i){
 step=i?4:2
 shell(`<section class="panel narrow"><div class="sectionTitle"><h2>第${i?'二':'一'}遍 · ${i?'关提示重说':'独立开口'}</h2><small>${demo?'演示样例':stopMic?'● 录音中':'准备录音'}</small></div>${topic()}${lines()}
 <div id="timer" class="bigClock">${time(seconds)}</div><progress id="meter" max="1" value="1"></progress>
 ${i?`<div class="peek">${btn('peek','想不起来？偷看 2 秒','link')}<div id="peek" hidden></div></div>`:''}
 ${demo?btn(i?'compare':'demoFirst',i?'查看两遍对比':'解锁本轮复盘','primary wide'):stopMic?btn('stop','■　结束录音','primary wide red'):btn(i?'record2':'record1',icon('mic')+'开始录音','primary wide')}
 ${demo&&!i?'<p class="hint center">已准备好第一遍合成录音，下一步可回放。</p>':''}</section>`)
}
function waitScreen(msg,cancel=false){
 shell(`<section class="panel narrow center"><div class="spin"></div><h2 id="status" role="status">${msg}</h2><p class="hint">请保持页面打开</p>${cancel?btn('cancel','取消并保留录音'):''}</section>`)
}
function stop(){
 const end=stopMic;stopMic=null;clearClock();clearTimeout(peekTimeout)
 if(end){waitScreen('正在保存本遍录音');end()}
}
async function startMic(i){
 if(busy||stopMic)return
 busy=true;clearClock()
 const key=++attempt
 try{
  if(!i)step=2
  takeScreen(i)
  const b=$('[data-do^=record]');b.disabled=true;b.textContent='等待麦克风授权…'
  const close=await recorder(blob=>{if(attempt===key)processAudio(blob,i,key)})
  if(attempt!==key){close();return}
  stopMic=close;takeScreen(i);clock(seconds,stop)
 }catch(e){
  if(key===attempt){takeScreen(i);notify(e.name==='NotAllowedError'?'未获得麦克风权限，请允许后重试或使用免麦演示。':e.message)}
 }finally{busy=false}
}
async function processAudio(blob,i,key){
 try{
  waitScreen('正在读取音频')
  const {samples,gaps,duration}=await decode(blob)
  if(key!==attempt)return
  if(duration<1.3)throw Error('这段录音太短，请至少说一句完整的话。')
  waitScreen('正在加载本机转写工具…',true)
  const {text,chunks}=await transcribe(samples,msg=>{if(key===attempt&&$('#status'))$('#status').textContent=msg})
  if(key!==attempt)return
  const t={text:text.trim(),chunks,blob,duration,gaps}
  r.takes[i]=t
  proofread(i,true)
 }catch(e){
  if(key!==attempt)return
  const url=URL.createObjectURL(blob)
  shell(`<section class="panel narrow"><h2>录音已保留</h2><p class="hint">${esc(e.message)}</p><audio controls src="${url}"></audio>${btn('retry','重试转写','primary wide')+btn('again','重新录制','link wide')}</section>`)
  urls.push(url);r.failed={blob,i}
 }
}
function holdEdit(){
 if(!editing||!deadline)return
 clearClock()
 $('#timer').textContent='已暂停'
 $('#editHelp').textContent='请对照录音，只修正听错或漏掉的词。'
}
function proofread(i,timed=false){
 clearClock()
 const take=r.takes[i]
 editing={i,take,drafts:{}}
 const more=take.alternate
 shell(`<section class="panel narrow proof"><div class="sectionTitle"><h2>第${i?'二':'一'}遍 · 核对原话</h2><b id="timer">${timed?'':'手动校对'}</b></div>
 <p id="editHelp" class="hint">${timed?'5 秒后自动继续，回听或编辑会暂停倒计时。':'回听录音，只修正少量错词和漏词。'}</p>
 <audio controls preload="metadata" aria-label="回听本遍录音" data-play="${i}"></audio>
 ${more?`<div class="inline choices">${btn('raw','初次识别','soft')}${btn('alternate','重新识别','soft')}</div>`:''}
 <textarea lang="en" aria-label="本遍英文逐字稿" id="edit" autocapitalize="off" spellcheck="false" rows="6" maxlength="5000">${esc(take.text)}</textarea>
 <small id="editError" role="alert"></small>
 ${btn('edited',i?'确认并查看对比':'确认并查看复盘','primary wide')}
 ${more?'':btn('rescan','听错了？用原录音重新识别','link wide')}
 <small>${more?'可切换两版核对，确认后只使用选中的版本。':'重新识别会用另一种方式分析原录音，耗时稍长。录音留在本机。'}</small>
 </section>`)
 const panel=$('.proof')
 for(const event of ['focusin','pointerdown','play','input'])panel.addEventListener(event,e=>{if(!e.target.closest('button'))holdEdit()},true)
 if(more)chooseText(take.choice||'raw',take.text)
 if(timed)clock(5,()=>{
  if(panel.contains(document.activeElement)||!panel.querySelector('audio').paused||sheet.open){
   $('#timer').textContent='已暂停'
   return
  }
  finishEdit()
 })
}
function chooseText(choice,draft){
 const {take}=editing
 if(!take.alternate)return
 if(editing.choice)editing.drafts[editing.choice]=$('#edit').value
 editing.choice=choice
 const chosen=choice==='alternate'?take.alternate:take.initial
 $('#edit').value=draft??editing.drafts[choice]??chosen.text
 $('#editError').textContent=''
 for(const name of ['raw','alternate'])$('[data-do='+name+']').setAttribute('aria-pressed',String(choice===name))
}
async function rescan(){
 if(!editing||demo)return
 const {i,take}=editing,key=attempt,draft=$('#edit').value
 clearClock();editing=false
 waitScreen('正在重新识别原录音…',true)
 const ctl=new AbortController()
 request=ctl
 try{
  const {samples}=await decode(take.blob)
  if(key!==attempt||ctl.signal.aborted)return
  const result=await transcribe(samples,msg=>{if(key===attempt&&$('#status'))$('#status').textContent=msg},true)
  if(key!==attempt||ctl.signal.aborted)return
  const text=result.text.trim()
  if(text===take.text){notify('两次识别相同，可以回听后修正错词。');return}
  take.initial??={text:take.text,chunks:take.chunks}
  take.alternate={text,chunks:result.chunks}
 }catch{if(key===attempt)notify('已保留原逐字稿，可回听校对。')}
 finally{
  if(request===ctl)request=null
  if(key===attempt){
   proofread(i)
   if(take.alternate){$('#edit').value=draft;chooseText('alternate')}
   else $('#edit').value=draft
  }
 }
}
function finishEdit(){
 if(!editing)return
 clearClock()
 const {i,take:t,choice='raw'}=editing,draft=$('#edit').value.trim()
 const source=choice==='alternate'?t.alternate:t.initial||t
 if(source.text!==draft&&!smallEdit(source.text,draft)){
  $('#editError').innerHTML='改动过多，请只改少量识别错误。'+btn('restore','恢复识别稿','link')
  return
 }
 editing=false
 const changed=t.text!==draft
 if(changed&&!t.initial)t.initial={text:t.text,chunks:t.chunks}
 t.text=draft;t.chunks=source.chunks;t.choice=choice;t.corrected=source.text!==draft
 if(i)return compare()
 if(!changed&&step===3)return review()
 if(step===3)notify('逐字稿已更新，请重新选择目标表达。')
 r.feedback=''
 r.mode='local';r.tips=localTips(t.text);r.selected=[]
 review()
}
function transcript(t,x){
 let html='',start=0
 for(const m of x.marks){
  html+=esc(t.text.slice(start,m.pos))
  html+=m.type==='pause'?`<span class="pause">[停顿 ${m.time.toFixed(1)}s 处]</span> `:`<mark class="${m.type}">${esc(t.text.slice(m.pos,m.pos+m.len))}</mark>`
  start=m.pos+m.len
 }
 return html+esc(t.text.slice(start))
}
const player=(i,t,open=false)=>`<div class="track"><div class="sectionTitle"><b>第${i?'二':'一'}遍</b><small>${t.duration.toFixed(1)} 秒</small></div><audio controls preload="metadata" data-play="${i}"></audio><details ${open?'open':''}><summary>查看逐字稿</summary><p lang="en" class="script">${transcript(t,analyze(t))}</p></details></div>`
function review(){
 step=3
 const t=r.takes[0],x=analyze(t)
 shell(`<div class="sectionTitle reviewTitle"><h1>${lock(true)} ${demo?'教练复盘 · 演示样例':r.mode==='deepseek'?'AI 教练已解锁':'第一遍复盘已解锁'}</h1><small>第一遍 · ${t.duration.toFixed(1)} 秒</small></div>
 <div class="grid review"><section class="panel"><h2>听听刚才的回答</h2><div class="metrics">${[['语速 WPM',x.wpm],['可能填充词',x.fill],['重复基础词',x.repeat],['长停顿',t.gaps.length]].map(([s,n])=>`<div><b>${n}</b><small>${s}</small></div>`).join('')}</div>
 ${player(0,t,true)}
 ${demo?'':btn('checkFirst','听错或漏词？核对逐字稿','soft wide')}
 <p class="legend"><mark class="fill">可能的填充词</mark> <mark class="repeat">重复三次以上</mark></p>
 <small>超过 1.5 秒的低音量段按录音定位，文字位置为估计。语气词可能有实际含义。</small></section>
 <div class="stack"><section class="panel"><div class="sectionTitle"><h2>${r.mode==='local'?'本地表达提示':'换个说法'}</h2><span class="tag">${demo?'预置复盘':r.mode==='local'?'本机分析':'DeepSeek'}</span></div>
 ${demo?'<p class="hint">第一遍反复用了 important。已选好两条，直接关提示重说即可看对比。</p>':r.mode==='local'?`<p class="hint">${esc(r.feedback||'仅在你选择深度复盘后，将题目和本遍逐字稿发给 DeepSeek。录音留在本机。')}</p>${btn('deep',server?'解锁 AI 深度复盘':'尝试 AI 深度复盘','soft wide')}`:''}
 ${r.tips.map((tip,i)=>`<label class="tip"><input type="checkbox" data-tip="${i}" ${r.selected.includes(i)?'checked':''}><div><span class="quote">“${esc(tip.original)}”</span><p>${esc(tip.intent)}</p><strong lang="en">${esc(tip.upgrade)}</strong><small>${esc(tip.why)}</small></div></label>`).join('')}
 ${r.mode==='local'?`<form id="manual"><label>自己补一条想练的表达</label><div class="inline"><input name="goal" placeholder="输入英文短语" maxlength="80" required><button class="soft">添加</button></div></form>`:''}
 </section><section class="challenge"><p id="picked"></p>${btn('second',icon('mic')+'关提示，再讲第二遍','primary wide')}</section></div></div>`)
 updatePick()
}
function updatePick(){
 $('#picked').textContent='勾选 1–2 条，下一遍试着用出来 · 已选 '+r.selected.length
 $('[data-do=second]').disabled=!!r.tips.length&&!r.selected.length
}
async function deep(){
 if(busy||demo)return
 busy=true
 const key=attempt
 const ctl=new AbortController();request=ctl
 const timer=setTimeout(()=>ctl.abort(),12500)
 waitScreen('正在核对原句与表达…',true)
 try{
  const response=await fetch('./api/review',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({topic:r.card.prompt,transcript:r.takes[0].text})})
  const body=await response.json()
  if(key!==attempt)return
  if(body.mode==='deepseek'&&body.items?.length){
   r.mode='deepseek';r.tips=body.items;r.selected=[]
  }else{
   r.feedback=({quota:'今天的深度复盘次数已用完，可继续本地练习。',offline:'AI 教练暂未配置，可继续本地复盘和重说。',insufficient:'没有足够的可核对原句，请参考本地提示。'})[body.reason]||'深度复盘暂不可用，仍可继续本地练习。'
  }
 }catch{if(key===attempt)r.feedback='连接暂时不可用，已保留本地复盘。'}
 finally{clearTimeout(timer);request=null;busy=false;if(key===attempt)review()}
}
async function sampleTake(i){
 const src='./audio/take'+i+'.wav'
 const {duration,gaps}=await decode(await (await fetch(src)).blob())
 const chunks=sample[i].map((text,n)=>({text,timestamp:[n?gaps[n-1]?.end??duration*n/sample[i].length:0,null]}))
 return {src,text:sample[i].join(' '),duration,gaps,chunks}
}
async function demoAction(i){
 const key=attempt
 waitScreen('正在载入演示样例')
 try{
  const t=await demoAudio[i]||await sampleTake(i)
  if(attempt!==key)return
  r.takes[i]=t
  if(i)await compare()
  else{r.mode='sample';r.tips=suggestions;r.selected=[0,2];review()}
  }catch{if(key===attempt){pauseTour();takeScreen(i);notify('演示音频尚未载入，请重试。')}}
}
async function compare(){
 const result=buildRecord(r)
 if(!demo){
  try{await save(result)}catch{result.unsaved=true}
 }
 report(result)
}
function report(record,archived=false){
 step=4;r=record
 const [a,b]=r.takes.map(analyze)
 const pairs=[['可能填充词',a.fill,b.fill],['重复基础词',a.repeat,b.repeat],['长停顿',r.takes[0].gaps.length,r.takes[1].gaps.length],['语速 WPM',a.wpm,b.wpm]]
 shell(`<div class="sectionTitle reviewTitle"><h1>${archived?'练习回顾':'听见两遍的差别'}</h1><span class="tag">${demo?'演示样例 · 合成声音':record.unsaved?'保存失败，暂存于本页':'已存入本机档案'}</span></div>
 <section class="panel results"><h2>${esc(r.topic)}</h2><div class="goals">${r.goals.map(g=>`<div class="${g.found?'met':''}"><strong>${esc(g.phrase)}</strong><span>${g.found?(g.assisted?'借助提示用上':'✓ 已主动用上'):'待巩固'}</span></div>`).join('')||'<small>本轮未设置目标表达</small>'}</div>
 <div class="metrics">${pairs.map(([name,v,w])=>`<div><small>${name}</small><b>${v}<i>→</i>${w}</b></div>`).join('')}</div>
 <small>左为第一遍，右为第二遍。按逐字稿匹配短语，命中仅记作已尝试。重复词按出现至少三次的基础词总次数计算。</small></section>
 <div class="grid players">${r.takes.map((t,i)=>`<div class="panel">${player(i,t,true)}${t.corrected?'<small>已手动校对</small>':''}${!demo&&!archived&&i===1?btn('checkSecond','核对第二遍逐字稿','soft wide'):''}</div>`).join('')}</div>
 <div class="actions">${demo?'<a class="primary" href="./">开始自己的练习</a>':btn('restart','再抽一题','primary')+btn('history','练习档案')}</div>`)
}
function modal(title,html){
 sheet.innerHTML=`<div class="sectionTitle"><h2>${title}</h2>${btn('close','关闭','soft')}</div>${html}`
 if(!sheet.open)sheet.showModal()
}
async function history(){
 try{loaded=await list()}catch{notify('当前浏览器不允许读取练习档案。');return}
 const goals=new Map()
 for(const item of loaded)for(const g of item.goals)if(!goals.has(g.phrase.toLowerCase()))goals.set(g.phrase.toLowerCase(),g)
 modal('练习档案',`<h3>我的表达</h3><div class="goals">${[...goals.values()].map(g=>`<div class="${g.found?'met':''}"><b>${esc(g.phrase)}</b><span>${g.status}${g.assisted?' · 借助提示':''}</span></div>`).join('')||'<p>完成两遍练习后，在这里查看目标表达。</p>'}</div><h3>历史回答</h3>${loaded.map((v,i)=>`<div class="hist">${btn('view'+i,esc(v.topic)+'<small>'+new Date(v.date).toLocaleString('zh-CN')+'</small>','link')}${btn('delete'+i,'删除','link')}</div>`).join('')}<small>保存在当前浏览器。清除网站数据会移除录音和记录。</small>`)
}
function search(){
 modal('查词',`<form id="query" class="inline"><input name="query" maxlength="72" placeholder="输入单词或短语" required autocomplete="off" aria-label="单词或短语"><button class="primary">查询</button></form><div id="entries" role="status">仅展示词典释义和搭配。</div>`)
 $('#query input').focus()
}
async function lookupWord(q){
 lookup?.abort()
 const ctl=new AbortController();lookup=ctl
 const out=$('#entries')
 if(!q){out.textContent='输入单词或短语。';return}
 out.textContent='查询中…'
 try{
 const data=await searchDictionaries({query:q,limit:6,signal:ctl.signal})
 if(ctl.signal.aborted)return
 out.innerHTML=data.items.slice(0,6).map(w=>`<article><h3>${esc(w.en)}</h3>${[w,...(w.alternatives||[])].map(v=>`<p>${esc(v.definition||v.zh)}</p>${v.zh&&v.definition?`<p>${esc(v.zh)}</p>`:''}<small>${esc(v.source)}</small>`).join('')}</article>`).join('')||'未找到，请换个词试试。'
 }catch{if(!ctl.signal.aborted)out.textContent='暂时无法加载词典，请检查网络。'}
}
sheet.onclick=e=>{if(e.target===sheet){const b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)sheet.close()}}
sheet.onclose=()=>lookup?.abort()
function quit(){
 ++attempt;request?.abort();cancelSpeech();clearClock();clearTimeout(peekTimeout);stopMic?.();stopMic=null;busy=false;editing=false
 if(sheet.open)sheet.close()
 home()
}
const demoAudio=[]
let tourTimer,touring=false
function pauseTour(){
 clearTimeout(tourTimer)
 touring=false
 document.querySelector('.tour-control')?.remove()
 document.body.classList.remove('touring')
}
function autoTour(){
 if(!demo||touring)return
 touring=true
 for(const i of [0,1]){
  demoAudio[i]=sampleTake(i).catch(()=>{demoAudio[i]=null;return null})
 }
 const control=document.createElement('div')
 control.className='tour-control'
 control.innerHTML='<span>自动演示 · 无声</span>'+btn('pauseTour','改为手动','link')
 document.body.append(control)
 document.body.classList.add('touring')
 const advance=(ms,fn)=>{tourTimer=setTimeout(async()=>{
   if(!touring)return
   await fn()
 },ms)}
 prepare()
 advance(3600,()=>{
  clearClock();takeScreen(0)
  advance(2300,async()=>{
   await demoAction(0)
   if(!touring||!$(".review"))return pauseTour()
   advance(7000,()=>{
    takeScreen(1)
    advance(2300,async()=>{pauseTour();await demoAction(1)})
   })
  })
 })
}
document.addEventListener('click',()=>{if(touring)pauseTour()},true)
document.addEventListener('keydown',()=>{if(touring)pauseTour()},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&touring)pauseTour()})
function act(a){
 if(touring)pauseTour()
 if(a.startsWith('group')){group=Number(a.slice(5));home();return}
 if(a.startsWith('length')){seconds=Number(a.slice(6));home();return}
 if(a.startsWith('view')){sheet.close();report(loaded[Number(a.slice(4))],true);return}
 if(a.startsWith('delete')){const idx=Number(a.slice(6));if(confirm('删除这次的两段录音、逐字稿与表达记录？'))return remove(loaded[idx].id).then(()=>{if(r?.id===loaded[idx].id)home();return history()});return}
 switch(a){
  case 'tour':autoTour();break
  case 'pauseTour':pauseTour();break
  case 'history':return history()
  case 'close':sheet.close();break
  case 'about':modal('隐私与数据来源','<p>转写使用本机 Whisper tiny.en。录音留在本机。点击深度复盘后，仅将题目和首遍文字交给 DeepSeek 处理。每日次数按网络地址的单向摘要统计。</p><p>演示样例使用合成英语与预置反馈。命中检测依赖转写，仅作练习参考。</p><p>词典使用 ECDICT、FreeDict 与 Wordset。<a href="./vendor/OPEN-DATA-ATTRIBUTION.md">词典许可</a> · <a href="./speech-assets/NOTICE.txt">语音模型许可</a> · <a href="./vendor/LUCIDE-LICENSE.txt">图标许可</a></p><p><a target="_blank" rel="noopener" href="'+esc(topics[0].sourceUrl)+'">口语官方样题来源</a> · 其余 32 题为原创练习</p>');break
  case 'quit':modal('结束本轮练习？','<p>本轮尚未完成，退出后不会保存本轮录音。</p>'+btn('restart','结束本轮','primary')+btn('close','继续练习','link'));break
  case 'restart':quit();break
  case 'draw':r=fresh(draw(group,[]));picked();break
  case 'redraw':if(r.seen.length<3){r.card=draw(group,r.seen);r.seen.push(r.card.id);picked()}break
  case 'prepare':prepare();break
  case 'lookup':search();break
  case 'first':clearClock();if(demo)takeScreen(0);else return startMic(0);break
  case 'record1':return startMic(0)
  case 'record2':return startMic(1)
  case 'stop':stop();break
  case 'cancel':request?.abort();cancelSpeech();break
  case 'retry':return processAudio(r.failed.blob,r.failed.i,attempt)
  case 'again':takeScreen(r.failed.i);break
  case 'edited':return finishEdit()
  case 'checkFirst':proofread(0);break
  case 'checkSecond':proofread(1);break
  case 'restore':$('#edit').value=(editing.choice==='alternate'?editing.take.alternate:editing.take.initial||editing.take).text;$('#editError').textContent='';break
  case 'raw':case 'alternate':chooseText(a);break
  case 'rescan':return rescan()
  case 'deep':return deep()
  case 'demoFirst':return demoAction(0)
  case 'second':takeScreen(1);break
  case 'peek':{
   const peek=$('#peek');r.peeked=true
   peek.textContent=r.selected.map(n=>targetOf(r.tips[n])).join(' · ')
   peek.hidden=false;const button=$('[data-do=peek]');button.hidden=true
   clearTimeout(peekTimeout)
   peekTimeout=setTimeout(()=>{peek.hidden=true;button.hidden=false;button.textContent='已借助提示 · 再看 2 秒'},2000)
   break
  }
  case 'compare':return demoAction(1)
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(b&&!b.disabled)Promise.resolve().then(()=>act(b.dataset.do)).catch(()=>notify('操作暂未完成，请重试。'))
})
document.addEventListener('input',e=>{
 const el=e.target
 if(el.dataset.line!==undefined&&!e.isComposing){
  const i=Number(el.dataset.line)
  if(size(el.value)>limits[i]){el.value=trimWords(el.value,limits[i]);notify('只写关键词，不要写逐字稿')}
  r.notes[i]=el.value;$('#count'+i).textContent=size(el.value)+' / '+limits[i]+' 词'
 }
 if(el.id==='edit')$('#editError').textContent=''
})
document.addEventListener('change',e=>{
 const el=e.target
 if(el.dataset.tip===undefined)return
 if(el.checked&&r.selected.length>=2){el.checked=false;notify('最多选两条，把注意力留给重说。');return}
 r.selected=[...document.querySelectorAll('[data-tip]:checked')].map(x=>Number(x.dataset.tip))
 updatePick()
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target
 if(form.id==='query')lookupWord(form.elements.query.value.trim())
 if(form.id==='manual'){
  const text=form.elements.goal.value.trim()
  if(!/[a-z]/i.test(text)||size(text)>12){notify('请填写不超过 12 词的英文短语。');return}
  if(r.selected.length>=2){notify('请先取消勾选一条表达。');return}
  r.selected.push(r.tips.length)
  r.tips.push({original:'自主练习',intent:'下一遍试着用上',upgrade:text,why:'自选表达',target:text})
  review()
 }
})
window.addEventListener('pagehide',()=>{if(stopMic)stop();cancelSpeech();request?.abort()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stopMic)stop()})
if(demo){r=fresh(topics[0]);picked()}else home()

