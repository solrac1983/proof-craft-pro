import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {existsSync,writeFileSync,openSync,closeSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {availableParallelism} from 'node:os'

const root='runtime/ai/',file='Qwen3-VL-2B-Instruct-Q8_0.gguf'
const exe=root+'bin/llama-server.exe'
export const bundled=[exe,root+file,root+'mmproj-'+file].every(p=>existsSync(p))
export const alias='qwen3-vl-2b-local'
const endpoint='http://127.0.0.1:11439'
const secret=randomBytes(32).toString('hex')
let child,starting
const headers={'Content-Type':'application/json',Authorization:'Bearer '+secret}
export function stopAI(){child?.kill();child=undefined}
process.once('exit',stopAI)
async function launch(){
 if(!bundled)throw Error('Arquivos de IA ausentes na homologação.')
 const key=root+'local.key'
 writeFileSync(key,secret)
 const log=openSync(root+'engine.log','w')
 const threads=String(Math.max(1,Math.min(12,Math.floor(availableParallelism()/2))))
 const proc=spawn(exe,['--model',root+file,'--mmproj',root+'mmproj-'+file,'--alias',alias,
  '--host','127.0.0.1','--port','11439','--api-key-file',key,'--offline','--no-webui','--parallel','1',
  '--ctx-size','8192','--threads',threads,'--threads-batch',threads,'--image-max-tokens','1024','--no-warmup'],
  {windowsHide:true,stdio:['ignore',log,log]})
 closeSync(log)
 let failed
 proc.on('error',e=>{failed=e})
 proc.on('exit',()=>{if(child===proc)child=undefined})
 child=proc
 for(let i=0;i<180;i++){
  if(failed||proc.exitCode!==null)throw failed||Error('Falha ao iniciar o modelo. Consulte runtime/ai/engine.log.')
  try{
   const r=await fetch(endpoint+'/v1/models',{headers,redirect:'error',signal:AbortSignal.timeout(1500)})
   if(r.ok&&(await r.json()).data.some(x=>x.id===alias)){
    console.log('IA local pronta: '+alias)
    return
   }
  }catch{}
  await delay(500)
 }
 stopAI()
 throw Error('Tempo de inicialização da IA excedido.')
}
export async function startAI(){
 if(starting)return starting
 if(child&&child.exitCode===null)return
 starting=launch()
 try{await starting}catch(e){stopAI();throw e}finally{starting=null}
}
export async function complete(body,signal){
 await startAI()
 return fetch(endpoint+'/v1/chat/completions',{method:'POST',headers,redirect:'error',
  body:JSON.stringify({...body,model:alias}),signal:signal||AbortSignal.timeout(300000)})
}
