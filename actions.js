import {recommend} from './duemesh.mjs'

export function example() {
  const policy=document.getElementById('policy').value
  const busy=document.getElementById('tutorial').checked
  return {
    syllabus:{source:'Syllabus §3',due:16,graceHours:policy==='missing'?null:Number(policy),duration:2},
    lab:{source:'Lab board',slots:[[14,16],[33,35],[39,41]]},
    advising:{source:'Tutorial calendar',busy:busy?[[15,17]]:[]}
  }
}

export function registerActions(actions) {
  const inputSchema={type:'object',properties:{},additionalProperties:false}
  actions.register({name:'read_policy',description:'No arguments. Use {}. Read the selected grace policy in hours from Monday 00:00. Null means manual review.',effect:'read',inputSchema,execute:()=>example().syllabus})
  actions.register({name:'compare_slots',description:'No arguments. Use {}. Compare current synthetic lab and tutorial times with the syllabus. No booking.',effect:'read',inputSchema,execute:()=>recommend(example())})
}

