import {createClient} from '@supabase/supabase-js'
import {randomBytes} from 'node:crypto'
import {existsSync,writeFileSync,readFileSync} from 'node:fs'
export const site='http://127.0.0.1:8080'
export const options=b=>({auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(url,init)=>b.fetch(new Request(url,init))}})
export const school='11111111-1111-4111-8111-111111111111'
export const exam='22222222-2222-4222-8222-222222222222'
export const people=['admin','professor','super_admin','coordinator']
export const email=role=>role.replace('_','')+'@escola.test'
export async function seed(b,persistent=false){
 const path='runtime/senha.txt'
 if(!existsSync(path))writeFileSync(path,randomBytes(10).toString('hex')+'Aa!',{flag:'wx'})
 const password=readFileSync(path,'utf8')
 const client=createClient(site,b.serviceRoleKey,options(b))
 const q=async(sql,args=[])=> (await b.db.query(sql,args)).rows
 if(persistent && existsSync('runtime/.seeded') && (await q('select id from public.companies where id=$1',[school])).length || (await q('select id from public.simulados where id=$1',[exam])).length){
  await q("update public.simulados set status='complete' where id=$1 and status='approved'",[exam])
  if(persistent)writeFileSync("runtime/.seeded","ok")
  return password
 }
 await q("insert into public.companies(id,name,slug,plan) values($1,'Escola de Testes','escola-local','premium') on conflict(id) do nothing",[school])
 const ids={}
 for(const role of people){
  let id=(await q('select id from auth.users where email=$1',[email(role)]))[0]?.id
  if(!id){
   const {data,error}=await client.auth.admin.createUser({email:email(role),password,email_confirm:true,user_metadata:{full_name:'Teste '+role}})
   if(error)throw error
   id=data.user.id
  }
  ids[role]=id
  await q("update public.profiles set company_id=$1 where id=$2",[school,id])
  await q("update public.user_roles set role=$1 where user_id=$2",[role,id])
 }
 await b.db.exec(`begin;
 insert into public.teachers(name,email,company_id) values ('Teste professor','professor@escola.test','${school}');
 insert into public.class_groups(name,company_id) values ('9A','${school}'),('9B','${school}');
 insert into public.subjects(name,code,company_id) values ('Matemática','MAT','${school}'),('Português','POR','${school}');
 insert into public.students(name,roll_number,class_group,company_id) values ('Ana Lima','01','9A','${school}'),('Bruno Reis','02','9A','${school}'),('Clara Luz','02','9B','${school}');
 insert into public.simulados(id,company_id,coordinator_id,title,class_groups,status,application_date) values ('${exam}','${school}','${ids.admin}','Simulado de homologação',array['9A','9B'],'complete',current_date);
 insert into public.simulado_subjects(simulado_id,subject_name,question_count,answer_key,status,sort_order,content,teacher_id)
 select '${exam}',sub,1,ans,'approved',ord,body,t.id from public.teachers t cross join (values ('Matemática','1-A',1,'<p>1. Quanto é 2 + 2?</p><p>A) 4 B) 6 C) 8 D) 9 E) 10</p>'),('Português','1-B',2,'<p>1. Qual é um verbo?</p><p>A) Azul B) Ler C) Rua D) Mesa E) Livro</p>')) v(sub,ans,ord,body) where t.email='professor@escola.test';
 commit;`)
 if(persistent)writeFileSync("runtime/.seeded","ok")
 return password
}
