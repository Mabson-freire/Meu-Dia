const MOODS=[['Tudo em dia','var(--normal)'],['Pequeno atraso','#8fbf3a'],['Atrasando','var(--warn)'],['Atrasado','#e07a1f'],['Muito atrasado','#e5484d'],['Crítico','#c0262b']];
const PETC={D:'#232a3d',H:'#3a4262',A:'#35d0ff',W:'#ffffff',E:'#232a3d',M:'#232a3d',R:'#ff7a8a',K:'#ff9db0',S:'#6ec1ff',Y:'#ffe66d'};
const PETB=['#ffd75e','#ffd75e','#ffd75e','#ffc155','#ff9d5c','#ff6b6b'];
const HEART=['.XX.XX.','XXXXXXX','XXXXXXX','.XXXXX.','..XXX..','...X...'];
const HEART_SVG=HEART.map((r,y)=>[...r].map((c,x)=>c==='X'?`<rect x="${x}" y="${y}" width="1" height="1"/>`:'').join('')).join('');
function hpHTML(full){return '<span class="hpl">HP</span>'+[0,1,2,3,4].map(i=>`<svg viewBox="0 0 7 6" shape-rendering="crispEdges" class="${i<full?'hp-on':'hp-off'}">${HEART_SVG}</svg>`).join('')}

// Mascote gamer em pixel art (18x16): cabeça, fone com microfone e uma expressão por nível
function petSVG(lv){
  const W=18,Hh=16,g=Array.from({length:Hh},()=>Array(W).fill(''));
  const set=(x,y,c)=>{if(x>=0&&x<W&&y>=0&&y<Hh)g[y][x]=c};
  const rect=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)set(x+i,y+j,c)};
  const cells=(a,c)=>a.forEach(([x,y])=>set(x,y,c));
  const px=(x,y,c,w=1,h=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PETC[c]}"/>`;
  const pxs=(a,c)=>a.map(([x,y])=>px(x,y,c)).join('');
  const ell=(x,y,rx,ry)=>((x+.5-9)/rx)**2+((y+.5-8.5)/ry)**2<=1;
  // cabeça + contorno
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)if(ell(x,y,6.2,6))set(x,y,'B');
  const base=g.map(r=>r.slice());
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)if(base[y][x]==='B'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>!(base[y+dy]&&base[y+dy][x+dx])))set(x,y,'D');
  // fone: arco, conchas e microfone
  for(let y=0;y<=7;y++)for(let x=0;x<W;x++)if(ell(x,y,7.4,7.2)&&!ell(x,y,6.2,6)&&!g[y][x])set(x,y,'H');
  rect(1,6,2,5,'H');rect(15,6,2,5,'H');
  cells([[2,11],[3,12],[4,12]],'H');set(5,12,'A');
  // rosto
  if(lv<=1){rect(5,10,2,1,'K');rect(11,10,2,1,'K')}
  if(lv===0){rect(6,11,6,1,'M');rect(7,12,4,1,'M');rect(8,12,2,1,'R')}
  else if(lv===1){cells([[6,11],[11,11]],'M');rect(7,12,4,1,'M')}
  else if(lv===2){rect(7,12,4,1,'M')}
  else if(lv===3){cells([[5,6],[6,5],[7,5],[12,6],[11,5],[10,5]],'M');rect(7,11,4,1,'M');cells([[6,12],[11,12]],'M')}
  else if(lv===4){cells([[5,6],[6,5],[7,4],[12,6],[11,5],[10,4]],'M');rect(7,11,4,1,'M');cells([[6,12],[11,12]],'M')}
  else{rect(7,11,4,2,'M');rect(7,11,4,1,'W')}
  // olhos
  let eyes='';
  if(lv===0)eyes=pxs([[5,8],[6,7],[7,8],[10,8],[11,7],[12,8]],'E');
  else if(lv<=4)eyes=px(6,7,'E',2,2)+px(10,7,'E',2,2)+(lv<=3?px(6,7,'W')+px(10,7,'W'):'');
  else eyes=pxs([[5,6],[7,6],[6,7],[5,8],[7,8],[10,6],[12,6],[11,7],[10,8],[12,8]],'E');
  eyes=`<g class="${lv>=1&&lv<=4?'eyes':''}">${eyes}</g>`;
  // efeitos
  const star=(cx,cy,d)=>`<g class="tw" style="animation-delay:${d}s">${px(cx,cy-1,'Y')}${px(cx-1,cy,'Y',3)}${px(cx,cy+1,'Y')}</g>`;
  const drop=(x,y,d)=>`<g class="drop" style="animation-delay:${d}s">${px(x,y,'S',1,2)}</g>`;
  let fx='';
  if(lv===0)fx=star(1,2,0)+star(16,3,.7);
  else if(lv===1)fx=star(16,3,0);
  else if(lv===3)fx=drop(13,8,0);
  else if(lv===4)fx=drop(13,7,0)+drop(4,8,.8)+`<g class="tear">${px(6,9,'S')+px(11,9,'S')}</g>`;
  else if(lv===5)fx=drop(13,6,0)+drop(4,7,.5)+drop(9,5,1)+`<g class="steam">${px(3,1,'W',2)}${px(13,1,'W',2)}</g>`;
  // grade -> retângulos
  let body='';
  for(let y=0;y<Hh;y++){let x=0;while(x<W){const c=g[y][x];if(!c){x++;continue}let w=1;while(x+w<W&&g[y][x+w]===c)w++;body+=`<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c==='B'?PETB[lv]:PETC[c]}"/>`;x+=w}}
  return `<svg viewBox="0 0 18 16" shape-rendering="crispEdges" role="img" aria-label="${MOODS[lv][0]}"><g class="pb">${body}<g class="glow">${px(1,7,'A',1,3)}${px(16,7,'A',1,3)}</g>${eyes}${fx}</g></svg>`;
}
let lastPend=null,lastDay=null,partyUntil=0;
function celebrate(){
  partyUntil=Date.now()+5000;
  play('win');
  const old=$('#fx');if(old)old.remove();
  const fx=document.createElement('div');fx.id='fx';
  const cols=['#ffd75e','#ff6b6b','#35d0ff','#2f9e6b','#8e5be8','#ff9d5c','#ffffff'];
  let h='';
  for(let i=0;i<70;i++){
    const w=6+Math.random()*7;
    h+=`<i class="cf" style="left:${(Math.random()*100).toFixed(1)}%;width:${w.toFixed(0)}px;height:${(w*(.5+Math.random()*.9)).toFixed(0)}px;background:${cols[i%cols.length]};animation-duration:${(2.2+Math.random()*2).toFixed(2)}s;animation-delay:${(Math.random()*.9).toFixed(2)}s"></i>`;
  }
  h+='<div class="win"><i>🏆</i><b>DIA ZERADO!</b><span>Todas as pendências concluídas. Missão cumprida!</span></div>';
  fx.innerHTML=h;document.body.appendChild(fx);
  const end=()=>{fx.remove()};
  fx.querySelector('.win').addEventListener('click',end);
  setTimeout(end,5200);
  setTimeout(updateMood,5100);
}
let petLv=-1;
function updateMood(){
  const n=alerts().length,lv=Math.min(n,5),m=MOODS[lv],box=$('#mood');
  if(lv!==petLv){petLv=lv;box.className='pet lv'+lv;$('#petArt').innerHTML=petSVG(lv);$('#hp').innerHTML=hpHTML(5-lv)}
  const party=Date.now()<partyUntil;
  box.classList.toggle('party',party);
  $('#moodT').textContent=party?'Missão cumprida!':m[0];
  $('#moodS').textContent=n?`${n} demanda${n>1?'s':''} fora do prazo`:'Nenhuma demanda atrasada';
  box.style.borderColor=m[1];
}
function bannerHTML(){
  const A=alerts();if(!A.length)return '';
  const show=A.slice(0,6),more=A.length-show.length;
  const why=x=>{const p=[];
    if(x.st.over)p.push(`<span data-over="${x.t.id}" style="color:var(--urgent);font-weight:600">⚠ ${fmtClock(x.st.over)} acima do previsto</span> (estimado ${fmtMin(x.t.est)})`);
    if(x.st.late)p.push(`⏰ atrasada ${fmtMin(x.st.late)} · previsto ${x.t.time}`);
    if(x.st.prev)p.push(`📅 pendente de ${relLabel(x.k)}`);
    return p.join(' · ')};
  return `<div class="card alert"><div class="atitle">⏰ Atenção: ${A.length} ${A.length>1?'itens fora do prazo':'item fora do prazo'}</div>`
    +show.map(x=>`<div class="arow"><div class="atxt"><b>${esc(x.t.title)}</b><div class="muted" style="font-size:12.5px">${why(x)}</div></div>
      <div class="acts">${x.k!==cur?`<button class="btn sm" data-act="goto" data-day="${x.k}">Ver dia</button>`:''}<button class="ib go" data-act="timer" data-id="${x.t.id}" title="${x.t.runningSince?'Pausar':'Iniciar'}">${x.t.runningSince?'⏸':'▶'}</button><button class="ib" data-act="done" data-id="${x.t.id}" title="Concluir">✓</button></div></div>`).join('')
    +(more>0?`<div class="muted" style="font-size:12.5px;margin-top:6px">… e mais ${more}</div>`:'')+`</div>`;
}
