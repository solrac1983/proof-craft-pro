import {JSDOM,VirtualConsole} from 'jsdom'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {site,email} from './seed.mjs'
import assert from 'node:assert/strict'
export async function uiTest(password,b){
 const bundle=await build({entryPoints:['../src/main.tsx'],bundle:true,format:'iife',write:false,alias:{'@':resolve('../src')},jsx:'automatic',loader:{'.css':'empty','.png':'dataurl','.svg':'dataurl','.woff2':'dataurl'},define:{'process.env.NODE_ENV':'"production"','import.meta.env':JSON.stringify({MODE:'production',VITE_SUPABASE_URL:site,VITE_SUPABASE_PUBLISHABLE_KEY:b.anonKey})}})
 const vc=new VirtualConsole()
 vc.on('jsdomError',e=>console.log('DOM',e.message.slice(0,155)))
 const dom=new JSDOM('<div id="root"></div>',{url:site+'/login',pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:vc})
 const w=dom.window
 Object.assign(w,{TextDecoder,TextEncoder,AbortSignal,AbortController,Headers,Response,Request,structuredClone,MessageChannel,ReadableStream,TransformStream,WritableStream,WebSocket,fetch:(url,init)=>{
 const dest=new URL(url,site)
 if(dest.origin!==site)throw Error('Destino externo')
 return fetch(dest,init)
 }})
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}})
 w.ResizeObserver=w.IntersectionObserver=class {observe(){} disconnect(){} unobserve(){}}
 w.Element.prototype.scrollIntoView=()=>{}
 w.Element.prototype.hasPointerCapture=()=>false
 w.eval(bundle.outputFiles.find(f=>f.path.endsWith('.js')||f.path==='<stdout>').text)
 const wait=async cb=>{for(let i=0;i<80;i++){if(cb())return;await new Promise(r=>setTimeout(r,100))}throw Error('Tela inesperada: '+w.location.pathname+' '+w.document.body.textContent.slice(0,150))}
 const find=s=>w.document.querySelector(s)
 try{
 await wait(()=>find('input[type=password]'))
 for(const [field,value] of [['email',email('admin')],['password',password]]){
 const input=find('input[type='+field+']')
 Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(input,value)
 input.dispatchEvent(new w.Event('input',{bubbles:true}))
 }
 find('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}))
 await wait(()=>w.location.pathname==='/'&&find('main'))
 console.log('React login e painel OK')
 w.history.pushState({},'', '/simulados')
 w.dispatchEvent(new w.PopStateEvent('popstate'))
 const tab=()=>[...w.document.querySelectorAll('[role=tab]')].find(x=>x.textContent.includes('Correções'))
 await wait(()=>tab()&&w.document.body.textContent.includes('Simulado de homologação'))
 tab().dispatchEvent(new w.MouseEvent('mousedown',{button:0,bubbles:true}))
 await wait(()=>w.document.body.textContent.includes('Selecione o simulado'))
 console.log('React Simulados e Correções OK')
 for(const path of ['/demandas','/banco-questoes','/aprovacoes','/cadastros','/notas','/frequencia','/relatorios','/desempenho','/modelos','/chat','/perfil','/ajuda','/ai-questoes','/simulados/novo-avulso']){
  w.history.pushState({},'',path)
  w.dispatchEvent(new w.PopStateEvent('popstate'))
  await new Promise(r=>setTimeout(r,350))
  await wait(()=>w.location.pathname===path&&find('main')?.textContent.trim().length>8)
  console.log(path,find('main').textContent.trim().slice(0,48))
 }
 }finally{w.close()}
}
