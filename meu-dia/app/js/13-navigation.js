/* ---------- Navegação ---------- */
function go(k){cur=k;$('#fType').value=k>todayKey()?'planejada':'demanda';render()}
$('#prev').onclick=()=>go(shift(cur,-1));
$('#next').onclick=()=>go(shift(cur,1));
$('#today').onclick=()=>go(todayKey());
$('#newDetailToggle').onclick=()=>{const box=$('#newDetail');box.hidden=!box.hidden;$('#newDetailToggle').setAttribute('aria-expanded',String(!box.hidden));$('#newDetailToggle').textContent=box.hidden?'Adicionar detalhamento (opcional)':'Ocultar detalhamento';if(!box.hidden)box.focus()};
$('#bAdd').onclick=addTask;
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter')addTask();if(e.key==='Escape')e.target.blur()});
document.addEventListener('keydown',e=>{
  if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='n'||e.key==='N'||e.key==='/'){e.preventDefault();$('#q').focus()}
  if(e.key==='v'||e.key==='V'){e.preventDefault();toggleVoice()}
});
