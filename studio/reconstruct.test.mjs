import test from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync, gunzipSync } from 'node:zlib'
import { mkdtempSync, realpathSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sha } from './inventory.mjs'
import { songSession } from './song.mjs'

// Synthetic XML with just the fields touched by the builder. No plug-in state.
function template() {
  const lane=(name,i)=>`<MidiTrack Id="${i}"><Name><EffectiveName Value="${name}"/><UserName/><Annotation/></Name>
    <TrackGroupId/><AutomationEnvelopes><Envelopes/></AutomationEnvelopes><DeviceChain>
    <MainSequencer><ClipTimeable><ArrangerAutomation><Events/></ArrangerAutomation></ClipTimeable>
    <Sample><ArrangerAutomation><Events/></ArrangerAutomation></Sample></MainSequencer>
    <DeviceChain><Devices/></DeviceChain><Mixer><Speaker><Manual/></Speaker></Mixer>
    <AudioOutputRouting><Target/><UpperDisplayString/></AudioOutputRouting>
    <MidiOutputRouting><Target Value="MidiOut/None"/></MidiOutputRouting></DeviceChain></MidiTrack>`
  return gzipSync(`<Ableton><LiveSet><NextPointeeId Value="200"/><MainTrack>
    <DeviceChain><Mixer><Tempo><Manual/><AutomationTarget Id="8"/></Tempo></Mixer></DeviceChain>
    <AutomationEnvelopes><Envelopes><AutomationEnvelope><EnvelopeTarget><PointeeId Value="8"/></EnvelopeTarget>
    <Automation><Events><FloatEvent/></Events></Automation></AutomationEnvelope></Envelopes></AutomationEnvelopes></MainTrack>
    <Transport><LoopOn/><CurrentTime/><LoopLength/></Transport><Locators><Locators/></Locators>
    <Tracks>${['Suno · Reference','Batería · 70s Tight','Kick','Snare','Hi-Hat','Tom 1','Tom 2','Floor Tom','Ride','Crash'].map(lane).join('')}</Tracks>
    </LiveSet></Ableton>`)
}

function wave(silent=false) {
  const rate=44100,frames=rate*9
  const b=Buffer.alloc(44+frames*2)
  b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8)
  b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22)
  b.writeUInt32LE(rate,24); b.writeUInt32LE(2*rate,28); b.writeUInt16LE(2,32)
  b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(2*frames,40)
  if (!silent) for (let i=0;i<16;i++) for (let j=0;j<14000;j++) {
    const kick=(i%4===0?.4:.21)*Math.sin(j*2*Math.PI*75/rate)*Math.exp(-j/600)
    const lead=.09*Math.sin(j*2*Math.PI*440/rate)*Math.sin(Math.PI*j/13999)**2
    b.writeInt16LE(Math.round(32767*(kick+lead)),44+2*(rate/4+i*rate/2+j))
  }
  return b
}

test('a fresh like yields a source-locked draft, never an approved map',t=>{
  const root=mkdtempSync(join(realpathSync(tmpdir()),'reconstruction-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const bytes=template(), starter={path:join(root,'empty.als'),sha256:sha(bytes)}
  writeFileSync(starter.path,bytes)
  const request=join(root,'request.json'),sourceWav=join(root,'source.wav')
  const song=opt=>songSession('lab',opt,root,starter)
  const send=q=>{
    writeFileSync(request,JSON.stringify({parent:song({})?.hash??null,...q}))
    return song({request})
  }
  const take='synthetic', likes=[take], q={take,likes,sourceWav,action:'reconstruct'}
  send({action:'start',brief:'Synthetic test',form:'pulse',likes:[]})
  assert.throws(()=>send(q),/liked/)
  const first=send({action:'select',likes})
  assert.throws(()=>send({...q,likes:[]}),/liked/)
  assert.throws(()=>send({...q,parent:null}),/Stale/)
  assert.throws(()=>send({...q,meter:'7/8'}),/meter/)
  writeFileSync(sourceWav,wave(true))
  assert.throws(()=>send(q),/Silent/)
  assert.equal(song({}).hash,first.hash)
  const original=wave()
  writeFileSync(sourceWav,original)
  const result=send({...q,stems:{melody:sourceWav}})
  const r=song({handoff:true}).reconstruction
  assert.equal(result.phase,'map')
  assert.equal(r.status,'proposal')
  assert.equal(r.bpm,120)
  assert.equal(r.offsetSeconds,.25)
  assert.equal(r.counts.drums,16)
  assert.equal(r.counts.melody,16)
  assert.ok(r.bassKickOverlaps>0)
  assert.deepEqual(readFileSync(join(result.folder,'reference.wav')),original)
  const xml=gunzipSync(readFileSync(r.liveSet)).toString()
  assert.ok(xml.includes(join(result.folder,'reference.wav')))
  assert.equal(xml.match(/IsWarped Value="false"/g).length,2)
  assert.equal(xml.match(/RelativePathType Value="0"/g).length,2)
  assert.equal(xml.match(/<MidiNoteEvent /g).length,Object.values(r.counts).reduce((a,b)=>a+b,0))
  assert.equal(readFileSync(r.midi.melody).toString('ascii',0,4),'MThd')
  assert.throws(()=>send(JSON.parse(readFileSync(r.mapDraft))),/liked/)
  assert.equal(song({}).hash,result.hash)
  writeFileSync(sourceWav,wave(true))
  assert.throws(()=>send(q),/different/)
  assert.equal(song({handoff:true}).reference.status,'changed')
  assert.deepEqual(readFileSync(join(result.folder,'reference.wav')),original)
  writeFileSync(sourceWav,original)
  send({action:'map',take,likes,source:'fixture',alignment:'synthetic check',bpm:120,meter:'4/4',
    offsetSeconds:.35,key:'Am',sections:[{id:'verse',bars:2,chords:'Am',cue:'Check the pickup'}]})
  const brief=song({section:'verse'})
  const evidence=brief.context.reconstruction
  assert.equal(evidence.clockChanged,true)
  assert.ok(evidence.candidates.melody.crossing.some(n=>n[0]<0 && n[1]>0))
  assert.ok(evidence.candidates.drums.inside.every(n=>n[0]>=0 && n[1]<=7680))
  assert.equal(brief.players.bass.draft,null)
})

test('93.2 becomes 95 in Live and MIDI with a separate matched guide and an exact override',t=>{
  const root=mkdtempSync(join(realpathSync(tmpdir()),'tempo-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const data=template(), starter={path:join(root,'starter.als'),sha256:sha(data)}
  writeFileSync(starter.path,data)
  const request=join(root,'q.json'),sourceWav=join(root,'source.wav')
  writeFileSync(sourceWav,wave())
  const send=q=>{
    writeFileSync(request,JSON.stringify(q))
    return songSession('tempo',{request},root,starter)
  }
  const take='fixture',likes=[take]
  const first=send({action:'start',parent:null,brief:'fixture',form:'test',likes})
  const q={action:'reconstruct',take,likes,sourceWav,bpm:93.2,offsetSeconds:.25}
  const second=send({...q,parent:first.hash})
  const draft=second.reconstruction
  assert.equal(draft.bpm,95)
  assert.equal(draft.sourceBpm,93.2)
  assert.equal(JSON.parse(readFileSync(draft.mapDraft)).bpm,93.2)
  const xml=gunzipSync(readFileSync(draft.liveSet)).toString()
  assert.match(xml,/<Tempo><Manual Value="95"/)
  assert.match(xml,/<FloatEvent Value="95"/)
  const clips=xml.match(/<AudioClip .*?<\/AudioClip>/gs)
  assert.equal(clips.length,2)
  assert.match(clips[0],/IsWarped Value="false"/)
  assert.match(clips[1],/IsWarped Value="true"/)
  assert.ok(Math.abs(+clips[1].match(/CurrentEnd Value="([^"]+)"/)[1]-draft.startBeat-9*93.2/60)<1e-8)
  const midi=readFileSync(draft.midi.melody)
  assert.equal(midi.readUIntBE(midi.indexOf(Buffer.from([255,81,3]))+3,3),Math.round(60000000/95))
  const override=send({...q,parent:second.hash,productionBpmOverride:93.2}).reconstruction
  assert.equal(override.bpm,93.2)
  assert.deepEqual(readFileSync(override.events),readFileSync(draft.events))
  assert.doesNotMatch(gunzipSync(readFileSync(override.liveSet)).toString(),/Matched ·/)
})
