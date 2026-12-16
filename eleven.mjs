import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const mode=process.argv[2]||'preview'
if(!['preview','check','all'].includes(mode))throw Error('Use preview, check or all')
const voice=process.env.ELEVENLABS_VOICE_ID||'jKOjvkEmjHoTFoBcWuaV'
if(!/^[a-zA-Z0-9_-]+$/.test(voice))throw Error('Invalid voice ID')
const pairs=[...readFileSync('speech.js','utf8').matchAll(/\['([^']+)','([^']+)'\]/g)]
const banks={ru:{},en:{}}
const jobs=[]
for(const [i,lang] of ['ru','en'].entries()){
 for(const line of new Set(pairs.map(pair=>pair[i+1]))){
  const text=lang==='ru'?line.replaceAll('NEKO','Нэко').replaceAll('Acid FM','Эсид эф эм').replaceAll('Acid OS','Эсид оу эс').replaceAll('acid','Эсид').replace('help','хелп').replace('МяуScript','МяуСкрипт'):line.replaceAll('NEKO','Neko')
  const body=JSON.stringify({text,model_id:'eleven_multilingual_v2',voice_settings:{stability:0.4,similarity_boost:0.75,style:0.25}})
  const hash=createHash('sha256').update(voice+body).digest('hex')
  jobs.push({line,lang,body,path:'.voice-cache/'+hash+'.mp3'})
 }
}
if(!jobs.length)throw Error('No speech lines')
console.log(jobs.length,'clips,',jobs.filter(j=>!existsSync(j.path)).length,'uncached')
if(mode==='check')process.exit(0)
const key=process.env.ELEVENLABS_API_KEY
mkdirSync('.voice-cache',{recursive:true})
for(const {line,lang,body,path} of jobs){
 if(!existsSync(path)){
  if(!key)throw Error('Set ELEVENLABS_API_KEY locally')
  const response=await fetch('https://api.elevenlabs.io/v1/text-to-speech/'+voice+'?output_format=mp3_44100_128',{
   method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(60000)
  })
  if(!response.ok||!response.headers.get('content-type')?.startsWith('audio/'))throw Error('ElevenLabs HTTP '+response.status)
  const data=Buffer.from(await response.arrayBuffer())
  if(data.length<512)throw Error('Incomplete audio')
  writeFileSync(path+'.tmp',data)
  renameSync(path+'.tmp',path)
 }
 const clip=readFileSync(path)
 if(mode==='preview'){
  writeFileSync('neko-preview.mp3',clip)
  console.log('neko-preview.mp3')
  process.exit(0)
 }
 banks[lang][line]=clip.toString('base64')
}
for(const [lang,bank] of Object.entries(banks)){
 const file='voice-'+lang+'.js'
 writeFileSync(file+'.tmp','window.nekoFormat="mp3";window.nekoClips='+JSON.stringify(bank))
 renameSync(file+'.tmp',file)
}
