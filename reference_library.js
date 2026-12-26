import { OLD_MASTER_REFERENCES } from './old_master_catalog.js';
import { REALIST_PORTRAITS } from './realist_portraits.js';
import { REALIST_FEATURE_REFERENCES } from './realist_feature_catalog.js';
import { cropReferencePreview, cropReferenceFull } from './reference_image.js';
import { REFERENCE_SUBJECTS } from './reference_subjects.js';
import { masterImageURL } from './old_master_references.js';
import { initViewport } from './viewport3d.js';
import { BUILTIN_MODELS, packModelGroup, unpackModelGroup, openModelStore, modelStoreRequest } from './library_models.js';
import { modelFiles, filePath } from './viewport3d_zip.js';

export const FEATURE_NAMES = {eye:'Single eye',eyes:'Pair of eyes',nose:'Nose',mouth:'Mouth',ear:'Ear',head:'Head',portrait:'Portrait'};
export const LIBRARY_REFERENCES = [...REALIST_PORTRAITS, ...REALIST_FEATURE_REFERENCES, ...OLD_MASTER_REFERENCES];
export function referenceMetadata(ref) {
  return ref.subjects ? ref : (REFERENCE_SUBJECTS[ref.id.replace(/-(?:eye-[LR]|eyes|nose|mouth|ear(?:-[LR])?|head)$/,'')] || {});
}
function matchesPeriod(year, period, endYear=year) {
  if (!period) return true;
  if (!Number.isFinite(year)) return false;
  if (period==='earlier') return year<1800;
  if (period==='19') return endYear>=1800 && year<1900;
  if (period==='20') return endYear>=1900 && year<2000;
  return year>=2000;
}
export function filterReferences(items, {feature='',museum='',query='',period='',age='',sex=''} = {}) {
  const words=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(ref=>{
    const meta=referenceMetadata(ref);
    return (!feature || ref.kind===feature) && (!museum || ref.museum===museum) &&
      matchesPeriod(meta.year,period,meta.endYear) &&
      ((!age && !sex) || (meta.subjects || []).some(subject=>(!age || subject.age===age) && (!sex || subject.sex===sex))) &&
      words.every(word=>[ref.artist,ref.title,ref.museum,ref.date,FEATURE_NAMES[ref.kind]].join(' ').toLocaleLowerCase().includes(word));
  });
}
const icons = {
  cube:'<path d="M9 17 34 5 59 17 59 45 34 57 9 45Z" fill="#d6d6d6"/><path d="M9 17 34 29 59 17 34 5Z" fill="#eee"/><path d="M34 29 59 17 59 45 34 57Z" fill="#a3a3a3"/><path d="M34 29 34 57M9 17 34 29 59 17" fill="none"/>',
  sphere:'<defs><radialGradient id="sphereShade" cx="33%" cy="28%" r="75%"><stop offset="0" stop-color="#f5f5f5"/><stop offset="1" stop-color="#898989"/></radialGradient></defs><circle cx="34" cy="31" r="26" fill="url(#sphereShade)"/>',
  cylinder:'<path d="M15 12V48C15 60 53 60 53 48V12" fill="#b7b7b7"/><ellipse cx="34" cy="12" rx="19" ry="7" fill="#eee"/>',
  cone:'<path d="M34 5 9 48C16 62 53 62 59 48Z" fill="#b7b7b7"/><path d="M34 5 34 57 59 48Z" fill="#a2a2a2" stroke="none"/>',
  pyramid:'<path d="M34 5 7 43 34 57 61 43Z" fill="#d6d6d6"/><path d="M34 5 34 57 61 43Z" fill="#999"/>',
  custom:'<path d="M10 18 34 5 58 18 58 44 34 57 10 44Z M10 18 34 31 58 18 M34 31 34 57" fill="#ddd"/><path d="M34 5 34 31" fill="none" stroke-dasharray="3 3"/>'
};
function iconMarkup(id){return '<svg viewBox="0 0 68 62" fill="none" stroke="#555" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true">'+(icons[id] || icons.custom)+'</svg>';}
export function initReferenceLibrary(root=document, {viewportFactory=initViewport,items=LIBRARY_REFERENCES}={}) {
  const get=id=>root.getElementById(id); if(!get('referenceLibrary'))return;
  const feature=get('libraryFeature'),museum=get('libraryMuseum'),search=get('librarySearch');
  const period=get('libraryPeriod'),age=get('libraryAge'),sex=get('librarySex');
  const grid=get('photoGrid'),dialog=get('photoViewer'),large=get('largePhoto');
  const imageTab=get('photoTab'),modelTab=get('modelTab'),status=get('modelLibraryStatus');
  let filtered=[],shown=0,selected=-1,returnFocus,viewport,viewportStarted=false,store,selectedModel='cube';
  const groups=new Map(), imported=new Map(); const pageSize=48;
  let cropRequest=0,activeCropURL=null;
  const cropPreviews=new WeakMap();
  async function previewCrop(img,ref){
    try{const src=await cropReferencePreview(ref);if(img.isConnected)img.src=src;}
    catch{if(img.isConnected)img.alt='Preview unavailable · '+ref.artist;}
  }
  const observer=typeof IntersectionObserver!=='undefined' ? new IntersectionObserver(entries=>{
    for(const entry of entries){if(!entry.isIntersecting)continue;observer.unobserve(entry.target);const ref=cropPreviews.get(entry.target);if(ref)void previewCrop(entry.target,ref);}
  },{rootMargin:'260px'}) : null;
  for(const name of [...new Set(items.map(x=>x.museum))].sort())museum.add(new Option(name,name));
  function appendPhotos() {
    const frag=root.createDocumentFragment();
    const end=Math.min(shown+pageSize,filtered.length);
    for(let i=shown;i<end;i++){
      const ref=filtered[i],card=root.createElement('button');card.className='library-card';card.type='button';
      const img=root.createElement('img');img.alt=FEATURE_NAMES[ref.kind]+' by '+ref.artist;img.loading='lazy';img.decoding='async';
      if(ref.clientCrop){cropPreviews.set(img,ref);img.setAttribute('data-reference-crop','true');}
      else{
        if(ref.thumbnail)img.addEventListener('error',()=>{if(img.getAttribute('src')!==masterImageURL(ref))img.src=masterImageURL(ref);},{once:true});
        img.src=ref.thumbnail || masterImageURL(ref);
      }
      const label=root.createElement('span');label.className='library-card-label';label.textContent=ref.kind==='portrait'?ref.title:FEATURE_NAMES[ref.kind];
      const small=root.createElement('small');small.textContent=ref.artist+(ref.date?' · '+ref.date:'');label.append(small);
      card.append(img,label);card.addEventListener('click',()=>openPhoto(i,card));frag.append(card);
    }
    grid.append(frag);for(const img of grid.querySelectorAll('img[data-reference-crop]:not([data-reference-observed])')){img.dataset.referenceObserved='true';if(observer)observer.observe(img);else void previewCrop(img,cropPreviews.get(img));}shown=end;get('morePhotos').hidden=shown===filtered.length;
    get('photoCount').textContent=filtered.length===0?'No matching references.':`${filtered.length} references · showing ${shown}`;
  }
  function filter() {filtered=filterReferences(items,{feature:feature.value,museum:museum.value,query:search.value,period:period.value,age:age.value,sex:sex.value});shown=0;observer?.disconnect();grid.replaceChildren();appendPhotos();}
  function creditText(ref,pixels) {
    return [ref.artist,ref.date,ref.museum,FEATURE_NAMES[ref.kind],pixels.join(' × ')+' px',ref.rights,ref.credit].filter(Boolean).join(' · ');
  }
  function releaseCrop(){
    cropRequest++;if(activeCropURL){URL.revokeObjectURL(activeCropURL);activeCropURL=null;}
  }
  large.addEventListener('load',()=>{const ref=filtered[selected];if(ref && large.naturalWidth && large.getAttribute('src')===(ref.clientCrop?activeCropURL:masterImageURL(ref)))get('photoCredit').textContent=creditText(ref,[large.naturalWidth,large.naturalHeight]);});
  function showPhoto(index) {
    releaseCrop();selected=index;const ref=filtered[index];if(!ref)return;
    large.alt=FEATURE_NAMES[ref.kind]+' by '+ref.artist;
    get('photoTitle').textContent=ref.title;
    get('photoCredit').textContent=creditText(ref,ref.pixels);
    get('museumRecord').href=ref.url;
    const open=get('openPhoto');open.textContent='Open high-resolution image';
    if(ref.clientCrop){
      large.removeAttribute('src');open.removeAttribute('href');large.alt='Loading '+FEATURE_NAMES[ref.kind].toLowerCase()+' detail…';
      const request=cropRequest;
      void cropReferenceFull(ref).then(url=>{
        if(request!==cropRequest){URL.revokeObjectURL(url);return;}
        activeCropURL=url;large.src=url;large.alt=FEATURE_NAMES[ref.kind]+' by '+ref.artist;open.href=url;
      }).catch(()=>{
        if(request!==cropRequest)return;
        large.alt='Crop could not be loaded';get('photoCredit').textContent=creditText(ref,ref.pixels)+' · Source image unavailable for cropping.';
        open.href=ref.path;open.textContent='Open source image';
      });
    }else{large.src=masterImageURL(ref);open.href=masterImageURL(ref);}
    get('previousPhoto').disabled=index===0;get('nextPhoto').disabled=index===filtered.length-1;
  }
  function openPhoto(i,card) {returnFocus=card;showPhoto(i);dialog.showModal();}
  get('closePhoto').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{releaseCrop();large.removeAttribute('src');returnFocus?.focus();});
  get('previousPhoto').addEventListener('click',()=>{if(selected>0)showPhoto(selected-1);});
  get('nextPhoto').addEventListener('click',()=>{if(selected<filtered.length-1)showPhoto(selected+1);});
  dialog.addEventListener('keydown',event=>{if(event.key==='ArrowLeft' && selected>0){event.preventDefault();showPhoto(selected-1);}if(event.key==='ArrowRight' && selected<filtered.length-1){event.preventDefault();showPhoto(selected+1);}});
  [feature,museum,period,age,sex].forEach(control=>control.addEventListener('change',filter));search.addEventListener('input',filter);get('morePhotos').addEventListener('click',appendPhotos);filter();
  function modelButton(id,name,groupId) {
    const card=root.createElement('div');card.className='library-model-card';
    const btn=root.createElement('button');btn.type='button';btn.dataset.model=id;btn.setAttribute('aria-pressed',String(id===selectedModel));
    btn.innerHTML=iconMarkup(groupId?'custom':id);const label=root.createElement('span');label.textContent=name;btn.append(label);btn.title=name;
    btn.addEventListener('click',()=>selectModel(id));card.append(btn);
    if(groupId){
      const remove=root.createElement('button');remove.type='button';remove.className='remove-model';remove.textContent='×';remove.setAttribute('aria-label','Remove '+name);
      remove.addEventListener('click',()=>removeGroup(groupId,name));card.append(remove);
    }
    return card;
  }
  function renderModels(){
    get('modelGrid').replaceChildren(...BUILTIN_MODELS.map(x=>modelButton(x.id,x.name)),...Array.from(imported.entries()).map(([id,x])=>modelButton(id,x.name,x.groupId)));
  }
  function registerGroup(id,files) {
    groups.set(id,files);modelFiles(files).forEach((file,index)=>imported.set(id+':'+index,{groupId:id,files,file,name:filePath(file)}));renderModels();
  }
  function selectModel(id){
    if(!viewport){status.textContent='3D rendering is unavailable in this browser.';return;}
    selectedModel=id;renderModels();
    const entry=imported.get(id);
    if(entry)viewport.showModel(entry.file,entry.files);else viewport.showBuiltin(id);
  }
  async function removeGroup(groupId,name){
    if(!confirm('Remove this imported model group from your library?'))return;
    try {if(store)await modelStoreRequest(store,'readwrite',s=>s.delete(groupId));}
    catch{status.textContent='Could not remove the saved model. Try again.';return;}
    if(imported.get(selectedModel)?.groupId===groupId)selectModel('cube');
    groups.delete(groupId);for(const [id,x] of imported)if(x.groupId===groupId)imported.delete(id);renderModels();
    status.textContent='Removed '+name+'. Original files on your device were not changed.';
  }
  async function onImport(files) {
    const id='model-'+(globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2));
    registerGroup(id,files);selectModel(id+':0');
    try {if(!store)store=await openModelStore();await modelStoreRequest(store,'readwrite',s=>s.put(packModelGroup(files,id)));status.textContent='Imported model(s) saved on this device.';}
    catch{status.textContent='Imported for this session. Browser storage is unavailable or full.';}
  }
  async function restoreModels(){
    try {store=await openModelStore();const records=await modelStoreRequest(store,'readonly',s=>s.getAll());for(const record of records)if(!groups.has(record.id))registerGroup(record.id,unpackModelGroup(record));if(records.length)status.textContent='Saved model library loaded.';}
    catch{status.textContent='Browser storage is unavailable. Models can still be imported for this session.';}
  }
  function setTab(models) {
    get('photoLibrary').hidden=models;get('modelLibrary').hidden=!models;
    imageTab.setAttribute('aria-pressed',String(!models));modelTab.setAttribute('aria-pressed',String(models));
    if(models){
      if(!viewportStarted){viewportStarted=true;viewport=viewportFactory({onImport});renderModels();void restoreModels();}
      viewport?.resize();
    }
  }
  imageTab.addEventListener('click',()=>setTab(false));modelTab.addEventListener('click',()=>setTab(true));
  const params=new URLSearchParams(location.search);setTab(params.get('type')==='models' || params.get('contour')==='1');
  return {setTab,filter,selectModel};
}
if(typeof document!=='undefined')initReferenceLibrary();
