/** @jest-environment node */
import {Box3,Vector3} from 'three';
import {BUILTIN_MODELS,createBuiltinModel,packModelGroup,unpackModelGroup} from '../library_models.js';
import {disposeModel} from '../viewport3d_model.js';

test('each built-in form contains centered visible geometry',()=>{
  for(const {id} of BUILTIN_MODELS){
    const model=createBuiltinModel(id),bounds=new Box3().setFromObject(model);
    expect(bounds.isEmpty()).toBe(false);
    expect(bounds.getCenter(new Vector3()).length()).toBeLessThan(.0001);
    disposeModel(model);
  }
});
test('imported archive companion paths survive storage round trip',()=>{
  const file=new File(['abc'],'head.obj');file.archivePath='folder/head.obj';
  const restored=unpackModelGroup(packModelGroup([file],'test'))[0];
  expect(restored.name).toBe('head.obj');expect(restored.archivePath).toBe('folder/head.obj');expect(restored.size).toBe(3);
});
