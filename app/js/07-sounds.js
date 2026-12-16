/* ---------- Sons (gerados no navegador, sem arquivos) ---------- */
let AC=null;
function ac(){
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}
  if(AC.state==='suspended')AC.resume().catch(()=>{});
  return AC;
}
function tone(f,t0,dur,type,vol){
  const c=ac();if(!c)return;
  const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+t0;
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime((vol||.25)*S.settings.vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.05);
}
const SND={
  remind:()=>{tone(784,0,.2,'sine',.3);tone(1047,.17,.38,'sine',.3)},
  late:()=>{[0,.22,.44].forEach(d=>tone(880,d,.14,'square',.16))},
  over:()=>{[740,622,523,415].forEach((f,i)=>tone(f,i*.2,.22,'sawtooth',.16))},
  done:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,i*.07,.14,'triangle',.3))},
  win:()=>{[[523,0,.12],[523,.13,.12],[523,.26,.12],[659,.4,.2],[784,.62,.12],[659,.76,.12],[784,.9,.12],[1047,1.05,.6]].forEach(([f,t,d])=>{tone(f,t,d,'square',.12);tone(f,t,d,'triangle',.25)})},
  on:()=>{tone(660,0,.08,'sine',.25);tone(990,.07,.1,'sine',.25)},
  off:()=>{tone(990,0,.08,'sine',.2);tone(660,.07,.1,'sine',.2)}
};
function play(n,force){if(!force&&!S.settings.sound)return;try{SND[n]&&SND[n]()}catch(e){}}
function updSnd(){const b=$('#bSnd');b.textContent=S.settings.sound?'🔊':'🔇';b.title=S.settings.sound?'Sons ligados (clique para desligar)':'Sons desligados (clique para ligar)'}
$('#bSnd').onclick=()=>{S.settings.sound=!S.settings.sound;save();updSnd();if(S.settings.sound)play('on')};
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(S.settings.sound)ac()},{passive:true}));
