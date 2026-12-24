/** @jest-environment jsdom */
import {readFileSync} from 'node:fs';
import {jest} from '@jest/globals';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
jest.unstable_mockModule('fflate',()=>require('fflate'));
const {initReferenceLibrary,filterReferences}=await import('../reference_library.js');
const {OLD_MASTER_REFERENCES}=await import('../old_master_catalog.js');
const get=id=>document.getElementById(id);
beforeEach(()=>{
  document.body.innerHTML=readFileSync(new URL('../reference_library.html',import.meta.url),'utf8');
  get('photoViewer').showModal=jest.fn(); get('photoViewer').close=jest.fn();
});
test('images browse all 460, filter by subject and open the original crop and credit',()=>{
  initReferenceLibrary(document);
  expect(get('photoCount').textContent).toBe('460 references · showing 48');
  expect(get('photoGrid').children.length).toBe(48);
  get('libraryFeature').value='eyes';get('libraryFeature').dispatchEvent(new Event('change'));
  expect(get('photoCount').textContent).toBe('66 references · showing 48');
  get('morePhotos').click();expect(get('photoGrid').children.length).toBe(66);
  get('photoGrid').firstChild.click();
  expect(get('photoViewer').showModal).toHaveBeenCalled();
  expect(get('largePhoto').getAttribute('src')).toMatch(/eyes\.jpg\?v=2$/);
  expect(get('openPhoto').href).toBe(get('largePhoto').src);
  expect(get('museumRecord').href).toMatch(/^https:\/\//);
  expect(get('previousPhoto').disabled).toBe(true);
  const first=get('largePhoto').src;get('nextPhoto').click();expect(get('largePhoto').src).not.toBe(first);
});
test('filters by artist and museum without changing the curated source library',()=>{
  const result=filterReferences(OLD_MASTER_REFERENCES,{feature:'head',query:'Frans Hals'});
  expect(result.length).toBeGreaterThan(0);
  expect(result.every(x=>x.kind==='head' && x.artist.includes('Frans Hals'))).toBe(true);
  expect(OLD_MASTER_REFERENCES).toHaveLength(460);
});
test('model tab initializes one embedded viewer and model cards select models',()=>{
  const viewport={showBuiltin:jest.fn(),showModel:jest.fn(),resize:jest.fn()};
  const factory=jest.fn(()=>viewport);initReferenceLibrary(document,{viewportFactory:factory});
  expect(factory).not.toHaveBeenCalled();
  get('modelTab').click();
  expect(get('modelLibrary').hidden).toBe(false);expect(get('photoLibrary').hidden).toBe(true);
  expect(get('modelGrid').children.length).toBe(5);
  document.querySelector('[data-model="sphere"]').click();expect(viewport.showBuiltin).toHaveBeenCalledWith('sphere');
  get('photoTab').click();get('modelTab').click();expect(factory).toHaveBeenCalledTimes(1);
});
test('imported model groups add clickable model cards',async()=>{
  const viewport={showBuiltin:jest.fn(),showModel:jest.fn(),resize:jest.fn()};
  let onImport;initReferenceLibrary(document,{viewportFactory:options=>{onImport=options.onImport;return viewport;}});
  get('modelTab').click();const file=new File(['test'],'head.obj');
  await onImport([file]);
  expect(get('modelGrid').children.length).toBe(6);
  expect(viewport.showModel).toHaveBeenCalledWith(file,[file]);
});
