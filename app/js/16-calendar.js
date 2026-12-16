/* ---------- Calendário de tarefas agendadas ---------- */
const WKS=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'],MONS=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
let calM=null,calSel=null,calV='mes';
// leitura sem alterar dados: não usa day(k)
function calTasks(k,withRot){
  const D=S.days[k],out=[];
  if(D)D.tasks.forEach(t=>{if(withRot||t.type!=='rotina')out.push(t)});
  if(withRot&&k>=todayKey()&&!(D&&D.generated)){
    const wd=parseKey(k).getDay();
    S.routines.forEach(r=>{if(routineOn(r,k))out.push({id:'v'+r.id,title:r.title,prio:r.prio||'normal',time:r.time||'',est:r.est,type:'rotina',done:false,virt:true})});
  }
  return out.sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
}
function calOpts(){return{rot:$('#calRot').checked,hide:$('#calHideDone').checked}}
function calList(k){const o=calOpts();return calTasks(k,o.rot).filter(t=>!(o.hide&&t.done))}
function openCal(){
  calSel=cur;calM=parseKey(cur);calM.setDate(1);
  renderCal();$('#dCal').showModal();
}
function renderCal(){
  const y=calM.getFullYear(),m=calM.getMonth(),tk=todayKey();
  $('#calTitle').textContent=`${MONS[m]} ${y}`;
  const start=new Date(y,m,1-new Date(y,m,1).getDay());
  let h=WKS.map(w=>`<div class="cal-dow">${w}</div>`).join('');
  for(let i=0;i<42;i++){
    const d=new Date(start);d.setDate(start.getDate()+i);const k=dkey(d);
    if(i>=35&&d.getMonth()!==m)break;
    const ts=calList(k),pend=ts.filter(t=>!t.done).length;
    const dots=ts.slice(0,5).map(t=>`<span class="dt ${t.done?'done':t.prio==='urgent'?'u':t.prio==='low'?'l':''}"></span>`).join('')+(ts.length>5?`<span class="more">+${ts.length-5}</span>`:'');
    const mark=ts.length?(pend?`<span class="cnt">${pend}</span>`:'<span class="ok">✓</span>'):'';
    h+=`<button class="cal-cell${d.getMonth()!==m?' out':''}${k===tk?' today':''}${k===calSel?' sel':''}" data-k="${k}" aria-label="${d.getDate()} ${MONS[d.getMonth()]}, ${ts.length} tarefa(s)"><span class="n">${d.getDate()}</span><span class="dots">${dots}</span>${mark}</button>`;
  }
  $('#calGrid').innerHTML=h;
  $('#calGrid').querySelectorAll('.cal-cell').forEach(b=>b.onclick=()=>{calSel=b.dataset.k;calV='dia';renderCal()});
  document.querySelectorAll('#calView button').forEach(b=>b.classList.toggle('on',b.dataset.v===calV));
  renderCalList();
}
function calLabel(k){const d=parseKey(k);return `${WKS[d.getDay()]}, ${d.getDate()} ${MONS[d.getMonth()]}${k===todayKey()?' · hoje':''}`}
function calItem(t){
  const p=t.prio==='urgent'?'urgent':t.prio==='low'?'low':'normal';
  return `<div class="cal-item${t.done?' done':''}"><span class="tm">${t.time||'—'}</span><span class="t">${esc(t.title)}${t.type==='rotina'?' 🔁':''}</span><span class="b prio-${p}">${PRIO[p]}</span>${t.est?`<span class="muted" style="font-size:12px">${fmtMin(t.est)}</span>`:''}${t.done?'<span title="Concluída">✓</span>':''}</div>`;
}
function renderCalList(){
  const box=$('#calList');let keys=[];const tk=todayKey();
  if(calV==='dia')keys=[calSel];
  else if(calV==='prox'){keys=Object.keys(S.days).filter(k=>k>=tk);
    if($('#calRot').checked)for(let i=0;i<30;i++){const k=shift(tk,i);if(!keys.includes(k))keys.push(k)}
    keys.sort();}
  else{const y=calM.getFullYear(),m=calM.getMonth(),n=new Date(y,m+1,0).getDate();for(let i=1;i<=n;i++)keys.push(dkey(new Date(y,m,i)))}
  let h='',total=0;
  keys.forEach(k=>{
    const ts=calList(k);
    if(!ts.length&&calV!=='dia')return;
    total+=ts.length;
    h+=`<div class="cal-day" data-k="${k}"><h4>${calLabel(k)}<span class="muted" style="font-weight:400">${ts.length} tarefa(s)</span><button class="btn" data-open="${k}">Abrir dia</button><button class="btn" data-new="${k}">＋ Nova tarefa</button></h4>${ts.length?ts.map(calItem).join(''):'<div class="cal-empty">Nenhuma tarefa neste dia.</div>'}</div>`;
  });
  if(!h)h=`<div class="cal-empty">Nenhuma tarefa agendada ${calV==='prox'?'a partir de hoje':'neste mês'}.</div>`;
  box.innerHTML=h;
  box.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{go(b.dataset.open);$('#dCal').close()});
  box.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>{go(b.dataset.new);$('#dCal').close();$('#q').focus()});
  box.querySelectorAll('.cal-item').forEach(el=>el.onclick=()=>{go(el.closest('.cal-day').dataset.k);$('#dCal').close()});
}
$('#dlabel').setAttribute('role','button');$('#dlabel').tabIndex=0;$('#dlabel').title='Ver calendário (C)';
$('#dlabel').onclick=openCal;
$('#dlabel').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openCal()}};
$('#calPrev').onclick=()=>{calM.setMonth(calM.getMonth()-1);renderCal()};
$('#calNext').onclick=()=>{calM.setMonth(calM.getMonth()+1);renderCal()};
$('#calToday').onclick=()=>{calSel=todayKey();calM=parseKey(calSel);calM.setDate(1);if(calV==='prox')calV='dia';renderCal()};
document.querySelectorAll('#calView button').forEach(b=>b.onclick=()=>{calV=b.dataset.v;renderCal()});
$('#calHideDone').onchange=$('#calRot').onchange=renderCal;
document.addEventListener('keydown',e=>{
  if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
  if(e.key==='c'||e.key==='C'){e.preventDefault();openCal()}
});
