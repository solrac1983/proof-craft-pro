import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
import {email,exam,school,people,site} from './seed.mjs'
import {buildRules,resultRow} from '../src/components/simulados/grading.ts'
async function check(promise,label){
 const {data,error}=await promise
 if(error)throw Error(label+' '+error.message)
 return data
}
export async function run(password,b){
 const html=await (await fetch(site+'/login')).text()
 assert.ok(html.includes('LOCAL_PUBLIC_KEY')&&!html.includes(b.serviceRoleKey))
 const src=html.match(/src="(\/assets\/[^"]+\.js)"/)[1]
 assert.match((await fetch(site+src)).headers.get('content-type'),/javascript/)
 const users={}
 for(const role of people){
  const c=users[role]=createClient(site,b.anonKey,{auth:{persistSession:false,autoRefreshToken:false}})
  const {user}=await check(c.auth.signInWithPassword({email:email(role),password}),'login '+role)
  const data=await check(c.from('user_roles').select('role').eq('user_id',user.id).maybeSingle(),'perfil')
  assert.equal(data?.role,role)
  assert.equal(await check(c.rpc('is_company_blocked',{_user_id:user.id}),'bloqueio'),false)
  console.log(role,'OK')
 }
 const c=users.admin
 const uid=(await c.auth.getUser()).data.user.id
 const tables=(await b.db.query("select tablename from pg_tables where schemaname='public'")).rows
 for(const {tablename} of tables)await check(c.from(tablename).select('*').limit(1),tablename)
 console.log(tables.length,'tabelas consultadas')
 const students=await check(c.from('students').select('*').order('name'),'alunos')
 assert.equal(students.length,3)
 const subjects=await check(c.from('simulado_subjects').select('*, teachers(id,name)').eq('simulado_id',exam).order('sort_order'),'gabarito')
 assert.equal(subjects.length,2)
 const rules=buildRules(subjects,{[subjects[0].id]:3})
 const submit=rows=>check(c.from('simulado_results').upsert(rows,{onConflict:'simulado_id,student_id'}),'correção')
 const row=resultRow(exam,students[0].id,{1:'A',2:'D'},rules)
 await submit(row)
 const grade=async()=>Number((await check(c.from('grades').select('score').eq('student_id',row.student_id).single(),'boletim')).score)
 assert.equal(await grade(),7.5)
 await submit([resultRow(exam,students[0].id,{1:'A',2:'B'},rules),resultRow(exam,students[1].id,{1:'B',2:'B'},rules)])
 assert.equal(await grade(),10)
 assert.equal((await check(c.from('simulado_result_history').select('id'),'histórico')).length,3)
 console.log('Individual, lote e histórico OK')
 await check(c.from('attendance').insert({student_id:row.student_id,company_id:school,class_group:'9A',date:'2026-06-01',recorded_by:uid}),'frequência')
 await check(c.from('questions').insert({author_id:uid,company_id:school,content:'Teste local'}),'questões')
 const bucket=c.storage.from('template-documents')
 await check(bucket.upload('teste.txt',new Blob(['local'],{type:'text/plain'})),'upload')
 assert.equal(await (await check(bucket.download('teste.txt'),'download')).text(),'local')
 await check(bucket.remove(['teste.txt']),'exclusão')
 console.log('Frequência, questões e arquivos OK')
 const tid=(await check(c.from('teachers').select('id').single(),'docente')).id
 const sid=(await check(c.from('subjects').select('id').limit(1).single(),'disciplina')).id
 const demand=await check(c.from('demands').insert({company_id:school,coordinator_id:uid,teacher_id:tid,subject_id:sid,deadline:'2027-01-02',class_groups:['9A'],name:'Avaliação'}).select('id').single(),'demanda')
 const teacher=users.professor
 const t=(await teacher.auth.getUser()).data.user.id
 const denied=await teacher.from('demands').update({status:'approved'}).eq('id',demand.id).select()
 assert.ok(denied.error||!denied.data.length)
 await check(teacher.from('demands').update({content:'<p>Teste de prova</p>',status:'submitted'}).eq('id',demand.id).select('id').single(),'entrega')
 await check(c.from('demands').update({status:'approved'}).eq('id',demand.id).select('id').single(),'aprovação')
 await check(teacher.from('standalone_exams').insert({user_id:t,company_id:school,title:'Avulsa',content:'<p>2 + 2</p>'}),'avulsa')
 console.log('Demanda, entrega, aprovação e avulsa OK')
 const conv=await check(c.from('chat_conversations').insert({participant_1:uid,participant_2:t}).select('id').single(),'conversa')
 const channel=teacher.channel('teste-local')
 let received
 const incoming=new Promise(resolve=>{received=resolve})
 channel.on('postgres_changes',{event:'INSERT',schema:'public',table:'chat_messages'},evt=>received(evt.new.text))
 const timeout=()=>new Promise((_,fail)=>setTimeout(()=>fail(Error('Tempo esgotado no realtime')),5000).unref())
 await Promise.race([new Promise(r=>channel.subscribe(status=>{if(status==='SUBSCRIBED')r()})),timeout()])
 await check(c.from('chat_messages').insert({conversation_id:conv.id,sender:uid,text:'teste'}),'mensagem')
 assert.equal(await Promise.race([incoming,timeout()]),'teste')
 await teacher.removeChannel(channel)
 console.log('Realtime OK')
 assert.equal((await check(teacher.from('chat_messages').select('text').single(),'leitura')).text,'teste')
 await check(users.super_admin.from('invoices').insert({company_id:school,amount:25,due_date:'2027-01-01'}),'fatura')
 const inv=await check(users.super_admin.from('invoices').select('id').single(),'fatura')
 const link=await check(users.super_admin.functions.invoke('create-mercadopago-preference',{body:{invoice_id:inv.id}}),'pagamento simulado')
 assert.equal(new URL(link.init_point).origin,site)
 assert.equal((await fetch(link.init_point,{method:'POST',headers:{origin:site}})).status,200)
 assert.equal((await check(users.super_admin.from('invoices').select('status').single(),'baixa')).status,'paid')
 assert.equal((await fetch(link.init_point)).status,410)
 const analysis=await check(c.functions.invoke('adaptive-analysis',{body:{companyId:school}}),'análise adaptativa')
 assert.equal(analysis.totalGrades,2)
 console.log('Chat, pagamento simulado e análise adaptativa OK')
 const forbidden=await teacher.from('simulado_results').update({score:1}).eq('student_id',row.student_id).select()
 assert.ok(forbidden.error||forbidden.data.length===0)
 assert.equal(await grade(),10)
 console.log('Restrição de edição pelo professor OK')
 const created=await check(users.super_admin.functions.invoke('create-user',{body:{email:'outro@escola.test',password,role:'professor',company_id:school,full_name:'Outro professor'}}),'criar usuário')
 assert.equal(created.success,true)
 console.log('Criação de usuário local OK')
 if(process.argv.includes('--ui'))await (await import('./ui-test.mjs')).uiTest(password,b)
 for(const u of Object.values(users))await u.auth.signOut()
}
