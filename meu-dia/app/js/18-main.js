/* ---------- Toast ---------- */
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3400)}

/* ---------- Início ---------- */
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data&&e.data.type==='MEUDIA_GO_DAY'&&e.data.day)go(e.data.day);
  });
}
if(CAPTURE_ONLY){
  // janela de captura: só a caixa. Nada de alertas, timers, notificações nem save() ao fechar.
  document.body.classList.add('capture-only');
  document.body.dataset.theme=S.settings.theme||'dark';
  openCapture();
}else{
  window.addEventListener('beforeunload',()=>{save()});
  $('#fRem').value=String(S.settings.remind);
  $('#fRem').addEventListener('change',()=>{S.settings.remind=+$('#fRem').value;save()});
  document.body.dataset.theme=S.settings.theme||'dark';
  $('#appVer').textContent='v'+APP_VERSION;$('#setVer').textContent='v'+APP_VERSION;$('#setSchema').textContent=DATA_SCHEMA;
  registerNotifWorker();
  updSnd();
  updNbar();
  render();
  checkNotifs();
  // várias janelas/abas: quando outra grava, relê os dados (evita sobrescrever a captura rápida)
  window.addEventListener('storage',e=>{
    if(e.key!==KEY)return;
    S=load();
    const a=document.activeElement;
    if(!(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&a.closest('#view')))render();
    checkNotifs();
  });
}
