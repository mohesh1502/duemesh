import test from 'node:test'
import assert from 'node:assert/strict'
import {recommend} from './duemesh.mjs'
import {review,bindSchedule} from './guard.mjs'
const input={syllabus:{source:'Syllabus §3',due:16,graceHours:24,duration:2},
 lab:{source:'Lab board',slots:[[14,16],[25,27],[39,41]]},
 advising:{source:'Tutorial calendar',busy:[[15,17],[27,29]]}}
test('one nonoverlapping slot in grace period, with all sources',()=>{
  const a=recommend(input)
  assert.deepEqual(a.choices,[[25,27]])
  assert.equal(a.sources.length,3)
  assert.equal(a.status,'student review')
})
test('the agent cannot select an invented date, a busy time or an expired session',()=>{
  for(const answer of ['Wednesday','Thursday','SLOT_1','SLOT_3','SLOT_2 and Sunday','']){
    const response=review(input,answer)
    assert.equal(response.accepted,false)
    assert.match(response.text,/Suggested lab: Tue 01:00/)
    assert.doesNotMatch(response.text,/Wednesday|Thursday|Sunday/)
  }
  assert.equal(review(input,'SLOT_2').accepted,true)
  assert.match(review({...input,syllabus:{...input.syllabus,graceHours:null}},'SLOT_2').text,/Manual review/)
})
test('stale model turns cannot authorize an action or retain a guessed time',async()=>{
  let state=input
  const engine={top:{network:{getAgentSpec:()=>({instructions:''})}},history:[],
    async runTurn(){state={...input,advising:{...input.advising,busy:[]}}
      this.history.push({role:'assistant',content:'Wednesday'})
      return {text:'Wednesday',presentation:{action:'reserve'}}}}
  bindSchedule(engine,()=>state)
  const result=await engine.runTurn('Which lab?')
  assert.equal(result.presentation,null)
  assert.match(result.text,/timetable changed/)
  assert.equal(engine.history.at(-1).content,result.text)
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
