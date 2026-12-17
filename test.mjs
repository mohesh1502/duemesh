import test from 'node:test'
import assert from 'node:assert/strict'
import {recommend} from './duemesh.mjs'
const input={syllabus:{source:'Syllabus §3',due:16,graceHours:24,duration:2},
 lab:{source:'Lab board',slots:[[14,16],[25,27],[39,41]]},
 advising:{source:'Tutorial calendar',busy:[[15,17],[27,29]]}}
test('one nonoverlapping slot in grace period, with all sources',()=>{
  const a=recommend(input)
  assert.deepEqual(a.choices,[[25,27]])
  assert.equal(a.sources.length,3)
  assert.equal(a.status,'student review')
})
test('missing late policy cannot imply an extension',()=>{
  assert.equal(recommend({...input,syllabus:{...input.syllabus,graceHours:undefined}}).status,'manual review')
  assert.equal(recommend({...input,syllabus:{...input.syllabus,graceHours:0}}).status,'no safe slot')
})
test('bad intervals require review, adjacent intervals are allowed',()=>{
  for(const interval of [null,{},[2,1],[5],[25,25],[2,5,6]]) {
    assert.equal(recommend({...input,lab:{...input.lab,slots:[interval]}}).status,'manual review')
  }
  assert.deepEqual(recommend(input).evidence.map(row=>row.reasons),
    [['Tutorial conflict'],[],['Outside the grace period']])
})
