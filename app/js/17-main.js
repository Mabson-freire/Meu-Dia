/* ---------- Toast ---------- */
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3400)}

/* ---------- Início ---------- */
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data&&e.data.type==='MEUDIA_GO_DAY'&&e.data.day)go(e.data.day);
  });
}
window.addEventListener('beforeunload',()=>{save()});
$('#fRem').value=String(S.settings.remind);
$('#fRem').addEventListener('change',()=>{S.settings.remind=+$('#fRem').value;save()});
document.body.dataset.theme=S.settings.theme||'dark';
registerNotifWorker();
updSnd();
updNbar();
render();
checkNotifs();
