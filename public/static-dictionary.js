const base=new URL('./dictionary/',import.meta.url),cache=new Map();
async function load(name,signal){if(signal?.aborted)throw new DOMException('Aborted','AbortError');if(cache.has(name))return cache.get(name);const result=await fetch(new URL(name,base),{signal});if(!result.ok)throw Error('词典数据暂时没有加载成功，请检查网络后重试。');let data;if(name.endsWith('.gz')){const bytes=new Uint8Array(await result.arrayBuffer());if(bytes[0]===31&&bytes[1]===139){if(!globalThis.DecompressionStream)throw Error('请使用最新版Safari、Chrome或Edge打开词典。');data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();}else data=JSON.parse(new TextDecoder().decode(bytes));}else data=await result.json();cache.set(name,data);if(cache.size>70)cache.delete(cache.keys().next().value);return data;}
const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().slice(0,80);
const typeMatch=(r,kind)=>kind==='all'||Boolean(r[6])===(kind==='phrase');
function item(r){return {id:'dict-'+encodeURIComponent(r[0].toLowerCase()),en:r[0],zh:(r[1]||'').replaceAll('\\n','；'),definition:r[8]||(r[2]||'').replaceAll('\\n','; '),phonetic:r[3],tags:r[4],frequency:r[5]===1000000?null:r[5],isPhrase:!!r[6],exchange:r[7],example:r[9]||null,exampleSource:r[9]?'Wordset / WordNet':null,synonyms:r[10]?JSON.parse(r[10]):[],pos:r[11]||'',source:r[9]?'ECDICT · Wordset':'ECDICT',license:r[9]?'MIT + CC BY-SA 4.0 / WordNet':'MIT'};}
const aliases={'舍不得':['part with','hold on','reluctant','attachment'],'说不清':['express','articulate','get across'],'分身乏术':['overwhelmed','overload','stretched'],'氛围':['atmosphere','ambience'],'上手':['get the hang','learn the ropes']};
function compare(a,b,query,kind){const exact=Number(normalize(b[0])===query)-Number(normalize(a[0])===query);if(exact)return exact;if(kind==='phrase'||query.includes(' ')){const v=(b[12]||0)-(a[12]||0)||(a[13]||1000000)-(b[13]||1000000);if(v)return v;}return a[5]-b[5]||a[0].length-b[0].length||a[0].localeCompare(b[0]);}
export async function searchStaticDictionary({query='',kind='all',page=0,limit=24,signal}={}){
 query=normalize(query);kind=['all','phrase','word'].includes(kind)?kind:'all';page=Math.max(0,Math.min(300,Number(page)||0));limit=Math.max(1,Math.min(60,Number(limit)||24));const manifest=await load('manifest.json',signal);let rows=[],hasMore=false;
 if(!query){rows=await load('default-'+kind+'.json.gz',signal);hasMore=rows.length>(page+1)*limit;rows=rows.slice(page*limit,(page+1)*limit);}
 else if(/^[a-z0-9' .-]+$/.test(query)){
  const keys=Object.keys(manifest.prefixes).filter(k=>k.startsWith(query.slice(0,2))||query.startsWith(k)&&k.length===2);
  const groups=await Promise.all(keys.map(k=>load('en-'+manifest.prefixes[k]+'.json.gz',signal)));
  rows=groups.flat().filter(r=>normalize(r[0]).startsWith(query)&&typeMatch(r,kind)).sort((a,b)=>compare(a,b,query,kind));hasMore=rows.length>(page+1)*limit;rows=rows.slice(page*limit,(page+1)*limit);
 }else{
  const pair=(query.match(/[\u4e00-\u9fff]{2}/)||[])[0];
  if(pair){let hash=0;for(const ch of pair)hash=(hash*31+ch.charCodeAt(0))&255;const index=await load('zh-'+hash+'.json.gz',signal);let refs=(index[pair]||[]).filter(n=>kind==='all'||Boolean(n%2)===(kind==='phrase'));
   // Two-character gloss queries can paginate references before fetching records.
   // Longer queries intersect their complete bigram posting lists first.
   for(let i=0;i<query.length-1;i++){const p=query.slice(i,i+2);if(p===pair||!/[\u4e00-\u9fff]{2}/.test(p))continue;let h=0;for(const ch of p)h=(h*31+ch.charCodeAt(0))&255;const other=await load('zh-'+h+'.json.gz',signal),allowed=new Set(other[p]||[]);refs=refs.filter(n=>allowed.has(n));}
   const accepted=[];let offset=0,wanted=(page+1)*limit+1;
   while(accepted.length<wanted&&offset<refs.length){const chunk=refs.slice(offset,offset+96);offset+=chunk.length;const ids=[...new Set(chunk.map(n=>Math.floor(n/manifest.locatorBase)))],loaded=await Promise.all(ids.map(async id=>[id,await load('en-'+id+'.json.gz',signal)])),map=new Map(loaded);for(const ref of chunk){const id=Math.floor(ref/manifest.locatorBase),row=map.get(id)[Math.floor((ref%manifest.locatorBase)/2)];if(row&&(row[1]||'').includes(query))accepted.push(row);}}
   hasMore=accepted.length>(page+1)*limit||offset<refs.length;rows=accepted.slice(page*limit,(page+1)*limit);
  }
 }
 if(!rows.length&&page===0&&aliases[query]){const seen=new Set();for(const term of aliases[query]){const r=await searchStaticDictionary({query:term,kind,limit:8,signal});for(const p of r.items)if(!seen.has(p.id)){seen.add(p.id);rows.push(p);}}return {query,kind,page,limit,hasMore:false,items:rows.slice(0,limit),expandedFrom:aliases[query]};}
 return {query,kind,page,limit,hasMore,items:rows.map(item)};
}
