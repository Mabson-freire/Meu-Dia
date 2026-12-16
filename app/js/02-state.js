/* ---------- Estado ---------- */
const DEFSET={work:480,remind:10,sound:true,vol:.7,sys:true,micId:'',nbarOff:false,theme:'dark',cats:null};
function normS(x){x.settings=Object.assign({},DEFSET,x.settings||{});CATS=Object.assign({},DEFAULT_CATS,x.settings.cats||{});if(!x.settings.v2){x.settings.sys=true;x.settings.v2=1}return x}
let S=load();
function load(){
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.days)return normS(Object.assign({routines:[],settings:{}},s))}catch(e){}
  return normS({routines:[],days:{},settings:{}});
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Não consegui salvar neste navegador')}}
let cur=todayKey();

function mk(o){return Object.assign({id:uid(),title:'',prio:'normal',cat:'outros',est:0,time:'',remind:0,n:{},type:'planejada',done:false,doneAt:null,spent:0,runningSince:null,order:Date.now()+Math.random(),createdAt:Date.now()},o)}
function day(k){
  if(!S.days[k])S.days[k]={tasks:[],generated:false};
  ensureRoutines(k);return S.days[k];
}
function ensureRoutines(k){
  const D=S.days[k];if(D.generated||k<todayKey())return;
  D.generated=true;const wd=parseKey(k).getDay();
  S.routines.forEach(r=>{
    if(routineOn(r,k)&&!D.tasks.some(t=>t.routineId===r.id))
      D.tasks.push(mk({title:r.title,detail:r.detail||'',cat:r.cat,est:r.est,time:r.time,remind:r.remind||0,prio:r.prio||'normal',type:'rotina',routineId:r.id,order:(r.time?+r.time.replace(':',''):9999)}));
  });
  save();
}
