// Read-only operational checklist. A complete declaration is not proof of native playback or mastery.
import { readFileSync, lstatSync, realpathSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const defaultRoot=fileURLToPath(new URL('../artist/learning', import.meta.url))
export const preflightRoles=['drums','bass','acoustic-guitar','keys','ruby','storm','electronics','lead','producer']
const methods=['native-pattern-export','native-engine-trigger','pitched-midi','sample-mapping','mix-only','existing-source']
const str=x=>typeof x==='string'&&x.trim().length>0&&x.length<=3000
function safeRunbooks(root){
 const f=join(root,'instrument-manual-workflows.json')
 if(!existsSync(f)) return {status:'missing',roles:{}}
 try{
  if(lstatSync(f).isSymbolicLink()||!lstatSync(f).isFile()||lstatSync(f).size>1024*1024||realpathSync(f)!==join(realpathSync(root),'instrument-manual-workflows.json')) throw Error('unsafe')
  const d=JSON.parse(readFileSync(f,'utf8'))
  if(d.schema!==1||!Array.isArray(d.roles)) throw Error('invalid')
  const roles={}
  for(const x of d.roles){
   if(!preflightRoles.includes(x.role)||roles[x.role]||!str(x.instrument)||typeof x.nativeFirst!=='boolean'||!Array.isArray(x.guides)||!x.guides.length||!x.guides.every(g=>str(g.id)&&str(g.locator)&&str(g.scope))||new Set(x.guides.map(g=>g.id)).size!==x.guides.length||!Array.isArray(x.steps)||!x.steps.length||!x.steps.every(str)||!str(x.knownEvidence)||!str(x.hold))throw Error('invalid role')
   roles[x.role]=x
  }
  return {status:'ready',roles}
 }catch{return {status:'unavailable',roles:{}}}
}
export function manualWorkflow(root=defaultRoot,role){
 if(!preflightRoles.includes(role))throw Error('Unknown manual role')
 const c=safeRunbooks(root), r=c.roles[role]
 if(!r)return {role,status:c.status==='ready'?'missing-role':c.status,classification:'MANUAL_PREFLIGHT_REQUIRED',steps:['Locate the exact instrument manual and current patch before generating any new performance.']}
 return {role,status:'ready',classification:'DOCUMENTED_WORKFLOW_NOT_NATIVE_VERIFIED',...r}
}
export function publicManualWorkflow(root=defaultRoot,role){
 const r=manualWorkflow(root,role)
 return {role,status:r.status,classification:r.classification,instrument:r.instrument??null,nativeFirst:r.nativeFirst??null,steps:r.steps,hold:r.hold??'Exact instrument workflow unavailable; do not assume behavior.'}
}
export function reviewManualPreflight(root=defaultRoot,input={}){
 const w=manualWorkflow(root,input.role), missing=[]
 if(w.status!=='ready')return {status:'HOLD_MANUAL_WORKFLOW',role:input.role,missing:['Source-backed runbook for exact role'],workflow:w}
 for(const k of ['context','loadedInstrument','loadedPatch','installedVersion','mode','controlEvidence','protectedBaseline','plannedMusicalRole'])if(!str(input[k]))missing.push(k)
 if(!methods.includes(input.sourceMethod))missing.push('sourceMethod')
 const reviewed=Array.isArray(input.reviewedGuideIds)?input.reviewedGuideIds:[]
 if(!reviewed.some(x=>w.guides.some(g=>g.id===x)))missing.push('reviewedGuideIds')
 if(['native-pattern-export','native-engine-trigger','sample-mapping','existing-source'].includes(input.sourceMethod)&&!str(input.authorizedSourceReference))missing.push('authorizedSourceReference')
 if(w.nativeFirst&&input.sourceMethod==='pitched-midi'&&!str(input.nativePatternDecision))missing.push('nativePatternDecision')
 if(input.mode==='pattern-only'&&input.sourceMethod==='pitched-midi')missing.push('compatible instrument/mode for pitched notes')
 if(input.ownerRequestVerified!==true&&input.sourceMethod!=='mix-only'&&input.sourceMethod!=='existing-source')missing.push('ownerRequestVerified')
 return {role:input.role,status:missing.length?'HOLD_INCOMPLETE_DECLARATION':'READY_FOR_CONTROLLED_TEST_NOT_VERIFIED',missing,workflow:w,guard:'Declaration is a preflight, not verified patch behavior, audible quality, musical approval or mastery.'}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [cmd,arg]=process.argv.slice(2)
 try{
  const v=cmd==='review'?reviewManualPreflight(defaultRoot,JSON.parse(readFileSync(arg==='-'?0:arg,'utf8'))):cmd==='role'?manualWorkflow(defaultRoot,arg):preflightRoles.map(role=>manualWorkflow(defaultRoot,role))
  console.log(JSON.stringify(v,null,2))
  if(cmd==='review'&&v.status.startsWith('HOLD'))process.exitCode=2
 }catch(e){console.error(e.message);process.exitCode=1}
}
