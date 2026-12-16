import {alias,startAI,stopAI} from './llama.mjs'
import {ai,model,localFetch,checkout} from './integrations.mjs'
import {init} from './backend.mjs'
import {seed,site,email,people} from './seed.mjs'
import {serve} from 'tinbase/node'
import {readFileSync,existsSync,statSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,extname,sep} from 'node:path'
import {execFile} from 'node:child_process'
import {stripTypeScriptTypes} from 'node:module'
import {pathToFileURL} from 'node:url'

const test=process.argv.includes('--test')||process.argv.includes('--test-ai')
const b=await init(test||process.argv.includes('--temporary'))
try{
 const applied=await b.db.listAppliedMigrations()
 if(b.db.migrationFailure||applied.length<72)throw Error('Migração incompleta. Confira o log antes de continuar.')
 console.log(applied.length-2,'migrações do projeto aplicadas.')
 if(model===alias&&(!test||process.argv.includes('--test-ai'))&&!process.argv.includes('--check')){
  await startAI()
 }
 const password=await seed(b,!test&&!process.argv.includes('--temporary'))
 const payment=checkout(b)
 const root=resolve('runtime/site')
 const home=readFileSync(root+'/index.html','utf8').replace('<head>','<head><script>window.LOCAL_PUBLIC_KEY='+JSON.stringify(b.anonKey)+'</script>').replace('<body>','<body><div style="position:fixed;bottom:2px;left:4px;pointer-events:none;z-index:9999;background:#153e48;color:white;font:11px Arial;padding:3px 7px;border-radius:5px">LOCAL · TESTES</div>')
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.json':'application/json','.pdf':'application/pdf'}
 const headers={'Content-Security-Policy':"default-src 'self'; connect-src 'self' ws://127.0.0.1:8080; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; frame-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; form-action 'self'",'Cache-Control':'no-store'}
 mkdirSync('runtime/functions',{recursive:true})
 // Only the local-only functions are registered. No production .env is loaded.
 writeFileSync('runtime/functions/sanitization.mjs',stripTypeScriptTypes(readFileSync('../supabase/functions/_shared/sanitization.ts','utf8')))
 for(const name of [...ai,'adaptive-analysis','manage-user','create-user','check-ai-usage','check-overdue-invoices']){
  const src=readFileSync('../supabase/functions/'+name+'/index.ts','utf8')
   .replace('const AI_TIMEOUT_MS = 120_000;', 'const AI_TIMEOUT_MS = 900_000;')
   .replace(/^import .*https:.*$/gm,'').replace(/^(?:Deno\.)?serve\(/m,'export default (')
   .replaceAll('Deno.env.get(', 'getEnv(')
    .replace('../_shared/sanitization.ts','./sanitization.mjs').replaceAll('await fetch(', 'await localFetch(')
  const file=resolve('runtime/functions/'+name+'.mjs')
  writeFileSync(file,"import {createClient} from '@supabase/supabase-js';let env,localFetch;const base64Encode=x=>Buffer.from(x).toString('base64');export function configure(values,local){env=values;localFetch=local}const getEnv=k=>env[k];\n"+stripTypeScriptTypes(src))
  const mod=await import(pathToFileURL(file))
  mod.configure({SUPABASE_URL:site,SUPABASE_ANON_KEY:b.anonKey,SUPABASE_SERVICE_ROLE_KEY:b.serviceRoleKey,LOVABLE_API_KEY:'local'},localFetch.bind(null,name))
  b.functions.register(name,mod.default)
 }
 const handle=async req=>{
  const u=new URL(req.url),p=u.pathname
  if(u.origin!==site||(req.headers.has('origin')&&req.headers.get('origin')!==site))return new Response('Origem inválida',{status:403})
  if(p.startsWith('/teste-pagamento/'))return payment(req)
  if(p==='/local/status')return Response.json({local:true,migrations:applied.length-2,model:model||null})
  if(/^\/(auth|storage|rest|functions)\/v1\//.test(p)){
   if(p.startsWith('/functions/')&&!b.functions.list().includes(p.split('/')[3]))
    return Response.json({error:'Integração externa indisponível na homologação local.'},{status:503})
   if(p.startsWith('/functions/')){
    const fn=p.split('/')[3]
    const token=req.headers.get('authorization')?.replace(/^Bearer /,'')
    if(!token)return new Response(null,{status:401})
    const user=await b.fetch(new Request(site+'/auth/v1/user',{headers:req.headers}))
    if(!user.ok)return new Response(null,{status:401})
    const uid=(await user.json()).id
    if(fn==='transcribe-audio'&&model===alias)return Response.json({error:'O modelo de visão não suporta áudio.'},{status:422})
    if(ai.includes(fn)&&!model)return Response.json({error:'Nenhum modelo local configurado. Use SMARTTEST_MODELO_LOCAL.'},{status:503})
    if(fn==='adaptive-analysis'){
     const {companyId}=await req.clone().json()
     if(!(await b.db.query('select 1 from profiles where id=$1 and company_id=$2',[uid,companyId])).rows.length)return new Response(null,{status:403})
    }
    if((fn.startsWith('check-')||fn==='create-mercadopago-preference')&&!(await b.db.query("select 1 from user_roles where user_id=$1 and role='super_admin'",[uid])).rows.length)return new Response(null,{status:403})
   }
   return b.fetch(req)
  }
  if(req.method!=='GET'||/^\/(admin|pg|sql|studio)\/v1/.test(p))return new Response(null,{status:404})
  const file=resolve(root,'.'+p)
  if(file.startsWith(root+sep)&&p!=='/index.html'&&existsSync(file)&&statSync(file).isFile())
   return new Response(readFileSync(file),{headers:{...headers,'Content-Type':mime[extname(file)]||'application/octet-stream'}})
  return new Response(home,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
 }
 const http=await serve({fetch:handle,realtime:b.realtime},{host:'127.0.0.1',port:8080})
 const sockets=new Set()
 http.server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket))})
 const close=async()=>{for(const socket of sockets)socket.destroy();stopAI();await http.close();await b.close()}
 http.server.prependListener('upgrade',(req,socket)=>{if(req.headers.origin&&req.headers.origin!==site)socket.destroy()})
 console.log('SmartTest LOCAL',site,'Perfis:',people.map(email).join(', '))
 if(test){
  try{await (await import(process.argv.includes('--test-ai')?'./test-ai.mjs':'./test.mjs')).run(password,b)}finally{await close()}
  process.exit(0)
 }else{
  console.log('Senha local disponível em homologacao/runtime/senha.txt. Ctrl+C para encerrar.')
  if(process.argv.includes('--open')){
   console.log('Senha dos perfis fictícios:',password)
   execFile('explorer.exe',[site+'/login'],{windowsHide:true})
  }
  if(process.argv.includes('--check')){
   const health=await fetch(site+'/local/status')
   console.log('HTTP',health.status,await health.text())
   await close()
   process.exit(health.ok?0:1)
  }
  process.once('SIGINT',async()=>{await close();process.exit()})
 }
}catch(e){console.error(e.message,e.stack?.slice(0,540));await b.close().catch(()=>{});process.exit(1)}
