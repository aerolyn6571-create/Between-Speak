let db
function connect(){
 return db||=new Promise((resolve,reject)=>{
 const req=indexedDB.open('between-speak-v6',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('rounds',{keyPath:'id'})
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
 })
}
async function query(action){
 const base=await connect()
 return new Promise((resolve,reject)=>{
 const tx=base.transaction('rounds','readwrite')
 const req=action(tx.objectStore('rounds'))
 tx.oncomplete=()=>resolve(req.result)
 tx.onabort=tx.onerror=()=>reject(tx.error)
 })
}
export const save=r=>query(s=>s.put(r))
export const list=async()=>(await query(s=>s.getAll())).sort((a,b)=>b.date-a.date)
export const remove=id=>query(s=>s.delete(id))
