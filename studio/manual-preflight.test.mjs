import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, symlinkSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { manualWorkflow, publicManualWorkflow, reviewManualPreflight } from './manual-preflight.mjs'
import { fullRosterLearning } from './study-memory.mjs'
const r={role:'ruby',instrument:'Test instrument',nativeFirst:true,guides:[{id:'test-source',locator:'fixture/manual.md section 1',scope:'native export'}],steps:['Preserve source timing.'],knownEvidence:'Synthetic fixture, not native proof.',hold:'Actual playback unverified.'}
const good={role:'ruby',context:'test song',loadedInstrument:'Test instrument',loadedPatch:'Patch A',installedVersion:'1',mode:'melody',controlEvidence:'Declared readback',protectedBaseline:'backup',plannedMusicalRole:'arpeggio',sourceMethod:'native-pattern-export',authorizedSourceReference:'local source',reviewedGuideIds:['test-source'],ownerRequestVerified:true}
function fixture(t){const root=realpathSync(mkdtempSync(join(tmpdir(),'manual-preflight-')));t.after(()=>rmSync(root,{recursive:true,force:true}));return root}
const save=root=>writeFileSync(join(root,'instrument-manual-workflows.json'),JSON.stringify({schema:1,roles:[r]}))
test('source-backed role preflight is complete declaration only, not verification',t=>{
 const root=fixture(t);save(root)
 const res=reviewManualPreflight(root,good)
 assert.equal(res.status,'READY_FOR_CONTROLLED_TEST_NOT_VERIFIED');assert.deepEqual(res.missing,[])
 assert.equal(res.workflow.classification,'DOCUMENTED_WORKFLOW_NOT_NATIVE_VERIFIED')
 assert.equal(reviewManualPreflight(root,{...good,reviewedGuideIds:['unknown']}).status,'HOLD_INCOMPLETE_DECLARATION')
 assert.equal(reviewManualPreflight(root,{...good,authorizedSourceReference:''}).status,'HOLD_INCOMPLETE_DECLARATION')
 assert.equal(reviewManualPreflight(root,{...good,ownerRequestVerified:false}).status,'HOLD_INCOMPLETE_DECLARATION')
})
test('native-first role requires reason for handwritten notes and compatible mode',t=>{
 const root=fixture(t);save(root)
 const input={...good,sourceMethod:'pitched-midi'}
 assert.ok(reviewManualPreflight(root,input).missing.includes('nativePatternDecision'))
 assert.equal(reviewManualPreflight(root,{...input,nativePatternDecision:'No native phrase fits intended lead'}).status,'READY_FOR_CONTROLLED_TEST_NOT_VERIFIED')
 assert.ok(reviewManualPreflight(root,{...input,mode:'pattern-only',nativePatternDecision:'reason'}).missing.includes('compatible instrument/mode for pitched notes'))
})
test('missing, malformed or symlink guide do not claim readiness or leak source paths',t=>{
 const root=fixture(t)
 assert.equal(reviewManualPreflight(root,good).status,'HOLD_MANUAL_WORKFLOW')
 writeFileSync(join(root,'instrument-manual-workflows.json'),'{bad')
 assert.equal(manualWorkflow(root,'ruby').status,'unavailable')
 rmSync(join(root,'instrument-manual-workflows.json'));writeFileSync(join(root,'other.json'),JSON.stringify({schema:1,roles:[r]}));symlinkSync(join(root,'other.json'),join(root,'instrument-manual-workflows.json'))
 assert.equal(manualWorkflow(root,'ruby').status,'unavailable')
 rmSync(join(root,'instrument-manual-workflows.json'));save(root)
 assert.ok(!JSON.stringify(publicManualWorkflow(root,'ruby')).includes('fixture/manual.md'))
 assert.equal(manualWorkflow(root,'storm').status,'missing-role')
})
test('full roster exposes manual steps per player without guide paths or mastery claims',t=>{
 const root=fixture(t);save(root)
 const roster=fullRosterLearning(root,{song:'song',score:{brief:'guitar texture'}}).roster
 assert.equal(roster.length,9)
 assert.equal(roster.find(x=>x.role==='ruby').manualWorkflow.status,'ready')
 assert.equal(roster.find(x=>x.role==='storm').manualWorkflow.status,'missing-role')
 assert.ok(!JSON.stringify(roster).includes('fixture/manual.md'))
})
