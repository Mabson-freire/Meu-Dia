/* ---------- Rotinas ---------- */
let editingR=null;
function fillCats(sel){const old=sel.value;sel.innerHTML=Object.keys(CATS).map(k=>`<option value="${k}">${esc(CATS[k].n)}</option>`).join('');if(CATS[old])sel.value=old}
fillCats($('#fCat'));fillCats($('#rCat'));$('#fCat').value='operacao';$('#fType').value='demanda';
$('#rDays').innerHTML=DOW.map((n,i)=>`<label><input type="checkbox" value="${i}" ${i>=1&&i<=5?'checked':''}> ${n}</label>`).join('');

function renderRot(){
  const L=[...S.routines].sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
  $('#rotList').innerHTML=L.length?L.map(r=>`<div class="rrow"><div><b>${esc(r.title)}</b><div class="muted" style="font-size:12.5px">${esc(CATS[r.cat]?.n||'Outros')} · ${esc(routineDesc(r))}${r.time?' · '+r.time:''}${r.est?' · '+fmtMin(r.est):''}${r.remind?' · 🔔 '+fmtMin(r.remind):''}${r.detail?' · 📝 '+esc(r.detail):''}</div></div>
    <div style="display:flex;gap:6px"><button class="btn sm" data-redit="${r.id}">Editar</button><button class="btn sm" data-rdel="${r.id}">Excluir</button></div></div>`).join('')
    :`<div class="empty">Nenhuma rotina ainda.<br><br><button class="btn" id="bSample">✨ Carregar exemplos (estoque/operação)</button></div>`;
}
$('#rotList').addEventListener('click',e=>{
  const ed=e.target.closest('[data-redit]'),dl=e.target.closest('[data-rdel]');
  if(e.target.id==='bSample'){
    const wk=[1,2,3,4,5];
    [['Reunião rápida de início de turno com a equipe','equipe',15,'07:30'],['Conferir recebimentos e notas fiscais do dia','estoque',45,'08:00'],['Verificar itens abaixo do estoque mínimo','estoque',30,'09:00'],['Contagem cíclica de itens críticos','estoque',45,'10:00'],['Aprovar e separar requisições de materiais','operacao',40,'14:00'],['Atualizar sistema e organizar pendências do dia','outros',20,'17:00']]
      .forEach(([title,cat,est,time])=>S.routines.push({id:uid(),title,cat,est,time,prio:'normal',remind:10,days:wk}));
    syncRoutines();save();renderRot();render();toast('Exemplos carregados — ajuste como quiser');return;
  }
  if(ed){const r=S.routines.find(x=>x.id===ed.dataset.redit);editingR=r.id;
    $('#rTitle').value=r.title;$('#rDetail').value=r.detail||'';$('#rCat').value=r.cat;$('#rPrio').value=r.prio||'normal';$('#rEst').value=r.est?fmtMin(r.est):'';$('#rTime').value=r.time||'';$('#rRemind').value=String(r.remind||0);
    document.querySelectorAll('#rDays input').forEach(c=>c.checked=(r.days||[]).includes(+c.value));
    $('#rFreq').value=r.freq||'weekly';$('#rEvery').value=r.every||1;$('#rStart').value=r.start||todayKey();updRepeatUI();
    $('#rotFormTitle').textContent='Editar rotina';$('#rCancel').hidden=false;$('#rTitle').focus()}
  if(dl){const id=dl.dataset.rdel,r=S.routines.find(x=>x.id===id);if(!confirm('Excluir a rotina "'+r.title+'"? As ocorrências pendentes de hoje em diante serão removidas.'))return;
    S.routines=S.routines.filter(x=>x.id!==id);
    const tk=todayKey();for(const k in S.days)if(k>=tk)S.days[k].tasks=S.days[k].tasks.filter(t=>!(t.routineId===id&&!t.done&&!t.runningSince));
    save();renderRot();render()}
});
function resetRotForm(){editingR=null;$('#rotForm').reset();$('#rDetail').value='';$('#rRemind').value=String(S.settings.remind);$('#rotFormTitle').textContent='Nova rotina';$('#rCancel').hidden=true;
  document.querySelectorAll('#rDays input').forEach(c=>c.checked=+c.value>=1&&+c.value<=5);
  $('#rFreq').value='weekly';$('#rEvery').value=1;$('#rStart').value=todayKey();updRepeatUI()}
$('#rCancel').onclick=resetRotForm;
function updRepeatUI(){
  const f=$('#rFreq').value;
  $('#rEveryWrap').hidden=f==='weekly';
  $('#rEveryUnit').textContent={days:'dias',weeks:'semanas',months:'meses'}[f]||'';
  $('#rDaysWrap').hidden=!(f==='weekly'||f==='weeks');
  $('#rStartWrap').hidden=f==='weekly';
  $('#rStartLbl').textContent=f==='months'?'Primeira vez em (define o dia do mês)':'Primeira vez em';
}
$('#rFreq').onchange=updRepeatUI;
$('#rStart').value=todayKey();
function syncRoutines(){
  const tk=todayKey();
  for(const k in S.days){if(k<tk)continue;const D=S.days[k],wd=parseKey(k).getDay();
    D.tasks=D.tasks.filter(t=>{if(!t.routineId||t.done||t.runningSince)return true;const r=S.routines.find(x=>x.id===t.routineId);return r&&routineOn(r,k)});
    D.tasks.forEach(t=>{if(!t.routineId||t.done)return;const r=S.routines.find(x=>x.id===t.routineId);if(r){if(t.time!==r.time||t.est!==r.est||t.remind!==(r.remind||0)||t.detail!==(r.detail||''))t.n={};t.title=r.title;t.detail=r.detail||'';t.cat=r.cat;t.est=r.est;t.time=r.time;t.remind=r.remind||0;t.prio=r.prio||'normal'}});
    D.generated=false}
}
$('#rotForm').addEventListener('submit',e=>{
  e.preventDefault();
  const days=[...document.querySelectorAll('#rDays input:checked')].map(c=>+c.value);
  const freq=$('#rFreq').value,every=Math.min(60,Math.max(1,parseInt($('#rEvery').value)||1)),start=$('#rStart').value||todayKey();
  if((freq==='weekly'||freq==='weeks')&&!days.length)return toast('Marque ao menos um dia da semana');
  const data={freq,every:freq==='weekly'?1:every,start:freq==='weekly'?'':start,title:$('#rTitle').value.trim(),detail:$('#rDetail').value.trim(),cat:$('#rCat').value,prio:$('#rPrio').value,est:parseDur($('#rEst').value),time:$('#rTime').value,remind:+$('#rRemind').value,days:(freq==='weekly'||freq==='weeks')?days:[]};
  if(editingR)Object.assign(S.routines.find(r=>r.id===editingR),data);else S.routines.push(Object.assign({id:uid()},data));
  syncRoutines();save();resetRotForm();renderRot();render();toast('Rotina salva');
});
$('#bRot').onclick=()=>{renderRot();$('#dRot').showModal()};
