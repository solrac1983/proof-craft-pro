import {readFileSync,writeFileSync} from 'node:fs'
import {createClient} from '@supabase/supabase-js'
import assert from 'node:assert/strict'
import {email,exam,school,site} from './seed.mjs'
import {numberAIQuestions} from '../src/lib/examQuestionUtils.ts'
import {buildRules,readAnswers,grade,resultRow} from '../src/components/simulados/grading.ts'
import {alias} from './llama.mjs'

async function check(task){
 const {data,error}=await task
 if(error)throw Error(error.message+' '+(await error.context?.text?.()||'').slice(0,240))
 return data
}
export async function run(password,b){
 const c=createClient(site,b.anonKey,{auth:{persistSession:false,autoRefreshToken:false}})
 const {user}=await check(c.auth.signInWithPassword({email:email('admin'),password}))
 const report={model:alias,tests:[]}
 const test=async (name,fn)=>{
  const t=Date.now()
  try{
   const result=await fn()
   console.log(name,JSON.stringify(result))
   report.tests.push({name,...result,seconds:(Date.now()-t)/1000})
  }catch(e){
   console.error(name,e.message)
   report.tests.push({name,error:e.message})
  }
  writeFileSync('runtime/ai/report.json',JSON.stringify(report,null,2))
 }
 if(!process.argv.includes('--only-images'))await test('Prova e simulado',async()=>{
  const body={subject:'Ciências',grade:'6º ano',quantity:2,difficulty:'facil',questionType:'objetiva',
    textContent:'A passagem da água do estado líquido para o gasoso recebe o nome de vaporização. A passagem do estado gasoso para o líquido é a condensação. A solidificação é a mudança de líquido para sólido. O gelo passa do estado sólido para o líquido por fusão.',
    customInstructions:'Uma questão sobre o gelo que derrete e outra sobre as gotas que aparecem do lado de fora de um copo frio. Não revele a resposta no enunciado.'}
  const {questions}=await check(c.functions.invoke('generate-questions',{body}))
  assert.equal(questions.length,2)
  assert.notEqual(questions[0].content,questions[1].content)
  for(const q of questions){
   assert.equal(q.options.length,5)
   assert.match(q.answer,/^[ABCDE]$/)
  }
  const content=numberAIQuestions(questions,1)
  const stand=await check(c.from('standalone_exams').insert({company_id:school,user_id:user.id,title:'Teste com IA local',content}).select('content').single())
  assert.ok(stand.content.includes('Questão 2'))
  const sim=await check(c.from('simulados').insert({company_id:school,coordinator_id:user.id,class_groups:['9A'],title:'Teste com IA local'}).select('id').single())
  const key=questions.map((q,i)=>(i+1)+'-'+q.answer).join(', ')
  const subjects=await check(c.from('simulado_subjects').insert({simulado_id:sim.id,subject_name:'Ciências',question_count:2,answer_key:key,content}).select('*'))
  assert.equal(buildRules(subjects).error,'')
  return {questions,key,ok:true}
 })
 const student=await check(c.from('students').select('id').eq('roll_number','01').single())
 const subjects=await check(c.from('simulado_subjects').select('*').eq('simulado_id',exam).order('sort_order'))
 const rules=buildRules(subjects,{[subjects[0].id]:3})
 for(const [name,expected] of Object.entries({'duas-colunas':['A','D'],vertical:['C','A','E','B','D'],revisao:['D','X','BLANK','E','A']})){
  if(process.argv.includes('--only-text'))break
  await test(name,async()=>{
   const image_base64=readFileSync('fixtures/'+name+'.jpg').toString('base64')
   const body={image_base64,total_questions:expected.length,alternatives_count:5}
   const raw=await check(c.functions.invoke('read-answer-sheet',{body}))
   const answers=readAnswers(raw.answers,expected.length)
   const actual=expected.map((_,i)=>raw.answers[i+1])
   const correct=actual.filter((x,i)=>x===expected[i]).length
   const result={expected,actual,correct,ok:correct===expected.length}
   if(name==='duas-colunas'){
    result.percent=grade(answers,rules).score
    if(result.ok){
     await check(c.from('simulado_results').upsert(resultRow(exam,student.id,answers,rules),{onConflict:'simulado_id,student_id'}))
     result.grade=Number((await check(c.from('grades').select('score').eq('student_id',student.id).single())).score)
     assert.equal(result.grade,7.5)
    }
   }
   return result
  })
 }
 await c.auth.signOut()
 if(report.tests.some(t=>!t.ok))throw Error('Confira as divergências em runtime/ai/report.json')
}
