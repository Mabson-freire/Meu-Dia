/* ---------- Cronômetro ---------- */
function stopT(t){if(t.runningSince){t.spent+=Math.round((Date.now()-t.runningSince)/1000);t.runningSince=null}}
function stopAll(){for(const k in S.days)S.days[k].tasks.forEach(stopT)}
const elapsed=t=>t.spent+(t.runningSince?Math.floor((Date.now()-t.runningSince)/1000):0);
function findTask(id){for(const k in S.days){const t=S.days[k].tasks.find(x=>x.id===id);if(t)return {t,D:S.days[k],k}}return null}
function runningTask(){for(const k in S.days){const t=S.days[k].tasks.find(x=>x.runningSince);if(t)return t}return null}

/* ---------- Ordenação ---------- */
function sorted(tasks){
  const w={urgent:0,normal:1,low:2};
  return tasks.filter(t=>!t.done).sort((a,b)=>
    ((b.runningSince?1:0)-(a.runningSince?1:0))||(w[a.prio]-w[b.prio])||((a.time||'99:99').localeCompare(b.time||'99:99'))||(a.order-b.order));
}
