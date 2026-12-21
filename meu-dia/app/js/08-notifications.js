/* ---------- Notificações (visuais + sonoras) ---------- */
// cada aviso dispara uma única vez por tarefa (marcas em t.n: r=aviso antes, l=atraso, o=tempo estourado)
function checkNotifs(){
  const tk=todayKey(),nowMs=Date.now(),ev=[];
  day(tk);
  [tk,shift(tk,1)].forEach(k=>{
    const D=S.days[k];if(!D)return;
    D.tasks.forEach(t=>{
      if(t.done)return;
      const n=t.n||(t.n={}),started=t.spent>0||!!t.runningSince,tm=hmToMin(t.time);
      if(tm===null||started)return;
      const until=parseKey(k).getTime()+tm*60000-nowMs;
      if(until>0&&t.remind>0&&until<=t.remind*60000&&!n.r){n.r=1;ev.push({kind:'remind',t,k,until})}
      else if(until<=0&&k===tk&&!n.l){n.l=1;n.r=1;ev.push({kind:'late',t,k,late:-until})}
    });
  });
  const r=runningTask();
  if(r&&r.est){
    const n=r.n||(r.n={}),ov=elapsed(r)-r.est*60,f=findTask(r.id);
    if(ov>0&&!n.o){n.o=1;ev.push({kind:'over',t:r,k:f?f.k:tk,over:ov})}
  }
  if(ev.length){save();notify(ev)}
}
function notify(ev){
  const by={over:[],late:[],remind:[]};ev.forEach(e=>by[e.kind].push(e));
  ['over','late','remind'].forEach(kind=>{
    const L=by[kind];if(!L.length)return;
    if(L.length>3)pushCard(kind,L);else L.forEach(e=>pushCard(kind,[e]));
  });
  play(by.over.length?'over':by.late.length?'late':'remind');
}
function notifState(){return ('Notification' in window)?Notification.permission:'unsupported'}
let notifRegistration=null;
async function registerNotifWorker(){
  if(DESKTOP||!('serviceWorker' in navigator)||location.protocol==='file:')return null;
  try{
    notifRegistration=await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    sweepNotifs();
    return notifRegistration;
  }catch(e){return null}
}
const liveNotes=new Map();   // notificações abertas diretamente pela página (sem service worker)
function sysNote(title,body,tag,urgent,day,meta){
  if(!S.settings.sys||notifState()!=='granted')return;
  const opts={body,tag:tag||undefined,icon:'icons/icon-192.png',requireInteraction:!!urgent,silent:true,data:Object.assign({day:day||null},meta||{})};
  const fallback=()=>{
    try{
      const n=new Notification(title,opts);
      if(tag){liveNotes.set(tag,n);n.onclose=()=>{if(liveNotes.get(tag)===n)liveNotes.delete(tag)}}
      n.onclick=()=>{try{window.focus()}catch(e){}if(DESKTOP&&window.meuDiaDesktop.showMain)window.meuDiaDesktop.showMain();if(day)go(day);n.close()};
    }catch(e){}
  };
  if(notifRegistration){
    notifRegistration.showNotification(title,opts).catch(fallback);
  }else{
    registerNotifWorker().then(reg=>{if(reg)reg.showNotification(title,opts).catch(fallback);else fallback()});
  }
}
function askNotif(cb){
  if(!('Notification' in window)){updNbar();cb&&cb('unsupported');return}
  let done=false;const fin=p=>{if(done)return;done=true;updNbar();cb&&cb(p||notifState())};
  try{const r=Notification.requestPermission(fin);if(r&&r.then)r.then(fin,()=>fin('denied'))}catch(e){fin('denied')}
}
function updNbar(){
  const el=$('#nbar'),st=notifState();
  if(!S.settings.sys||st==='granted'||S.settings.nbarOff){el.hidden=true;return}
  let h;
  if(st==='default')h='🔔 <b>Ative as notificações do sistema</b> para ser avisado mesmo com o navegador minimizado. <button class="btn sm primary" data-nb="ask">Ativar agora</button>';
  else if(st==='unsupported')h='ℹ️ Este navegador não oferece notificações do sistema. Os avisos continuam na tela, com som.';
  else h=(location.protocol==='file:'?'🔕 O navegador bloqueia notificações do sistema em arquivos abertos do disco.':'🔕 As notificações estão bloqueadas para este endereço.')+' <button class="btn sm primary" data-nb="help">Como resolver</button>';
  el.innerHTML=h+' <button class="btn sm" data-nb="hide" title="Não mostrar mais">✕</button>';el.hidden=false;
}
function openHelp(){
  const file=location.protocol==='file:';
  $('#helpBody').innerHTML=(file?`<p>Chrome, Edge e Brave <b>não permitem notificações do sistema em páginas abertas direto do disco</b> (o endereço começa com <code>file://</code>). A solução é abrir o Meu Dia por um atalho local, que usa o endereço <code>http://localhost:8123</code>:</p>
    <ol class="tips"><li>Coloque o arquivo de atalho (<b>Iniciar-Meu-Dia.bat</b> no Windows, <b>Iniciar-Meu-Dia.command</b> no Mac ou <b>iniciar-meu-dia.sh</b> no Linux) na mesma pasta do <b>Meu-Dia.html</b>.</li>
    <li>Dê dois cliques nele. O navegador abre o app e a janela do atalho deve ficar aberta.</li>
    <li>Clique em <b>Ativar agora</b> e escolha <b>Permitir</b>.</li>
    <li><b>Suas tarefas:</b> os dados ficam separados por endereço. No arquivo antigo use ⚙️ → Exportar dados, e no novo ⚙️ → Importar dados.</li></ol>`
   :`<p>As notificações estão bloqueadas para este endereço. Para liberar:</p>
    <ul class="tips"><li>Clique no <b>cadeado</b> (ou ícone de ajustes) ao lado do endereço → <b>Notificações</b> → <b>Permitir</b>, e recarregue a página.</li>
    <li><b>Windows:</b> desative o "Assistente de foco / Não perturbe" e confira em Configurações → Sistema → Notificações se o navegador está ativado.</li>
    <li><b>macOS:</b> Ajustes do Sistema → Notificações → seu navegador → Permitir notificações (e desative "Foco / Não perturbe").</li></ul>`);
  const d=$('#dHelp');if(!d.open)d.showModal();
}
$('#nbar').addEventListener('click',e=>{
  const b=e.target.closest('[data-nb]');if(!b)return;
  const a=b.dataset.nb;
  if(a==='ask')askNotif(p=>{if(p==='granted'){toast('✅ Notificações do sistema ativadas');sysNote('Meu Dia','Notificações do sistema ativadas ✓','teste',false)}else if(p==='denied')openHelp()});
  else if(a==='help')openHelp();
  else if(a==='hide'){S.settings.nbarOff=true;save();updNbar()}
});
function testSys(){
  const go2=()=>{sysNote('Meu Dia','🔔 Teste: as notificações do sistema estão funcionando.','teste',false);toast('Notificação de teste enviada')};
  const st=notifState();
  if(st==='granted')go2();
  else if(st==='default')askNotif(p=>{if(p==='granted')go2();else openHelp()});
  else if(st==='unsupported')toast('Este navegador não oferece notificações do sistema.');
  else openHelp();
}
function pushCard(kind,L){
  const one=L.length===1,e=L[0],t=e.t;
  let title,sub,acts;
  if(one){
    if(kind==='remind'){const m=Math.max(1,Math.ceil(e.until/60000));title='🔔 Começa em '+m+' min';sub=`${t.title} · previsto às ${t.time}`;acts=[['▶ Iniciar agora','start']]}
    else if(kind==='late'){title='⏰ Tarefa atrasada';sub=`${t.title} · previsto ${t.time} · ${fmtMin(Math.max(1,Math.round(e.late/60000)))} de atraso`;acts=[['▶ Iniciar','start']]}
    else{title='⚠ Tempo estourado';sub=`${t.title} · estimado ${fmtMin(t.est)}`;acts=[['+10 min','more'],['✓ Concluir','done']]}
  }else{
    const names=L.map(x=>x.t.title);
    title=kind==='remind'?`🔔 ${L.length} tarefas começam em breve`:kind==='late'?`⏰ ${L.length} tarefas atrasadas`:`⚠ ${L.length} tarefas acima do previsto`;
    sub=names.slice(0,3).join(' · ')+(names.length>3?' …':'');acts=[['Ver','view']];
  }
  const key=kind+'-'+(one?t.id:'resumo'),box=$('#nt');
  const old=box.querySelector(`[data-key="${key}"]`);if(old)old.remove();
  const el=document.createElement('div');el.className='nc k-'+kind;el.dataset.key=key;
  el.innerHTML=`<button class="x" data-na="close" aria-label="Fechar">✕</button><div class="nt">${esc(title)}</div><div class="ns">${esc(sub)}</div><div class="na">${acts.map(a=>`<button class="btn sm" data-na="${a[1]}" data-id="${t.id}" data-day="${e.k}">${a[0]}</button>`).join('')}<button class="btn sm" data-na="close">Fechar</button></div>`;
  const ids=L.map(x=>x.t.id);el.dataset.kind=kind;el.dataset.ids=ids.join(',');el.dataset.day=one?e.k:'';
  box.appendChild(el);
  while(box.children.length>5)box.firstChild.remove();
  sysNote(title,sub,key,kind!=='remind',e.k,{kind,ids,day:one?e.k:''});
}
$('#nt').addEventListener('click',e=>{
  const b=e.target.closest('[data-na]');if(!b)return;
  const card=b.closest('.nc'),act=b.dataset.na,f=b.dataset.id?findTask(b.dataset.id):null;
  card.remove();
  if(act==='close')return;
  if(act==='view'){go(b.dataset.day);return}
  if(!f)return;
  const t=f.t;
  if(act==='start'){stopAll();t.runningSince=Date.now();save();f.k===cur?render():go(f.k)}
  else if(act==='more'){t.est=(t.est||0)+10;t.n=t.n||{};t.n.o=0;save();render()}
  else if(act==='done'){stopT(t);t.done=true;t.doneAt=Date.now();save();const before=partyUntil;render();if(partyUntil===before)play('done')}
});

/* Avisos só existem enquanto fazem sentido: tarefa concluída, excluída, adiada para outro dia
   (ou já iniciada, no caso de "vai começar"/"atrasada") some da tela e das notificações do sistema. */
function noteGone(kind,ids,day){
  return ids.every(id=>{
    const f=findTask(id);
    if(!f||f.t.done)return true;
    if(day&&f.k!==day)return true;
    if(kind!=='over'&&(f.t.spent>0||f.t.runningSince))return true;
    return false;
  });
}
function sweepNotifs(){
  document.querySelectorAll('#nt .nc').forEach(c=>{
    const ids=(c.dataset.ids||'').split(',').filter(Boolean);
    if(ids.length&&noteGone(c.dataset.kind,ids,c.dataset.day))c.remove();
  });
  const stale=n=>{const d=n.data||{};return Array.isArray(d.ids)&&d.ids.length&&noteGone(d.kind,d.ids,d.day)};
  liveNotes.forEach((n,tag)=>{if(stale(n)){try{n.close()}catch(e){}liveNotes.delete(tag)}});
  if(notifRegistration&&notifRegistration.getNotifications){
    notifRegistration.getNotifications().then(l=>l.forEach(n=>{if(stale(n))n.close()})).catch(()=>{});
  }
}
