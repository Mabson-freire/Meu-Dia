/* ---------- Render ---------- */
/* ---------- Relógio e atrasos ---------- */
function hmToMin(s){const m=/^(\d{1,2}):(\d{2})$/.exec(s||'');return m?(+m[1])*60+(+m[2]):null}
function nowMin(){const d=new Date();return d.getHours()*60+d.getMinutes()}
function stat(t,k){
  const r={late:0,soonIn:null,over:0,prev:false};
  if(t.done)return r;
  const tk=todayKey(),started=t.spent>0||!!t.runningSince;
  if(k<tk)r.prev=true;
  else if(k===tk&&!started&&t.time){
    const d=nowMin()-hmToMin(t.time);
    if(d>0)r.late=d;else if(d>=-15)r.soonIn=-d;
  }
  if(started&&t.est){const ov=elapsed(t)-t.est*60;if(ov>0)r.over=ov}
  return r;
}
function alerts(){
  const tk=todayKey(),from=shift(tk,-7),out=[];
  day(tk);
  for(const k in S.days){
    if(k>tk||k<from)continue;
    S.days[k].tasks.forEach(t=>{const st=stat(t,k);if(st.late||st.over||st.prev)out.push({t,k,st})});
  }
  const w=x=>x.st.over?0:x.st.late?1:2;
  return out.sort((a,b)=>w(a)-w(b)||(a.k<b.k?-1:a.k>b.k?1:0)||(b.st.late-a.st.late));
}
function alertSig(){
  const tk=todayKey(),from=shift(tk,-7),p=[];
  for(const k in S.days){
    if(k>tk||k<from)continue;
    S.days[k].tasks.forEach(t=>{const st=stat(t,k);
      if(st.late||st.over||st.prev||st.soonIn!==null)p.push(t.id+(st.late?'L'+st.late:'')+(st.over?'O':'')+(st.prev?'P':'')+(st.soonIn!==null?'S'+st.soonIn:''))});
  }
  return p.sort().join('|');
}
