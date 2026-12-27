import {recommend} from './duemesh.mjs'

function clock(hour) {
  return (hour>=24?'Tue ':'Mon ')+String(hour%24).padStart(2,'0')+':00'
}

// The model may select one supplied slot ID. The schedule solver alone decides
// whether it is available. Free-form dates and unsupported claims never render.
export function review(input, proposal) {
  const plan=recommend(input)
  const code=typeof proposal==='string'?proposal.trim().toUpperCase():''
  if(plan.status==='manual review')
    return {accepted:code==='REVIEW',text:'Manual review required. Ask the adviser to confirm the missing or invalid policy before selecting a time.'}
  const rows=plan.evidence.map(({start,end,reasons},i)=>({
    id:'SLOT_'+(i+1),start,end,reasons,when:clock(start)+' to '+clock(end)
  }))
  const valid=rows.filter(r=>!r.reasons.length).sort((a,b)=>a.start-b.start)
  const chosen=valid[0]?.id===code ? valid[0] : undefined
  const accepted=Boolean(chosen)||(!valid.length&&code==='NONE')
  const match=chosen||valid[0]
  const lead=accepted?'Model proposal checked against the timetable.':'Unverified proposal discarded. Showing the timetable check.'
  const decision=match?'Suggested lab: '+match.when+'.':'No safe slot. Ask the adviser about alternatives.'
  const why=rows.map(r=>r.when+' — '+(r.reasons.join(', ')||'within policy')).join('\n')
  const cutoff=clock(input.syllabus.due+input.syllabus.graceHours)
  return {accepted,text:[lead,decision,'Cutoff: '+cutoff+'.',why,'Sources: '+plan.sources.join(', ')+'. No reservation made.'].join('\n\n')}
}

export function bindSchedule(engine,read) {
  const network=engine.top.network
  const spec=network.getAgentSpec.bind(network)
  network.getAgentSpec=name=>{
    const agent=spec(name)
    if(!agent)return null
    const data=read()
    const slots=data.lab.slots.map(([start,end],i)=>['SLOT_'+(i+1),clock(start),clock(end)])
    const instruction=name==='study_coordinator'
      ? ' Call policy_reader and clash_checker. For your final response return exactly one label from SLOT_1, SLOT_2, SLOT_3, NONE or REVIEW. Select the earliest feasible slot, NONE if no match or REVIEW if policy is missing.'
      : ' Report only the written policy or evidence for the listed sessions. Never combine two sessions.'
    return {...agent,instructions:agent.instructions+instruction+'\nSynthetic page data only. Hours start at Monday midnight.\n'+JSON.stringify({data,slots})}
  }
  const original=engine.runTurn.bind(engine)
  engine.runTurn=async(...args)=>{
    const start=JSON.stringify(read())
    const result=await original(...args)
    const current=read()
    const checked=start===JSON.stringify(current)?review(current,result.text):
      {accepted:false,text:'The timetable changed while the agents were working. Run the check again.'}
    // Replace the assistant's last turn so unsupported suggestions cannot become evidence.
    const last=engine.history?.at(-1)
    if(last?.role==='assistant')last.content=checked.text
    return {...result,text:checked.text,presentation:null,proposalAccepted:checked.accepted}
  }
}

