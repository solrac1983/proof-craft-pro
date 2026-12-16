import {resolve} from 'node:path'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {build} from 'vite'
const root=resolve('..'),outDir=resolve('runtime/site')
process.chdir(root)
await build({configFile:false,root,envFile:false,logLevel:'warn',resolve:{alias:{'@':resolve(root,'src')}},
 define:{'import.meta.env.VITE_SUPABASE_URL':'window.location.origin','import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':'window.LOCAL_PUBLIC_KEY','import.meta.env.VITE_SUPABASE_PROJECT_ID':'"homologacao"'},
 esbuild:{jsx:'automatic'},build:{outDir,emptyOutDir:true,chunkSizeWarningLimit:2500}})
for(const name of readdirSync(outDir+'/assets')){
 const file=outDir+'/assets/'+name
 if(name.endsWith('.css'))writeFileSync(file,readFileSync(file,'utf8').replace(/@import\s*["']https?:[^"']+["'];/g,''))
 if(name.endsWith('.js')&&readFileSync(file,'utf8').includes('ddgitchfrijbyhqclxqk'))throw Error('Referência remota encontrada')
}
console.log('Compilação local concluída')
