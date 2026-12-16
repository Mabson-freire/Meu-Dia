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
async function toggleVoice(){
  if(listening){voiceWant=false;clearTimeout(voiceTimer);try{rec.stop()}catch(e){}return}
  if(!SR){openMicDiag('Este navegador não tem reconhecimento de voz embutido (é o caso do Firefox). Use o Chrome, o Edge ou o Safari, ou o ditado do sistema descrito abaixo.');return}
  // testa o microfone antes: o erro fica específico e o navegador já pede a permissão
  if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
    try{
      const id=S.settings.micId;let st;
      try{st=await navigator.mediaDevices.getUserMedia({audio:id?{deviceId:{exact:id}}:true})}
      catch(e){if(id&&e.name==='OverconstrainedError'){S.settings.micId='';save();st=await navigator.mediaDevices.getUserMedia({audio:true})}else throw e}
      voiceTrack=st.getAudioTracks()[0]||null;
      if(!id)freeTrack();   // sem microfone escolhido: usa o padrão do sistema
    }catch(e){openMicDiag(micErrText(e));return}
  }
  startRec();
}
// Tempos do microfone: espera generosa para o usuário pensar/respirar no meio da frase
const VOICE_WAIT_FIRST=10000, VOICE_SILENCE=6000, VOICE_MAX=90000;
let voiceTimer=null,voiceWant=false,voiceAcc='',voiceStart=0,voiceSpoke=false;
function voiceArm(){clearTimeout(voiceTimer);voiceTimer=setTimeout(()=>{voiceWant=false;try{rec.stop()}catch(e){}},voiceSpoke?VOICE_SILENCE:VOICE_WAIT_FIRST)}
function startRec(){
  const q=$('#q'),base=q.value.trim();
  voiceWant=true;voiceAcc='';voiceStart=Date.now();voiceSpoke=false;
  const show=full=>{const v=voiceNorm(full);q.value=base&&v?base+' '+v:(base||v);renderPreview()};
  const spawn=first=>{
    rec=new SR();rec.lang='pt-BR';rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;
    let sessTxt='';
    rec.onstart=()=>{listening=true;$('#mic').classList.add('on');$('.qwrap').classList.add('listen');q.placeholder='Ouvindo… fale a tarefa (toque no microfone para parar)';if(first)play('on');voiceArm()};
    rec.onspeechstart=()=>{voiceSpoke=true;clearTimeout(voiceTimer)};
    rec.onresult=ev=>{
      voiceSpoke=true;sessTxt='';for(const r of ev.results)sessTxt+=r[0].transcript+' ';
      show((voiceAcc+' '+sessTxt).trim());voiceArm();
    };
    rec.onerror=ev=>{
      const e=ev.error;
      if(e==='no-speech'||e==='aborted')return;   // não é fatal: o tempo de espera decide
      voiceWant=false;
      if(e==='audio-capture')openMicDiag('O reconhecimento de voz não conseguiu capturar o áudio. Escolha o microfone certo abaixo e teste.');
      else if(e==='not-allowed'||e==='service-not-allowed')openMicDiag('O navegador não liberou o microfone para o reconhecimento de voz. Permita o acesso e tente de novo.');
      else if(e==='network')toast('A voz precisa de internet (o navegador envia o áudio para transcrição).');
      else toast('Não consegui ouvir ('+e+')');
    };
    rec.onend=()=>{
      // o navegador encerra sozinho após pausas: se o usuário não parou, continua ouvindo
      if(voiceWant&&Date.now()-voiceStart<VOICE_MAX){
        voiceAcc=(voiceAcc+' '+sessTxt).trim();
        try{spawn(false);return}catch(e){}
      }
      clearTimeout(voiceTimer);voiceWant=false;
      const was=listening;stopUI();freeTrack();if(was)play('off');q.focus();renderPreview();
    };
    try{rec.start(first&&voiceTrack?voiceTrack:undefined)}catch(e){try{rec.start()}catch(x){voiceWant=false;clearTimeout(voiceTimer);stopUI();freeTrack()}}
  };
  spawn(true);
}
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
