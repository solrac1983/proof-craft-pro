import {complete} from './llama.mjs'

const letters=['A','B','C','D','E']
const text={type:'string'}
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const choice=(...values)=>({type:'string',enum:values})
const list=(items,n)=>({type:'array',items,minItems:n,maxItems:n})
const schema=(name,s)=>({type:'json_schema',json_schema:{name,strict:true,schema:s}})
const response=data=>Response.json({choices:[{message:{role:'assistant',content:JSON.stringify(data)}}]})
const failure=message=>Response.json({error:message},{status:422})

async function infer(body,signal){
 const r=await complete(body,signal)
 if(!r.ok)throw Error('IA local HTTP '+r.status+': '+(await r.text()).slice(0,220))
 const data=await r.json()
 const result=data.choices?.[0]
 if(process.argv.includes('--test-ai')&&result?.finish_reason==='length')console.warn('Corte no teste:',result.message.content.slice(0,320),result.message.content.slice(-160))
 if(!result||result.finish_reason==='length')throw Error('Resposta incompleta. Tente uma quantidade menor.')
 return JSON.parse(result.message.content)
}

function questionSchema(kind,difficulty,n){
 const fields={type:kind?choice(kind):choice('objetiva','dissertativa','verdadeiro_falso'),content:text}
 if(!kind||kind==='objetiva')fields.options=list(text,5)
 fields.answer=kind==='objetiva'?choice(...letters):kind==='verdadeiro_falso'?choice('V','F'):text
 fields.topic=text
 fields.difficulty=difficulty?choice(difficulty):choice('facil','media','dificil')
 fields.explanation=text
 return schema('prova',object({questions:list(object(fields),n)}))
}
async function questions(body,signal){
 const prompt=body.messages[0].content
 const count=Number(prompt.match(/Gere exatamente (\d+) questões\.$/)?.[1])
 if(!count||count>50)return failure('Quantidade inválida')
 const type=prompt.match(/APENAS questões do tipo "([a-z_]+)"/)?.[1]
 const difficulty=prompt.match(/devem ter dificuldade "([a-z]+)"/)?.[1]
 const output=[]
 while(output.length<count){
  const n=Math.min(3,count-output.length)
  const note=output.length?' Evite repetir enunciados: '+output.slice(-6).map(q=>q.content.slice(0,100)).join(' / '):''
  const details=prompt.slice(prompt.indexOf('Gere APENAS')>=0?prompt.indexOf('Gere APENAS'):prompt.indexOf('Varie os tipos')).replace(/Gere exatamente \d+ questões\.$/,'')
  const source=body.messages[1].content.map(p=>p.type==='text'?{type:'text',text:p.text.replace(/^Gere questões de prova[^\n]+\n+/, 'Material de referência: ')}:p)
  const instructions='Escreva '+n+' questões escolares em português do Brasil. Responda em JSON com a lista questions. Para cada item use type, content (pergunta curta), options (cinco respostas diferentes em ordem A a E, sem letras), answer (letra correta), topic (assunto), difficulty e explanation (uma frase curta). Baseie cada explicação somente nos fatos do material. Confira a precisão científica do enunciado e da resposta. Não mostre a solução no enunciado. Não use HTML. Para uma pergunta dissertativa, omita options e escreva uma resposta curta. '+(difficulty?'Dificuldade '+difficulty+'. ':'')+details+note
  const messages=[{role:'system',content:instructions},{role:'user',content:source}]
  const result=await infer({messages,response_format:questionSchema(type,difficulty,n),temperature:0.2,seed:42,repeat_penalty:1.08,max_tokens:n*370+60},signal)
  if(result.questions?.length!==n)throw Error('Número inesperado de questões')
  for(const q of result.questions){
   if(!q.content?.trim()||!q.answer?.trim())throw Error('Questão incompleta')
   if(q.type==='objetiva'){
    q.options=q.options.map(x=>x.replace(/^\s*[A-E][.)-]\s*/i,'').trim())
    q.answer=q.answer.trim().toUpperCase()
    if(!letters.includes(q.answer)||q.options.some(v=>!v)||new Set(q.options.map(v=>v.toLowerCase())).size!==5)throw Error('Alternativas inválidas. Gere novamente.')
   }else delete q.options
   output.push(q)
  }
 }
 return response({questions:output})
}

async function sheet(body,signal){
 const content=body.messages[1].content
 const n=Number(content.find(p=>p.type==='text')?.text.match(/Read all (\d+)/)?.[1])
 if(!Number.isInteger(n)||n<1||n>150)return failure('Número de questões inválido')
 const fields=Object.fromEntries(Array.from({length:n},(_,i)=>[String(i+1),choice('1','2','3','4','5','0','?')]))
 const messages=[{role:'user',content:[content.find(p=>p.type==='image_url'),{type:'text',text:'For each question 01 through '+n+', which circle is solid black? Count its position left to right in the row of five circles. First=1, second=2, middle=3, fourth=4, last=5. Ignore registration digits, borders, headers and corner squares. Output 0 if all outlines are empty, ? if multiple or uncertain. Output JSON keyed by question number.'}]}]
 const positions=await infer({messages,response_format:schema('positions',object(fields)),temperature:0,max_tokens:24*n+64},signal)
 const answers=Object.fromEntries(Object.entries(positions).map(([q,value])=>[q,value==='0'?'BLANK':letters[Number(value)-1]||'X']))
 // An image alone is not enough to identify a student reliably.
 return response({roll_number:'',answers})
}

export async function localInference(name,body,signal){
 for(const msg of body.messages||[]){
  for(const part of Array.isArray(msg.content)?msg.content:[]){
   if(part.type==='image_url'&&!/^data:image\/(png|jpe?g|webp);base64,/i.test(part.image_url?.url))return failure('Use uma imagem local JPEG, PNG ou WebP.')
  }
 }
 if(name==='generate-questions')return questions(body,signal)
 if(name==='read-answer-sheet')return sheet(body,signal)
 return complete(body,signal)
}
