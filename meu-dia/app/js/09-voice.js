/* ---------- Entrada por voz ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,listening=false;
function voiceNorm(txt){
  let t=' '+txt.trim()+' ',urg=false;
  t=t.replace(/\b(\d+)\s*minutos?\b/gi,'$1m').replace(/\bmeia hora\b/gi,'30m');
  t=t.replace(/\b(?:com\s+)?(?:prioridade\s+)?urgente\b/gi,()=>{urg=true;return ' '});
  t=t.replace(/\bcategoria\s+(\p{L}+)/giu,'#$1').replace(/\s+/g,' ').trim();
  if(urg)t='! '+t;
  return t.replace(/^(!\s*)?(\S)/,(a,b,c)=>(b||'')+c.toUpperCase());
}
function stopUI(){listening=false;$('#mic').classList.remove('on');$('.qwrap').classList.remove('listen');$('#q').placeholder='Ex.: Separar material de instalação amanhã às 10:00'}
function micErrText(e){
  const n=(e&&e.name)||'';
  if(n==='NotFoundError'||n==='DevicesNotFoundError')return 'O navegador não detectou nenhum microfone neste computador.';
  if(n==='NotAllowedError'||n==='SecurityError'||n==='PermissionDeniedError')return 'O acesso ao microfone foi bloqueado (pelo navegador ou pelo sistema).';
  if(n==='NotReadableError'||n==='TrackStartError'||n==='AbortError')return 'Não foi possível abrir o microfone: outro programa pode estar usando, ou ele está desativado no sistema.';
  if(n==='OverconstrainedError')return 'O microfone escolhido não está mais disponível. Escolha outro abaixo.';
  return 'Não consegui acessar o microfone ('+(n||'erro desconhecido')+').';
}
let voiceTrack=null;
function freeTrack(){if(voiceTrack){try{voiceTrack.stop()}catch(e){}voiceTrack=null}}
// ---- Controle do microfone ----
// Regras para nunca ficar "preso" ligado:
//  - voiceSid identifica a sessão atual; eventos atrasados de sessões antigas são ignorados;
//  - voiceStopNow() encerra tudo na hora (sem esperar o navegador avisar) e libera o microfone;
//  - um clique durante a abertura do microfone cancela a abertura (voiceBusy).
const VOICE_WAIT_FIRST=10000, VOICE_SILENCE=6000, VOICE_MAX=90000;
let voiceSid=0,voiceBusy=false,voiceTimer=null,voiceKill=0,voiceMaxT=0,voiceWant=false,voiceAcc='',voiceStart=0,voiceSpoke=false;
function voiceDetach(r){if(r)r.onstart=r.onspeechstart=r.onresult=r.onerror=r.onend=null}
function voiceStopNow(){
  voiceSid++;voiceBusy=false;voiceWant=false;
  clearTimeout(voiceTimer);clearTimeout(voiceKill);clearTimeout(voiceMaxT);
  const r=rec;rec=null;voiceDetach(r);
  if(r){try{r.abort()}catch(e){}try{r.stop()}catch(e){}}
  const was=listening;stopUI();freeTrack();if(was)play('off');
  renderPreview();
  if(!document.querySelector('dialog[open]'))$('#q').focus();
}
// parada "educada" (fim por silêncio): pede o fim ao navegador e, se ele não responder, força
function voiceSoftStop(){
  voiceWant=false;clearTimeout(voiceTimer);
  try{if(rec)rec.stop()}catch(e){}
  clearTimeout(voiceKill);voiceKill=setTimeout(voiceStopNow,1500);
}
function voiceArm(){clearTimeout(voiceTimer);voiceTimer=setTimeout(voiceSoftStop,voiceSpoke?VOICE_SILENCE:VOICE_WAIT_FIRST)}
async function toggleVoice(){
  if(listening||voiceBusy||rec){voiceStopNow();return}
  if(!SR){openMicDiag('Este navegador não tem reconhecimento de voz embutido (é o caso do Firefox). Use o Chrome, o Edge ou o Safari, ou o ditado do sistema descrito abaixo.');return}
  const sid=++voiceSid;voiceBusy=true;
  // testa o microfone antes: o erro fica específico e o navegador já pede a permissão
  if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
    const id=S.settings.micId;let st;
    try{
      try{st=await navigator.mediaDevices.getUserMedia({audio:id?{deviceId:{exact:id}}:true})}
      catch(e){if(id&&e.name==='OverconstrainedError'){S.settings.micId='';save();st=await navigator.mediaDevices.getUserMedia({audio:true})}else throw e}
    }catch(e){if(sid===voiceSid){voiceBusy=false;openMicDiag(micErrText(e))}return}
    if(sid!==voiceSid){st.getTracks().forEach(t=>{try{t.stop()}catch(e){}});return}   // cancelado durante a espera
    voiceTrack=st.getAudioTracks()[0]||null;
    if(!id)freeTrack();   // sem microfone escolhido: usa o padrão do sistema
  }
  voiceBusy=false;
  startRec(sid);
}
function startRec(sid){
  const q=$('#q'),base=q.value.trim();
  voiceWant=true;voiceAcc='';voiceStart=Date.now();voiceSpoke=false;
  clearTimeout(voiceMaxT);voiceMaxT=setTimeout(voiceSoftStop,VOICE_MAX);
  const show=full=>{const v=voiceNorm(full);q.value=base&&v?base+' '+v:(base||v);renderPreview()};
  let quick=0;   // reinícios seguidos que acabaram em menos de meio segundo
  const spawn=first=>{
    if(sid!==voiceSid)return;
    voiceDetach(rec);
    const r=new SR();rec=r;
    r.lang='pt-BR';r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
    let sessTxt='',t0=Date.now();
    const live=()=>sid===voiceSid&&rec===r;
    r.onstart=()=>{if(!live())return;listening=true;$('#mic').classList.add('on');$('.qwrap').classList.add('listen');q.placeholder='Ouvindo… fale a tarefa (toque no microfone para parar)';if(first)play('on');voiceArm()};
    r.onspeechstart=()=>{if(!live())return;voiceSpoke=true;clearTimeout(voiceTimer)};
    r.onresult=ev=>{
      if(!live())return;
      voiceSpoke=true;sessTxt='';for(const x of ev.results)sessTxt+=x[0].transcript+' ';
      show((voiceAcc+' '+sessTxt).trim());voiceArm();
    };
    r.onerror=ev=>{
      if(!live())return;
      const e=ev.error;
      if(e==='no-speech'||e==='aborted')return;   // não é fatal: o tempo de espera decide
      voiceStopNow();
      if(e==='audio-capture')openMicDiag('O reconhecimento de voz não conseguiu capturar o áudio. Escolha o microfone certo abaixo e teste.');
      else if(e==='not-allowed'||e==='service-not-allowed')openMicDiag('O navegador não liberou o microfone para o reconhecimento de voz. Permita o acesso e tente de novo.');
      else if(e==='network')toast(DESKTOP?'A voz ainda não funciona no aplicativo de Windows. Use o ditado do Windows (Win+H) no campo de texto.':'A voz precisa de internet (o navegador envia o áudio para transcrição).');
      else toast('Não consegui ouvir ('+e+')');
    };
    r.onend=()=>{
      if(!live())return;
      // o navegador encerra sozinho após pausas: se o usuário não parou, continua ouvindo
      if(voiceWant&&Date.now()-voiceStart<VOICE_MAX){
        quick=Date.now()-t0<500?quick+1:0;
        if(quick>=3){voiceStopNow();toast('Não consegui manter o microfone ligado. Tente de novo.');return}
        voiceAcc=(voiceAcc+' '+sessTxt).trim();
        spawn(false);return;
      }
      voiceStopNow();
    };
    try{r.start(first&&voiceTrack?voiceTrack:undefined)}catch(e){try{r.start()}catch(x){voiceStopNow()}}
  };
  spawn(true);
}
// Esc sempre desliga o microfone
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(listening||voiceBusy||rec))voiceStopNow()});
/* diagnóstico do microfone */
let mStream=null,mAC=null,mRaf=0,mTimer=0;
function micStop(){
  cancelAnimationFrame(mRaf);clearTimeout(mTimer);
  if(mStream){mStream.getTracks().forEach(t=>t.stop());mStream=null}
  if(mAC){try{mAC.close()}catch(e){}mAC=null}
  $('#micLvl').style.width='0';
}
async function micFill(){
  let list=[];
  try{list=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId!=='communications')}catch(e){}
  const sel=$('#micSel');
  sel.innerHTML=`<option value="">Padrão do sistema</option>`+list.filter(d=>d.deviceId!=='default').map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||'Microfone '+(i+1))}</option>`).join('');
  sel.value=S.settings.micId&&[...sel.options].some(o=>o.value===S.settings.micId)?S.settings.micId:'';
  const proto=location.protocol==='file:'?'arquivo local':location.protocol.replace(':','');
  $('#micInfo').textContent=`${list.length?list.length+' entrada(s) de áudio encontrada(s).':'Nenhuma entrada de áudio encontrada.'} · Reconhecimento de voz: ${SR?'disponível':'indisponível neste navegador'} · Origem: ${proto}`;
  return list.length;
}
async function openMicDiag(msg){
  const d=$('#dMic');
  $('#micMsg').innerHTML=msg?`<span class="errc">⚠ ${esc(msg)}</span>`:'<span class="muted">Clique em "Testar" e fale: a barra deve se mexer.</span>';
  if(!d.open)d.showModal();
  micStop();await micFill();
}
async function micTest(){
  micStop();
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)){$('#micMsg').innerHTML='<span class="errc">⚠ Este navegador não permite acessar o microfone nesta página.</span>';return}
  const id=$('#micSel').value;
  try{
    mStream=await navigator.mediaDevices.getUserMedia({audio:id?{deviceId:{exact:id}}:true});
  }catch(e){$('#micMsg').innerHTML=`<span class="errc">⚠ ${esc(micErrText(e))}</span>`;await micFill();return}
  S.settings.micId=id;save();await micFill();
  $('#micMsg').innerHTML='<span class="okc">✓ Microfone aberto.</span> <span class="muted">Fale algo: a barra deve se mexer.</span>';
  try{
    mAC=new (window.AudioContext||window.webkitAudioContext)();
    const an=mAC.createAnalyser();an.fftSize=512;mAC.createMediaStreamSource(mStream).connect(an);
    const buf=new Uint8Array(an.fftSize);let peak=0;
    const loop=()=>{an.getByteTimeDomainData(buf);let m=0;for(const v of buf)m=Math.max(m,Math.abs(v-128));
      peak=Math.max(peak,m);$('#micLvl').style.width=Math.min(100,m/90*100)+'%';mRaf=requestAnimationFrame(loop)};
    loop();
    mTimer=setTimeout(()=>{
      $('#micMsg').innerHTML=peak>6?'<span class="okc">✓ O microfone está captando o seu som.</span> Pode fechar e usar o 🎤.':'<span class="errc">⚠ O microfone abriu, mas não captou som.</span> <span class="muted">Fale mais perto, aumente o volume de entrada no sistema ou escolha outro microfone.</span>';
      micStop();
    },6000);
  }catch(e){}
}
$('#micTest').onclick=micTest;
$('#micSel').onchange=()=>{S.settings.micId=$('#micSel').value;save();micStop()};
$('#dMic').addEventListener('close',micStop);
if(!SR){$('#mic').title='Voz indisponível neste navegador (use Chrome ou Edge)'}
$('#mic').addEventListener('click',toggleVoice);
