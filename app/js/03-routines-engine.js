/* ---------- Repetição de rotinas ---------- */
const dnum=k=>{const [y,m,d]=k.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5};
function routineOn(r,k){
  const f=r.freq||'weekly',d=parseKey(k);
  if(f==='weekly')return (r.days||[]).includes(d.getDay());
  const st=r.start||k,n=Math.max(1,+r.every||1);
  if(k<st)return false;
  if(f==='days')return (dnum(k)-dnum(st))%n===0;
  if(f==='weeks'){
    if(!(r.days||[]).includes(d.getDay()))return false;
    const wk=x=>Math.floor((dnum(x)+4)/7);   // semanas começando no domingo
    return (wk(k)-wk(st))%n===0;
  }
  if(f==='months'){
    const s=parseKey(st),mm=(d.getFullYear()-s.getFullYear())*12+d.getMonth()-s.getMonth();
    if(mm%n)return false;
    const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    return d.getDate()===Math.min(s.getDate(),last);
  }
  return false;
}
function routineDesc(r){
  const f=r.freq||'weekly',n=+r.every||1,dd=(r.days||[]).map(d=>DOW[d]).join(', ');
  const since=r.start?` (desde ${parseKey(r.start).toLocaleDateString('pt-BR')})`:'';
  if(f==='days')return (n===1?'todo dia':`a cada ${n} dias`)+since;
  if(f==='weeks')return (n===1?'toda semana':`a cada ${n} semanas`)+' · '+dd+since;
  if(f==='months')return (n===1?'todo mês':`a cada ${n} meses`)+`, dia ${parseKey(r.start).getDate()}`+since;
  return dd;
}
