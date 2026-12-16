const KEY='meudia.v1';
const DEFAULT_CATS={estoque:{n:'Estoque',c:'#8e5be8'},operacao:{n:'Operação',c:'#e07a1f'},equipe:{n:'Equipe',c:'#d6409f'},compras:{n:'Compras/Fornecedores',c:'#b58a00'},reuniao:{n:'Reunião',c:'#8a5a3c'},outros:{n:'Outros',c:'#8a93a6'}};
let CATS=Object.assign({},DEFAULT_CATS);
const PRIO={urgent:'Urgente',normal:'Normal',low:'Baixa'};
const NEXTPRIO={normal:'urgent',urgent:'low',low:'normal'};
const DOW=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const pad=n=>String(n).padStart(2,'0');
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const dkey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const todayKey=()=>dkey(new Date());
function parseKey(k){const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)}
function shift(k,n){const d=parseKey(k);d.setDate(d.getDate()+n);return dkey(d)}
function fmtMin(m){m=Math.round(m);if(m<60)return m+'min';return Math.floor(m/60)+'h'+(m%60?pad(m%60):'')}
function fmtClock(s){s=Math.max(0,s|0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':':'')+pad(m)+':'+pad(x)}
function parseDur(str){
  str=String(str||'').trim().toLowerCase();if(!str)return 0;
  let m=str.match(/^(\d+)\s*h\s*(\d{1,2})?\s*(?:m|min)?$/);if(m)return (+m[1])*60+(+(m[2]||0));
  m=str.match(/^(\d+)\s*(?:m|min)?$/);if(m)return +m[1];
  return 0;
}
