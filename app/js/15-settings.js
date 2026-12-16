/* ---------- Configurações / backup ---------- */
let catEditing=null;
function renderCatManage(){ $('#catManage').innerHTML=Object.keys(CATS).map(k=>{
  if(k===catEditing)return `<div class="setrow"><input type="color" id="catEdColor" value="${esc(CATS[k].c)}" style="width:34px;height:30px;padding:0;border:0;background:none"><input id="catEdName" value="${esc(CATS[k].n)}" maxlength="40" style="flex:1;min-width:0"><button type="button" class="btn sm primary" data-cat-save="${k}">Salvar</button><button type="button" class="btn sm" data-cat-cancel>Cancelar</button></div>`;
  return `<div class="setrow"><span style="width:12px;height:12px;border-radius:50%;background:${CATS[k].c}"></span><span style="flex:1">${esc(CATS[k].n)}</span><button type="button" class="btn sm" data-cat-edit="${k}">Editar</button><button type="button" class="btn sm" data-cat-del="${k}" ${Object.keys(CATS).length<=1?'disabled':''}>Excluir</button></div>`}).join(''); }
function saveCatEdit(k){
  const n=$('#catEdName').value.trim();if(!n)return toast('Informe o nome da categoria');
  if(Object.keys(CATS).some(x=>x!==k&&norm(CATS[x].n)===norm(n)))return toast('Já existe uma categoria com esse nome');
  CATS[k]={n,c:$('#catEdColor').value};S.settings.cats=CATS;catEditing=null;
  fillCats($('#fCat'));fillCats($('#rCat'));save();renderCatManage();render();toast('Categoria atualizada');
}
$('#catManage').addEventListener('click',e=>{
  const ed=e.target.closest('[data-cat-edit]');if(ed){catEditing=ed.dataset.catEdit;renderCatManage();const i=$('#catEdName');i.focus();i.select();return}
  if(e.target.closest('[data-cat-cancel]')){catEditing=null;renderCatManage();return}
  const sv=e.target.closest('[data-cat-save]');if(sv){saveCatEdit(sv.dataset.catSave);return}
  const b=e.target.closest('[data-cat-del]');if(!b)return;const k=b.dataset.catDel;if(!confirm('Excluir esta categoria? As tarefas existentes serão movidas para Outras.'))return;Object.keys(S.days).forEach(d=>S.days[d].tasks.forEach(t=>{if(t.cat===k)t.cat='outros'}));S.routines.forEach(r=>{if(r.cat===k)r.cat='outros'});delete CATS[k];S.settings.cats=CATS;fillCats($('#fCat'));fillCats($('#rCat'));save();renderCatManage();render();});
$('#catManage').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='catEdName'){e.preventDefault();saveCatEdit(catEditing)}if(e.key==='Escape'&&catEditing){e.stopPropagation();e.preventDefault();catEditing=null;renderCatManage()}});
$('#bCatAdd').onclick=()=>{const name=$('#newCatName').value.trim();if(!name)return toast('Informe o nome da categoria');let key=norm(name).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');if(!key||CATS[key])return toast('Já existe uma categoria com esse nome');CATS[key]={n:name,c:$('#newCatColor').value};S.settings.cats=CATS;fillCats($('#fCat'));fillCats($('#rCat'));$('#newCatName').value='';save();renderCatManage();toast('Categoria adicionada');};
$('#bSet').onclick=()=>{
  const st=S.settings;$('#sWork').value=(st.work||480)/60;
  $('#sTheme').value=st.theme||'dark';catEditing=null;renderCatManage();$('#sSound').checked=!!st.sound;$('#sVol').value=st.vol;$('#sRemind').value=String(st.remind);$('#sSys').checked=!!st.sys;
  $('#dSet').showModal();
};
// prévia imediata do tema; se fechar sem salvar, volta ao tema salvo
$('#sTheme').onchange=()=>{document.body.dataset.theme=$('#sTheme').value};
$('#dSet').addEventListener('close',()=>{document.body.dataset.theme=S.settings.theme||'dark'});
$('#sSave').onclick=()=>{
  const h=parseFloat($('#sWork').value),st=S.settings;
  if(h>0&&h<=16)st.work=Math.round(h*60);
  st.theme=$('#sTheme').value;document.body.dataset.theme=st.theme;st.cats=CATS;st.sound=$('#sSound').checked;st.vol=+$('#sVol').value;st.remind=+$('#sRemind').value;st.sys=$('#sSys').checked;
  $('#fRem').value=String(st.remind);updSnd();
  if(st.sys){st.nbarOff=false;if(notifState()==='default')askNotif()}
  updNbar();
  save();render();$('#dSet').close();
};
$('#bTestSys').onclick=testSys;
$('#bMicDiag').onclick=()=>{$('#dSet').close();openMicDiag('')};
document.querySelectorAll('[data-snd]').forEach(b=>b.onclick=()=>{S.settings.vol=+$('#sVol').value||S.settings.vol;play(b.dataset.snd,true)});
$('#bExp').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(Object.assign({},S,{app:APP_VERSION,exportedAt:new Date().toISOString()}),null,1)],{type:'application/json'}));
  a.download='meu-dia-backup-'+todayKey()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('#bImp').onclick=()=>$('#fImp').click();
$('#fImp').onchange=e=>{
  const f=e.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);if(!d.days||!d.routines)throw 0;if((d.schema||1)>DATA_SCHEMA){toast('Este backup é de uma versão mais nova do Meu Dia. Atualize o app para importar.');return}delete d.app;delete d.exportedAt;if(!confirm('Importar vai substituir os dados atuais. Continuar?'))return;S=normS(d);save();render();$('#dSet').close();toast('Dados importados')}catch(x){toast('Arquivo inválido')}};
  r.readAsText(f);e.target.value='';
};
$('#bClr').onclick=()=>{if(confirm('Apagar TODAS as tarefas e rotinas? Isso não pode ser desfeito.')){S=normS({routines:[],days:{},settings:{}});save();render();$('#dSet').close()}};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
