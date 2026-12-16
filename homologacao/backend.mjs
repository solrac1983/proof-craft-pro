import {createBackend} from 'tinbase'
import {FsStorageDriver} from 'tinbase/node'
import {readFileSync,readdirSync,mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {resolve} from 'node:path'
const folder='../supabase/migrations/'
const migrations=readdirSync(folder).filter(f=>f.endsWith('.sql')).sort().map(f=>({name:f.slice(0,-4),sql:readFileSync(folder+f,'utf8')}))
migrations.unshift({name:'00000000000000_local',sql:'CREATE PUBLICATION supabase_realtime;'})
migrations.push({name:'20261216160000_local_teacher',sql:readFileSync('local.sql','utf8').replace(/^\uFEFF/,'')})
export async function init(test=false){
 mkdirSync('runtime',{recursive:true})
 if(!existsSync('runtime/secret'))writeFileSync('runtime/secret',randomBytes(48).toString('hex'),{flag:'wx'})
 return createBackend({migrations,jwtSecret:readFileSync('runtime/secret','utf8'),siteUrl:'http://127.0.0.1:8080',...test?{}:{dataDir:resolve('runtime/db'),storageDriver:new FsStorageDriver(resolve('runtime/files'))}})
}
