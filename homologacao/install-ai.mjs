// Installer for the local Windows x64 test environment. No cloud credentials.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Este instalador requer Windows x64.')
mkdirSync('runtime/ai',{recursive:true})
const archive='runtime/ai/llama.zip'
const zip='https://github.com/ggml-org/llama.cpp/releases/download/b13373/llama-b13373-bin-win-cpu-x64.zip'
if(!existsSync(archive)){
 const r=await fetch(zip)
 if(!r.ok)throw Error('Falha ao baixar o llama.cpp: '+r.status)
 writeFileSync(archive,new Uint8Array(await r.arrayBuffer()),{flag:'wx'})
}
if(createHash('sha256').update(readFileSync(archive)).digest('hex')!=='0d3eefe9dde53825fd060ed2040deca259a031068a1a3ea0c0c2b74a216f875a')throw Error('Pacote llama.cpp inválido.')
if(!existsSync('runtime/ai/bin/llama-server.exe')){
 execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; Expand-Archive -LiteralPath runtime/ai/llama.zip -DestinationPath runtime/ai/bin"],{windowsHide:true})
}
await import('./download-model.mjs')
