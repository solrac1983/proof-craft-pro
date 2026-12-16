import {randomUUID} from 'node:crypto'
import {alias,bundled} from './llama.mjs'
import {localInference} from './local-inference.mjs'
import {site} from './seed.mjs'

export const ai=['generate-questions','help-assistant','read-answer-sheet','spell-check','student-diagnostic','transcribe-audio']
export const model=process.env.SMARTTEST_MODELO_LOCAL?.trim() || (bundled?alias:'')
export async function localFetch(name,input,init={}){
 const u=new URL(input)
 if(u.origin===site && u.pathname.startsWith('/storage/v1/object/') && !init.method)
  return fetch(u,{redirect:'error'})
 if(!model||u.href!=='https://ai.gateway.lovable.dev/v1/chat/completions')throw Error('Destino desativado no modo local')
 const body=JSON.parse(init.body)
 if(model===alias)return localInference(name,body,init.signal)
 body.model=model
 return fetch('http://127.0.0.1:11434/v1/chat/completions',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:init.signal||AbortSignal.timeout(120000)})
}

// Local, single-use test links. No bank details or external checkout.
export function checkout(b){
 const tickets=new Map()
 b.functions.register('create-mercadopago-preference',async req=>{
  const {invoice_id}=await req.json()
  const inv=(await b.db.query("select id,amount from public.invoices where id=$1 and status<>'paid'",[invoice_id])).rows[0]
  if(!inv)return Response.json({error:'Fatura indisponível'},{status:404})
  const id=randomUUID()
  tickets.set(id,{...inv,until:Date.now()+900000})
  return Response.json({id,init_point:site+'/teste-pagamento/'+id})
 })
 return async req=>{
  const id=new URL(req.url).pathname.split('/').pop(),inv=tickets.get(id)
  if(!inv||inv.until<Date.now())return new Response('Link local expirado',{status:410})
  if(req.method==='POST'&&req.headers.get('origin')===site){
   tickets.delete(id)
   const saved=await b.db.query("update public.invoices set status='paid',paid_date=current_date,notes='Simulação local sem cobrança' where id=$1 and amount=$2 and status<>'paid' returning id",[inv.id,inv.amount])
   return new Response(saved.rows.length?'Pagamento simulado. Nenhuma cobrança foi feita.':'Fatura alterada. Gere outro link.',{headers:{'Content-Type':'text/plain; charset=utf-8'}})
  }
  return new Response('<!doctype html><meta charset=utf-8><title>Teste local</title><main style="max-width:600px;margin:10vh auto;font:18px system-ui"><h1>Pagamento simulado</h1><p>Apenas homologação. Nenhum valor será cobrado.</p><form method="post"><button>Simular pagamento de '+Number(inv.amount).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+'</button></form></main>',{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"frame-ancestors 'none'; form-action 'self'",'Referrer-Policy':'no-referrer'}})
 }
}
