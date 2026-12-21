function rowHTML(t){
  const run=!!t.runningSince;
  const c=CATS[t.cat]||CATS.outros;
  const el=elapsed(t),st=stat(t,cur),slow=t.done&&t.est>0&&el>t.est*60;
  const timeBtn=t.time
    ?`<button class="b${st.late?' late':''}" data-act="time" data-id="${t.id}" title="Alterar horário">🕑 ${t.time}</button>`
    :(t.done?'':`<button class="b" data-act="time" data-id="${t.id}" title="Definir horário">＋ horário</button>`);
  const remBtn=(t.time&&!t.done)?`<button class="b" data-act="remind" data-id="${t.id}" title="Alterar o aviso antes do horário">${t.remind?'🔔 '+fmtMin(t.remind)+' antes':'＋ aviso'}</button>`:'';
  const flags=(st.late?`<span class="b late">⏰ Atrasada ${fmtMin(st.late)}</span>`:'')
    +(st.soonIn!==null?`<span class="b soon">⏳ ${st.soonIn?'começa em '+st.soonIn+'min':'começa agora'}</span>`:'')
    +(st.prev?'<span class="b late">⏰ Pendente de dia anterior</span>':'')
    +(st.over?`<span class="b over" data-over="${t.id}" title="Estimado: ${fmtMin(t.est)}">⚠ ${fmtClock(st.over)} acima do previsto</span>`:'');
  return `<div class="task p-${t.prio} ${t.done?'done':''} ${run?'running':''} ${(st.late||st.prev)?'late':''} ${st.over?'overrun':''} ${slow?'slow':''}">
    <button class="chk" data-act="done" data-id="${t.id}" title="${t.done?'Reabrir':'Concluir'}">${t.done?'✓':''}</button>
    <div class="main">
      <div class="title" data-title="${t.id}" title="Duplo clique para editar">${esc(t.title)}</div>
      ${editDetailId===t.id
        ?`<div class="dt-edit"><textarea data-detail-ed="${t.id}" rows="3" placeholder="Orientações, checklist, observações...">${esc(detailDraft)}</textarea><div class="row"><button class="btn sm primary" data-act="detail-save" data-id="${t.id}">Salvar</button><button class="btn sm" data-act="detail-cancel" data-id="${t.id}">Cancelar</button><span class="hint">Ctrl+Enter salva · Esc cancela</span></div></div>`
        :(t.detail?`<div class="task-detail">${esc(t.detail)}</div>`:'')}
      <div class="meta">
        <button class="b prio-${t.prio}" data-act="prio" data-id="${t.id}" title="Clique para mudar a prioridade">${t.prio==='urgent'?'🔴 ':''}${PRIO[t.prio]}</button>
        <span class="b" style="background:${c.c}22;color:${c.c}">${esc(c.n)}</span>
        <button class="b" data-act="detail" data-id="${t.id}" title="${t.detail?'Editar detalhamento':'Adicionar detalhamento'}">${t.detail?'✎ detalhe':'＋ detalhe'}</button>
        <button class="b" data-act="est" data-id="${t.id}" title="Definir tempo estimado">${t.est?'⏱ '+fmtMin(t.est):'＋ tempo'}</button>
        ${timeBtn}${remBtn}${flags}
        ${t.type==='rotina'?'<span class="b">🔁 Rotina</span>':''}${t.type==='demanda'?'<span class="b">⚡ Imprevisto</span>':''}
        ${(el>0||run)?`<span class="b spent${st.over?' hot':''}${slow?' bad':''}" data-tick="${t.id}">⏳ ${fmtClock(el)}</span>`:''}
      </div>
    </div>
    <div class="acts">
      ${t.done?'':`<button class="ib go" data-act="timer" data-id="${t.id}" title="${run?'Pausar':'Iniciar cronômetro'}">${run?'⏸':'▶'}</button>`}
      <button class="ib" data-act="del" data-id="${t.id}" title="Excluir">✕</button>
    </div></div>`;
}

let editDetailId=null,detailDraft='';
function render(){
  const D=day(cur),tasks=D.tasks,pend=sorted(tasks),done=tasks.filter(t=>t.done).sort((a,b)=>b.doneAt-a.doneAt);
  const isToday=cur===todayKey();
  const dd=parseKey(cur),week=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'],months=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
  $('#dlabel').innerHTML=`${week[dd.getDay()]}, ${dd.getDate()} ${months[dd.getMonth()]}`+(isToday?'<span class="tag-today">hoje</span>':'');
  const total=tasks.length,pct=total?Math.round(done.length/total*100):0;
  const work=(S.settings.work||480),loadMin=tasks.reduce((a,t)=>a+(t.est||0),0),pendMin=pend.reduce((a,t)=>a+(t.est||0),0);
  const over=loadMin>work,noEst=pend.filter(t=>!t.est).length;
  const dem=tasks.filter(t=>t.type==='demanda').length,urg=tasks.filter(t=>t.prio==='urgent').length;
  const now=pend[0];

  let h=bannerHTML()+`<div class="stats">
    <div class="card stat progress-card"><div class="lbl">✨ Seu progresso de hoje</div><div class="val">${done.length}/${total} <span class="muted" style="font-size:14px">(${pct}%)</span></div><div class="bar"><i style="width:${pct}%"></i></div><div class="progress-message"><span class="progress-emoji">${pct===100&&total?"🏆":pct>=70?"🌟":pct>=35?"💪":"🌱"}</span>${total===0?"Comece com uma pequena tarefa. Cada passo conta!":pct===100?"Dia concluído! Excelente trabalho — você fez acontecer.":pct>=70?"Você está quase lá! Continue nesse ritmo.":pct>=35?"Bom avanço! Cada tarefa concluída libera espaço para o que vem depois.":"Progresso é movimento. Escolha a próxima tarefa e avance um passo."}</div></div>
    <div class="card stat"><div class="lbl">Carga estimada × jornada de ${fmtMin(work)}</div><div class="val">${fmtMin(loadMin)} <span class="muted" style="font-size:14px">faltam ${fmtMin(pendMin)}</span></div>
      <div class="bar ${over?'over':''}"><i style="width:${Math.min(100,loadMin/work*100)}%"></i></div>
      ${over?`<div class="warn">⚠ ${fmtMin(loadMin-work)} acima da jornada: adie ou delegue tarefas de baixa prioridade.</div>`:''}
      ${noEst?`<div class="muted" style="font-size:12.5px;margin-top:4px">${noEst} pendente(s) sem estimativa</div>`:''}</div>
    <div class="card stat"><div class="lbl">Imprevistos / urgentes</div><div class="val">${dem} <span class="muted" style="font-size:14px">/ ${urg} urgentes</span></div><div class="muted" style="font-size:12.5px">Mede o quanto o dia foi “invadido”.</div></div>
  </div>`;

  if(now){
    const run=!!now.runningSince,sn=stat(now,cur);
    h+=`<div class="card focus" style="border-left-color:var(--${now.prio==='urgent'?'urgent':now.prio==='low'?'low':'normal'})">
      <div class="t"><div class="k">${run?'Em andamento':'Próxima ação'}${sn.late?' · ⏰ atrasada '+fmtMin(sn.late):''}</div><div class="n">${now.prio==='urgent'?'🔴 ':''}${esc(now.title)}</div>
        <div class="muted" style="font-size:13px">${esc((CATS[now.cat]||CATS.outros).n)}${now.est?' · estimado '+fmtMin(now.est):''}${now.time?' · '+now.time:''}</div>
        ${sn.over?`<div class="warn" data-over="${now.id}">⚠ ${fmtClock(sn.over)} acima do previsto</div>`:''}</div>
      <div class="clock${sn.over?' hot':''}" data-tick="${now.id}">${fmtClock(elapsed(now))}</div>
      <button class="btn primary" data-act="timer" data-id="${now.id}">${run?'⏸ Pausar':'▶ Iniciar'}</button>
      <button class="btn" data-act="done" data-id="${now.id}">✓ Concluir</button></div>`;
  }

  h+=`<h2 class="sec">A fazer (${pend.length})</h2>`;
  if(pend.length)h+=pend.map(rowHTML).join('');
  else h+=`<div class="empty">${total?'🎉 Tudo concluído por hoje!':'Nenhuma tarefa neste dia. Adicione acima'+(S.routines.length?'.':' ou crie suas <b>rotinas</b> em 🔁.')}</div>`;

  if(done.length)h+=`<details class="card" data-k="done" style="padding:8px 14px"><summary>Concluídas (${done.length})</summary><div style="margin-top:10px">${done.map(rowHTML).join('')}</div></details>`;

  // fechamento do dia
  const byCat={};tasks.forEach(t=>{const o=byCat[t.cat]||(byCat[t.cat]={est:0,sp:0,n:0,d:0});o.est+=t.est||0;o.sp+=elapsed(t);o.n++;if(t.done)o.d++});
  const maxv=Math.max(1,...Object.values(byCat).map(o=>Math.max(o.est,o.sp/60)));
  const carryN=tasks.filter(t=>!t.done&&t.type!=='rotina').length;
  h+=`<details class="card" data-k="review"><summary>📊 Revisão e fechamento do dia</summary>
    <p class="muted" style="margin:10px 0 4px">Estimado × realizado por categoria (use ▶ nas tarefas para medir o tempo real).</p>
    ${Object.keys(byCat).length?Object.keys(byCat).map(k=>{const o=byCat[k],c=CATS[k]||CATS.outros;
      return `<div class="cat-row"><span style="color:${c.c};font-weight:600">${esc(c.n)}</span>
        <div><div class="bar" title="Estimado"><i style="width:${o.est/maxv*100}%;background:${c.c}55"></i></div><div class="bar" style="margin-top:3px" title="Realizado"><i style="width:${Math.min(100,o.sp/60/maxv*100)}%;background:${c.c}"></i></div></div>
        <span class="muted">est. ${fmtMin(o.est)} · real ${fmtMin(o.sp/60)} · ${o.d}/${o.n} feitas</span></div>`}).join(''):'<div class="muted">Sem dados ainda.</div>'}
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <button class="btn" data-act="carry" ${carryN?'':'disabled'}>➡ Adiar tarefas… (${carryN} pendente${carryN===1?'':'s'})</button>
      <span class="muted" style="font-size:12.5px">Rotinas não são levadas: elas reaparecem sozinhas.</span></div></details>`;

  const openSt={};document.querySelectorAll('#view details').forEach(d=>openSt[d.dataset.k]=d.open);
  $('#view').innerHTML=h;
  document.querySelectorAll('#view details').forEach(d=>{if(openSt[d.dataset.k])d.open=true});
  if(cur===todayKey()&&lastDay===cur&&lastPend>0&&pend.length===0&&total>0)celebrate();
  lastPend=pend.length;lastDay=cur;
  lastSig=alertSig();
  updateMood();
  tickTitle();
  sweepNotifs();
}

let lastToday=todayKey(),lastSig='',sweepN=0;
function tick(){
  const tk=todayKey();
  if(tk!==lastToday){if(cur===lastToday)cur=tk;lastToday=tk;render()}
  document.querySelectorAll('[data-tick]').forEach(el=>{
    const f=findTask(el.dataset.tick);if(!f)return;
    const s=fmtClock(elapsed(f.t));el.textContent=el.classList.contains('spent')?'⏳ '+s:s;
  });
  document.querySelectorAll('[data-over]').forEach(el=>{
    const f=findTask(el.dataset.over);if(!f)return;
    const ov=elapsed(f.t)-(f.t.est||0)*60;if(ov>0)el.textContent='⚠ '+fmtClock(ov)+' acima do previsto';
  });
  checkNotifs();
  if(++sweepN%5===0)sweepNotifs();
  if(alertSig()!==lastSig){
    const a=document.activeElement;
    if(!(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&a.closest('#view')))render();
  }
  tickTitle();
}
function tickTitle(){
  const r=runningTask();
  if(r){const ov=r.est?elapsed(r)-r.est*60:0;document.title=(ov>0?`⚠ +${fmtClock(ov)} · `:`▶ ${fmtClock(elapsed(r))} · `)+r.title;return}
  const n=alerts().filter(x=>x.st.late||x.st.prev).length;
  document.title=n?`⏰ ${n} atrasada${n>1?'s':''} · Meu Dia`:'Meu Dia';
}
(function startTimer(){
  if(CAPTURE_ONLY)return;
  let fb=false;const fallback=()=>{if(!fb){fb=true;setInterval(tick,1000)}};
  try{
    const w=new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(1)},1000)'],{type:'text/javascript'})));
    w.onmessage=tick;w.onerror=fallback;
  }catch(e){fallback()}
})();
