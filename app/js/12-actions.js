/* ---------- Ações ---------- */
$('#view').addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  const act=el.dataset.act,id=el.dataset.id;
  if(act==='carry')return carry();
  if(act==='goto'){go(el.dataset.day);return}
  const f=findTask(id);if(!f)return;const t=f.t;
  if(act==='detail'){editDetailId=t.id;detailDraft=t.detail||'';render();const ta=document.querySelector('[data-detail-ed="'+t.id+'"]');if(ta){ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}return}
  if(act==='detail-cancel'){editDetailId=null;render();return}
  if(act==='detail-save'){const ta=document.querySelector('[data-detail-ed="'+t.id+'"]');t.detail=ta?ta.value.trim():t.detail;editDetailId=null;save();render();toast('Detalhamento salvo');return}
  if(act==='done'){
    if(!t.done){stopT(t);t.done=true;t.doneAt=Date.now()}else{t.done=false;t.doneAt=null;t.n={}}
  }else if(act==='timer'){
    if(t.runningSince)stopT(t);else{stopAll();t.runningSince=Date.now()}
  }else if(act==='del'){
    if(!confirm('Excluir "'+t.title+'"?'))return;
    f.D.tasks=f.D.tasks.filter(x=>x!==t);
  }else if(act==='prio'){
    t.prio=NEXTPRIO[t.prio];
  }else if(act==='est'){
    const v=prompt('Tempo estimado (ex.: 30, 45m, 1h30):',t.est?fmtMin(t.est):'');
    if(v===null)return;t.est=parseDur(v);
  }else if(act==='remind'){
    const v=prompt('Avisar quantos minutos antes do horário? (0 = sem aviso)',t.remind||0);
    if(v===null)return;t.remind=Math.max(0,Math.min(720,parseInt(v,10)||0));
  }else if(act==='time'){
    const v=prompt('Horário (ex.: 14:30, 9h, 8) — deixe vazio para remover:',t.time||'');
    if(v===null)return;const m=v.trim().match(/^(\d{1,2})(?:[:h](\d{2})?)?$/);
    t.time=(m&&+m[1]<24&&+(m[2]||0)<60)?pad(+m[1])+':'+pad(+(m[2]||0)):'';
  }
  if(act==='time'||act==='est'||act==='remind')t.n={};
  save();const before=partyUntil;render();
  if(act==='done'&&t.done&&partyUntil===before)play('done');
});
$('#view').addEventListener('input',e=>{if(e.target.matches('[data-detail-ed]'))detailDraft=e.target.value});
$('#view').addEventListener('keydown',e=>{
  const ta=e.target.closest&&e.target.closest('[data-detail-ed]');if(!ta)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();editDetailId=null;render()}
  else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();const b=document.querySelector('[data-act="detail-save"]');if(b)b.click()}
});
$('#view').addEventListener('change',e=>{const box=e.target.closest('[data-detail]');if(!box)return;const f=findTask(box.dataset.detail);if(f){f.t.detail=box.value.trim();save()}});
$('#view').addEventListener('dblclick',e=>{
  const el=e.target.closest('[data-title]');if(!el)return;
  const f=findTask(el.dataset.title);if(!f)return;
  const inp=document.createElement('input');inp.value=f.t.title;el.replaceChildren(inp);inp.focus();inp.select();
  let fin=false;
  const commit=ok=>{if(fin)return;fin=true;const v=inp.value.trim();if(ok&&v){f.t.title=v;save()}render()};
  inp.addEventListener('keydown',ev=>{if(ev.key==='Enter')commit(true);if(ev.key==='Escape')commit(false)});
  inp.addEventListener('blur',()=>commit(true));
});
function carry(){
  const D=day(cur),mv=D.tasks.filter(t=>!t.done&&t.type!=='rotina');
  if(!mv.length)return toast('Nada para adiar');
  $('#cDate').min=shift(cur,1);$('#cDate').value=shift(cur,1);
  $('#cList').innerHTML=mv.map(t=>`<label class="carry-item"><input type="checkbox" value="${t.id}" checked><span class="t">${esc(t.title)}</span>${t.time?`<span class="muted" style="font-size:12.5px">${t.time}</span>`:''}<span class="b prio-${t.prio==='urgent'?'urgent':t.prio==='low'?'low':'normal'}">${PRIO[t.prio]||'Normal'}</span></label>`).join('');
  updCarry();$('#dCarry').showModal();
}
function updCarry(){const n=document.querySelectorAll('#cList input:checked').length;$('#cGo').textContent=n?`Adiar ${n} tarefa${n===1?'':'s'}`:'Adiar';$('#cGo').disabled=!n}
$('#cList').addEventListener('change',updCarry);
$('#cAll').onclick=()=>{document.querySelectorAll('#cList input').forEach(c=>c.checked=true);updCarry()};
$('#cNone').onclick=()=>{document.querySelectorAll('#cList input').forEach(c=>c.checked=false);updCarry()};
$('#cGo').onclick=()=>{
  const ids=[...document.querySelectorAll('#cList input:checked')].map(c=>c.value),nx=$('#cDate').value;
  if(!ids.length)return toast('Marque ao menos uma tarefa');
  if(!nx||nx<=cur)return toast('Escolha uma data depois deste dia');
  const D=day(cur),mv=D.tasks.filter(t=>ids.includes(t.id));
  mv.forEach(stopT);
  D.tasks=D.tasks.filter(t=>!mv.includes(t));
  const N=day(nx);mv.forEach(t=>{t.type='planejada';t.n={};N.tasks.push(t)});
  save();$('#dCarry').close();render();
  toast(`${mv.length} tarefa${mv.length===1?'':'s'} adiada${mv.length===1?'':'s'} para ${parseKey(nx).toLocaleDateString('pt-BR')}`);
};
