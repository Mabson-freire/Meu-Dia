/* ---------- Entrada rápida ---------- */
const fold=s=>s.split('').map(c=>c.normalize('NFD')[0]).join('').toLowerCase();
const WDAY={domingo:0,segunda:1,terca:2,quarta:3,quinta:4,sexta:5,sabado:6};
const MONTHS={janeiro:0,fevereiro:1,marco:2,abril:3,maio:4,junho:5,julho:6,agosto:7,setembro:8,outubro:9,novembro:10,dezembro:11};
function parseQuick(txt,ig){
  ig=ig||{};
  let o=txt,f=fold(o);
  const spans=[];let prio=null,est=0,time='',cat=null,date='',remind=null;
  // marca o trecho como atalho e o apaga (trocando por espaços, para manter as posições)
  const take=m=>{
    const t=m[0],lead=t.length-t.replace(/^\s+/,'').length,trail=t.length-t.replace(/\s+$/,'').length;
    spans.push([m.index+lead,m.index+t.length-trail]);
    const b=m.index+t.length,blank=' '.repeat(t.length);
    o=o.slice(0,m.index)+blank+o.slice(b);f=f.slice(0,m.index)+blank+f.slice(b);
  };
  let m=f.match(/^\s*!{1,2}\s*/);if(m){prio='urgent';take(m)}

  // aviso antes: "avisar 10 min antes", "me lembre 1h antes"
  m=f.match(/(?:^|\s)(?:me\s+)?(?:avisar|avise|lembrar|lembre|alertar|alerte|notificar|notifique)(?:\s+me)?\s*(?:com\s+)?(\d{1,3})\s*(minutos?|min|m|horas?|h)\s+antes(?=\s|$|[.,;!?])/);
  if(m){remind=Math.min(720,(+m[1])*(m[2][0]==='h'?60:1));take(m)}

  // horário
  if(!ig.time){
    const hm=(h,mi,per)=>{h=+h;mi=+(mi||0);if(per==='tarde'||per==='noite'){if(h<12)h+=12}if(h>23||mi>59)return null;return pad(h)+':'+pad(mi)};
    const tryRe=(re,fn)=>{for(const mm of f.matchAll(re)){const r=fn(mm);if(r){time=r;take(mm);return true}}return false};
    tryRe(/(?:^|\s)(?:as|@)\s*(\d{1,2})(?::(\d{2})|h(\d{2})?)?(?:\s*(?:hs?|horas?))?(?:\s+da\s+(manha|tarde|noite))?(?=\s|$|[.,;!?])/g,mm=>{
      const seg=o.slice(mm.index,mm.index+mm[0].length).toLowerCase();
      const explicit=/[:h]|\bda\b/.test(mm[0])||mm[0].includes('@')||seg.includes('à');
      return explicit?hm(mm[1],mm[2]||mm[3],mm[4]):null;
    })
    ||tryRe(/(?:^|\s)(\d{1,2}):(\d{2})(?:\s+da\s+(manha|tarde|noite))?(?=\s|$|[.,;!?])/g,mm=>hm(mm[1],mm[2],mm[3]))
    ||tryRe(/(?:^|\s)meio[\s-]?dia(?=\s|$|[.,;!?])/g,()=>'12:00')
    // período do dia: manhã 10:00, tarde 15:00, noite 18:00
    ||tryRe(/(?:^|\s)(?:(?:de|da|na|no|pela|pelo|a|em)\s+)?(manha|tarde|noite)(?=\s|$|[.,;!?])/g,mm=>({manha:'10:00',tarde:'15:00',noite:'18:00'}[mm[1]]));
  }

  // data
  if(!ig.date){
    const base=parseKey(todayKey());
    const off=n=>{const d=new Date(base);d.setDate(d.getDate()+n);return d};
    const pats=[
      [/(?:^|\s)depois de amanha(?=\s|$|[.,;!?])/,()=>off(2)],
      [/(?:^|\s)amanha(?=\s|$|[.,;!?])/,()=>off(1)],
      [/(?:^|\s)hoje(?=\s|$|[.,;!?])/,()=>off(0)],
      [/(?:^|\s)(?:em|daqui a)\s+(\d{1,3})\s+dias?(?=\s|$|[.,;!?])/,x=>off(+x[1])],
      [/(?:^|\s)(?:semana que vem|proxima semana)(?=\s|$|[.,;!?])/,()=>off(((1-base.getDay()+7)%7)||7)],
      [/(?:^|\s)(?:no\s+)?(?:dia\s+)?(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+(\d{4}))?(?=\s|$|[.,;!?])/,x=>{
        const dd=+x[1],mo=MONTHS[x[2]];if(dd<1||dd>31)return null;
        const y0=x[3]?+x[3]:base.getFullYear();let d=new Date(y0,mo,dd);if(d.getMonth()!==mo)return null;
        if(!x[3]&&d<base)d=new Date(y0+1,mo,dd);return d}],
      [/(?:^|\s)(?:(?:no\s+)?dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s|$|[.,;!?])/,x=>{
        const dd=+x[1],mo=+x[2];if(dd<1||dd>31||mo<1||mo>12)return null;
        const y0=x[3]?(x[3].length===2?2000+ +x[3]:+x[3]):base.getFullYear();
        let d=new Date(y0,mo-1,dd);if(d.getMonth()!==mo-1)return null;
        if(!x[3]&&d<base)d=new Date(y0+1,mo-1,dd);return d}],
      [/(?:^|\s)(?:(?:na|no|nesta|neste|esta|este|proxima|proximo)\s+)?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?(?=\s|$|[.,;!?])/,x=>off(((WDAY[x[1]]-base.getDay()+7)%7)||7)],
      [/(?:^|\s)(?:no\s+)?dia\s+(\d{1,2})(?=\s|$|[.,;!?])/,x=>{
        const dd=+x[1];if(dd<1||dd>31)return null;
        const y=base.getFullYear(),mo=base.getMonth();
        let d=new Date(y,mo,dd);if(d<base)d=new Date(y,mo+1,dd);
        return d.getDate()===dd?d:null}]
    ];
    for(const [re,fn] of pats){const x=f.match(re);if(x){const d=fn(x);if(d){date=dkey(d);take(x);break}}}
  }

  // categoria e duração
  m=o.match(/(^|\s)#(\p{L}+)(?=\s|$)/u);
  if(m){const n=norm(m[2]);const k=Object.keys(CATS).find(k=>k.startsWith(n)||norm(CATS[k].n).startsWith(n));if(k){cat=k;take(m)}}
  m=o.match(/(^|\s)(?:(\d+)h(?:(\d{1,2})(?:m|min)?)?|(\d+)\s?(?:m|min))(?=\s|$)/i);
  if(m){est=(+(m[2]||0))*60+(+(m[3]||0))+(+(m[4]||0));take(m)}

  // palavras soltas no fim ("para amanhã", "de hoje") também saem do título
  if(date||time){
    let r;
    while((r=/(\s+)(para|pra|em|no|na|ate|até|de|do|da|as|às|a|o|e|dia)(\s*)$/i.exec(o))){
      const a=r.index+r[1].length,b=a+r[2].length;
      spans.push([a,b]);o=o.slice(0,a)+' '.repeat(b-a)+o.slice(b);
    }
  }
  return {title:o.replace(/\s+/g,' ').trim(),prio,est,time,cat,date,remind,spans};
}
function relLabel(k){
  const t=todayKey(),dt=parseKey(k).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'}).replace('.','');
  return k===t?'hoje · '+dt:k===shift(t,1)?'amanhã · '+dt:dt;
}
let ig={date:false,time:false};
function syncHL(){$('#qhl').scrollLeft=$('#q').scrollLeft}
function renderPreview(){
  const q=$('#q'),box=$('#parsed'),raw=q.value;
  if(!raw.trim()){ig={date:false,time:false};box.innerHTML='';$('#qhl').innerHTML=esc(raw);return}
  const p=parseQuick(raw,ig),full=parseQuick(raw),ch=[];
  let html='',pos=0;
  p.spans.slice().sort((a,b)=>a[0]-b[0]).forEach(([a,b])=>{if(a<pos)return;html+=esc(raw.slice(pos,a))+'<mark>'+esc(raw.slice(a,b))+'</mark>';pos=b});
  $('#qhl').innerHTML=html+esc(raw.slice(pos));
  syncHL();requestAnimationFrame(syncHL);
  if(p.prio==='urgent')ch.push({t:'🔴 Urgente'});
  if(p.cat)ch.push({t:'🏷 '+CATS[p.cat].n});
  if(p.est)ch.push({t:'⏱ '+fmtMin(p.est)});
  if(p.date)ch.push({t:'📅 '+relLabel(p.date),k:'date'});else if(ig.date&&full.date)ch.push({t:'📅 '+relLabel(full.date),k:'date',off:1});
  if(p.time)ch.push({t:'🕑 '+p.time,k:'time'});else if(ig.time&&full.time)ch.push({t:'🕑 '+full.time,k:'time',off:1});
  const rm=p.remind!=null?p.remind:+$('#fRem').value;
  if(rm>0&&(p.time||p.remind!=null))ch.push({t:'🔔 avisar '+fmtMin(rm)+' antes'+(p.time?'':' (falta o horário)')});
  box.innerHTML=ch.map(c=>`<span class="pv${c.off?' off':''}">${esc(c.t)}${c.k?`<button type="button" data-ig="${c.k}" title="${c.off?'Reativar':'Ignorar'} este reconhecimento">${c.off?'↺':'✕'}</button>`:''}</span>`).join('');
}
['keyup','click','mouseup','focus','scroll','select'].forEach(ev=>$('#q').addEventListener(ev,syncHL));
$('#q').addEventListener('input',renderPreview);
$('#parsed').addEventListener('click',e=>{const b=e.target.closest('[data-ig]');if(!b)return;ig[b.dataset.ig]=!ig[b.dataset.ig];renderPreview();$('#q').focus()});

function addTask(){
  const inp=$('#q'),raw=inp.value.trim();if(!raw)return;
  if(listening||rec||voiceBusy)voiceStopNow();
  const p=parseQuick(raw,ig);if(!p.title){toast('Escreva o título da tarefa');return}
  const target=p.date||cur,future=target>todayKey();
  const t=mk({title:p.title,detail:$('#newDetail').value.trim(),prio:p.prio||$('#fPrio').value,cat:p.cat||$('#fCat').value,est:p.est,time:p.time,remind:p.remind!=null?p.remind:+$('#fRem').value,type:future?'planejada':$('#fType').value});
  day(target).tasks.push(t);save();
  inp.value='';$('#newDetail').value='';$('#newDetail').hidden=true;$('#newDetailToggle').textContent='Adicionar detalhamento (opcional)';$('#newDetailToggle').setAttribute('aria-expanded','false');ig={date:false,time:false};$('#fPrio').value='normal';
  if(t.remind>0&&t.time&&S.settings.sys&&notifState()==='default')askNotif();
  render();renderPreview();inp.focus();
  let msg=t.prio==='urgent'?'🔴 Urgente adicionada':'Tarefa adicionada';
  if(p.date&&target!==cur)msg+=' para '+relLabel(target);
  if(p.time)msg+=' às '+p.time;
  toast(msg);
}
