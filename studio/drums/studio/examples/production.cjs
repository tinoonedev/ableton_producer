// Run from studio/ with Node and unzip.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const html=fs.readFileSync('Drumforge-2.0.0.html','utf8');
const context=vm.createContext({TextEncoder,TextDecoder});
vm.runInContext(html.split('<script>')[1].split('</script>')[0],context);
const E=context.Engine;
const project=JSON.parse(execFileSync('unzip',['-p','examples/Las-Mareas-AB.zip','B/Project.json']));
for(const mapping of ['open','tight']){
  const cfg={...project.cfg,mapping,maps:{[mapping]:E.production.factory[mapping]}};
  const meta={...project.meta,kitName:'Abbey Road 70s '+mapping+' kit'};
  const {result,report}=E.production.files({...project,cfg,meta});
  const data=name=>result.find(f=>f.name===name).data;
  const song=E.parseSMF(data('Full Song.mid'));
  assert.equal(song.ends[0],64*3840);
  assert.equal(song.markers.length,10);
  assert.equal(report.warnings.length,0);
  assert.equal(report.merged,0);
  assert.equal(report.baseVoiceFallbacks.length,0);
  const notes=file=>Array.from(file.notes,n=>[n.t,n.note,n.velocity,n.duration,n.ch].join('/'));
  const parts=result.filter(f=>f.name.startsWith('Parts/')).flatMap(f=>notes(E.parseSMF(f.data)));
  assert.deepEqual(Array.from(parts).sort(),notes(song).sort());
  const probe=data('Calibration/'+mapping+'-check.mid');
  assert.equal(E.parseSMF(probe).notes.length,27*4);
  fs.writeFileSync('probes/Abbey-70s-'+mapping+'-check.mid',probe);
  fs.writeFileSync('examples/Las-Mareas-'+mapping+'-Ableton.zip',E.zip(result));
  console.log(mapping,report.notes,'notes,',report.workload.length,'workload alerts');
}
