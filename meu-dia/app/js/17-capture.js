/* ---------- Captura rápida (Ctrl+Espaço) ---------- */
// Uma caixinha no alto da tela para anotar uma tarefa sem sair do que você está fazendo.
// Usa os mesmos atalhos da entrada principal (! #categoria 30m @14:30 amanhã ...).
// openCapture() é global de propósito: o aplicativo de Windows vai chamá-la pelo atalho global.
function capPreview(){
  const raw=$('#capq').value,box=$('#capParsed');
  if(!raw.trim()){box.innerHTML='<span class="muted">Será adicionada para hoje.</span>';return}
  const p=parseQuick(raw),ch=[];
  if(p.prio==='urgent')ch.push('🔴 Urgente');
  if(p.cat)ch.push('🏷 '+CATS[p.cat].n);
  if(p.est)ch.push('⏱ '+fmtMin(p.est));
  ch.push('📅 '+relLabel(p.date||todayKey()));
  if(p.time)ch.push('🕑 '+p.time);
  box.innerHTML=ch.map(t=>`<span class="pv">${esc(t)}</span>`).join('');
}
function capNote(msg){$('#capParsed').innerHTML='<span class="pv">'+esc(msg)+'</span>'}
function capHide(){if(CAPTURE_ONLY&&DESKTOP&&window.meuDiaDesktop.hideCapture)window.meuDiaDesktop.hideCapture()}
function openCapture(){
  if(CAPTURE_ONLY){S=load();fillCats($('#fCat'))}   // pega categorias/ajustes salvos pela janela principal
  const d=$('#dCap');
  if(!d.open)d.showModal();
  $('#capq').value='';capPreview();$('#capq').focus();
}
function capAdd(){
  const raw=$('#capq').value.trim();if(!raw)return;
  const p=parseQuick(raw);if(!p.title){CAPTURE_ONLY?capNote('Escreva o título da tarefa'):toast('Escreva o título da tarefa');return}
  if(CAPTURE_ONLY)S=load();   // a janela principal pode ter salvo algo desde a última leitura
  const tk=todayKey(),target=p.date||tk,future=target>tk;
  const t=mk({title:p.title,prio:p.prio||'normal',cat:p.cat||$('#fCat').value,est:p.est,time:p.time,remind:p.remind!=null?p.remind:S.settings.remind,type:future?'planejada':'demanda'});
  day(target).tasks.push(t);save();
  if(CAPTURE_ONLY){
    capNote('✓ Adicionada');$('#capq').value='';
    setTimeout(()=>{capHide();openCapture()},450);
    return;
  }
  $('#dCap').close();
  if(t.remind>0&&t.time&&S.settings.sys&&notifState()==='default')askNotif();
  render();
  toast((t.prio==='urgent'?'🔴 Urgente adicionada':'Tarefa adicionada')+(target===tk?' para hoje':' para '+relLabel(target))+(p.time?' às '+p.time:''));
}
$('#capq').addEventListener('input',capPreview);
$('#capq').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();capAdd()}});
$('#capGo').onclick=capAdd;
$('#dCap').addEventListener('click',e=>{if(e.target===$('#dCap')&&!CAPTURE_ONLY)$('#dCap').close()});
if(CAPTURE_ONLY){
  // Esc esconde a janela (o diálogo fica aberto para a próxima captura)
  $('#dCap').addEventListener('cancel',e=>{e.preventDefault();capHide()});
  if(DESKTOP&&window.meuDiaDesktop.onCaptureShown)window.meuDiaDesktop.onCaptureShown(openCapture);
}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&(e.code==='Space'||e.key===' ')){e.preventDefault();openCapture()}
});
