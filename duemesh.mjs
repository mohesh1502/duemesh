// Public example inputs only. A suggestion does not reserve a place or modify a deadline.
export function recommend({syllabus,lab,advising}) {
  const sources=[syllabus?.source,lab?.source,advising?.source]
  const incomplete={status:'manual review',choices:[],sources:sources.filter(Boolean)}
  if(sources.some(s=>!s)||!Array.isArray(lab.slots)||!Array.isArray(advising.busy)||
      !Number.isFinite(syllabus.due)||!Number.isFinite(syllabus.graceHours)||syllabus.graceHours<0||
      !Number.isFinite(syllabus.duration)||syllabus.duration<=0||
      ![...lab.slots,...advising.busy].every(pair=>Array.isArray(pair)&&pair.length===2&&
        pair.every(Number.isFinite)&&pair[0]<pair[1]))
    return incomplete
  const evidence=lab.slots.map(([start,end])=>{
    const reasons=[]
    if(end-start<syllabus.duration)reasons.push('Lab is too short')
    if(end>syllabus.due+syllabus.graceHours)reasons.push('Outside the grace period')
    if(advising.busy.some(([a,b])=>a<end && start<b))reasons.push('Tutorial conflict')
    return {start,end,reasons}
  })
  const choices = evidence.filter(row=>!row.reasons.length).map(row=>[row.start,row.end])
    .sort(([a],[b])=>a-b)
  return {status:choices.length?'student review':'no safe slot',choices,sources,evidence}
}
