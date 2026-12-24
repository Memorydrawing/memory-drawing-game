import { BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, Mesh } from 'three';
import { normalizeModel, neutralMaterial } from './viewport3d_model.js';

export const BUILTIN_MODELS = [
  {id:'cube', name:'Cube', geometry:() => new BoxGeometry(1,1,1)},
  {id:'sphere', name:'Sphere', geometry:() => new SphereGeometry(.7,48,32)},
  {id:'cylinder', name:'Cylinder', geometry:() => new CylinderGeometry(.55,.55,1.5,48)},
  {id:'cone', name:'Cone', geometry:() => new ConeGeometry(.65,1.5,48)},
  {id:'pyramid', name:'Pyramid', geometry:() => new ConeGeometry(.85,1.45,4)}
];
export function createBuiltinModel(id) {
  const preset = BUILTIN_MODELS.find(item => item.id === id);
  if (!preset) throw new Error('Model not available.');
  return normalizeModel(new Mesh(preset.geometry(), neutralMaterial()));
}

// A stored group includes each companion file and its original path. A File
// does not preserve custom properties when saved by IndexedDB.
export function packModelGroup(files, id) {
  return {id, files:files.map(file=>({file, path:file.archivePath || file.name}))};
}
export function unpackModelGroup(group) {
  return group.files.map(({file,path})=>{
    const restored = new File([file],file.name,{type:file.type,lastModified:file.lastModified});
    restored.archivePath = path;
    return restored;
  });
}
export function openModelStore(indexedDB = globalThis.indexedDB) {
  if (!indexedDB) return Promise.reject(new Error('Browser storage is unavailable.'));
  return new Promise((resolve,reject)=>{
    const req = indexedDB.open('artist-trainer-reference-library',1);
    req.onupgradeneeded = () => req.result.createObjectStore('model-groups',{keyPath:'id'});
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Browser storage is blocked.'));
  });
}
export function modelStoreRequest(db, mode, action) {
  return new Promise((resolve,reject)=>{
    const tx = db.transaction('model-groups',mode);
    const request = action(tx.objectStore('model-groups')); let result;
    request.onsuccess = () => {result=request.result;};
    tx.oncomplete = () => resolve(result);
    tx.onabort = tx.onerror = () => reject(tx.error || request.error || new Error('Could not save model.'));
  });
}
