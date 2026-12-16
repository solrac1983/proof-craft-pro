import {createHash} from 'node:crypto'
import {createReadStream,existsSync,mkdirSync,renameSync} from 'node:fs'

const repo='https://huggingface.co/ggml-org/Qwen3-VL-2B-Instruct-GGUF/resolve/ea6a11058182570be6436b9a2e4ee7f7b49f908d/'
mkdirSync('runtime/ai',{recursive:true})
const files=[['',1834427296,'b7802e29f71a9e5b5e3f83f613df898a2204342dcea71a231ea501d481813c39'],['mmproj-',445053056,'69066c8f279ec85ff48ab4059f6ebba0d2932ca57667f2bbdac7d9805bca9e7b']]
await Promise.all(files.map(async ([prefix,size,sha])=>{
 const name=prefix+'Qwen3-VL-2B-Instruct-Q8_0.gguf',dest='runtime/ai/'+name,tmp=dest+'.part'
 if(!existsSync(dest)){
  // Completed ranges can arrive out of order, so length alone is not a checkpoint.
  const offset=0
  const step=16*1024*1024
  let next=offset,done=offset
  const file=await (await import('node:fs/promises')).open(tmp,'w+')
  try{
   async function worker(){
    while(next<size){
     const start=next,end=Math.min(start+step,size)-1
     next=end+1
     let error
     for(let i=0;i<6;i++){
      try{
       const r=await fetch(repo+name+'?download=true',{headers:{Range:'bytes='+start+'-'+end},signal:AbortSignal.timeout(150000)})
       if(r.status!==206||r.headers.get('content-range')!=='bytes '+start+'-'+end+'/'+size)throw Error('HTTP '+r.status)
       const buf=new Uint8Array(await r.arrayBuffer())
       if(buf.length!==end-start+1)throw Error('Incompleto')
       const wr=await file.write(buf,0,buf.length,start)
       if(wr.bytesWritten!==buf.length)throw Error('Gravação incompleta')
       done+=buf.length;console.log(name,Math.floor(100*done/size)+'%')
       error=null;break
      }catch(e){error=e;console.log(e.message);await new Promise(r=>setTimeout(r,3000*(i+1)))}
     }
     if(error)throw error
    }
   }
   await Promise.all(Array.from({length:prefix?3:8},worker))
  }finally{await file.close()}
 }
 const hash=createHash('sha256')
 for await(const chunk of createReadStream(existsSync(dest)?dest:tmp))hash.update(chunk)
 if(hash.digest('hex')!==sha)throw Error('SHA-256 incorreto '+name)
 if(!existsSync(dest))renameSync(tmp,dest)
 console.log('OK',name)
}))
