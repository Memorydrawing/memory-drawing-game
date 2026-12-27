/** @jest-environment jsdom */
import {readFileSync} from 'node:fs';
import {jest} from '@jest/globals';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
jest.unstable_mockModule('fflate',()=>require('fflate'));
const {initReferenceLibrary,filterReferences,referenceMetadata,LIBRARY_REFERENCES}=await import('../reference_library.js');
const {REALIST_PORTRAITS}=await import('../realist_portraits.js');
const {REALIST_FEATURE_REFERENCES}=await import('../realist_feature_catalog.js');
const {OLD_MASTER_REFERENCES}=await import('../old_master_catalog.js');
const get=id=>document.getElementById(id);
beforeEach(()=>{
  document.body.innerHTML=readFileSync(new URL('../reference_library.html',import.meta.url),'utf8');
  get('photoViewer').showModal=jest.fn(); get('photoViewer').close=jest.fn();
});
test('images browse the expanded collection, filter by feature and open the original crop and credit',()=>{
  initReferenceLibrary(document,{items:OLD_MASTER_REFERENCES});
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

test('new high-resolution portraits and head details supplement every existing crop',()=>{
  expect(REALIST_PORTRAITS.length).toBeGreaterThanOrEqual(90);
  expect(LIBRARY_REFERENCES.length).toBe(OLD_MASTER_REFERENCES.length+REALIST_PORTRAITS.length+REALIST_FEATURE_REFERENCES.length);
  expect(new Set(LIBRARY_REFERENCES.map(x=>x.id)).size).toBe(LIBRARY_REFERENCES.length);
  expect(REALIST_PORTRAITS.filter(x=>x.kind==='portrait').length).toBeGreaterThanOrEqual(50);
  expect(new Set(REALIST_PORTRAITS.map(x=>x.museum)).size).toBeGreaterThanOrEqual(7);
  expect(REALIST_PORTRAITS.filter(x=>x.museum==='Rijksmuseum, Amsterdam').length).toBeGreaterThanOrEqual(20);
  expect(REALIST_PORTRAITS.filter(x=>x.museum==='The Metropolitan Museum of Art').length).toBeGreaterThanOrEqual(6);
  for(const ref of REALIST_PORTRAITS){
    expect(ref.year).toBeGreaterThanOrEqual(1800);
    expect(ref.path).toMatch(/^https:\/\//);
    expect(Math.max(...ref.pixels)).toBeGreaterThanOrEqual(1000);
    expect(ref.subjects.length).toBeGreaterThan(0);
    expect(ref.rights).toBeTruthy();
    expect(ref.source).toMatch(/^https:\/\//);
  }
  expect(OLD_MASTER_REFERENCES.every(x=>referenceMetadata(x).subjects?.length)).toBe(true);
});
test('century, approximate age and sex can be combined with artist, museum or feature',()=>{
  const ages=['infant','child','adolescent','young','middle-aged','old'];
  for(const age of ages){
    const matches=filterReferences(LIBRARY_REFERENCES,{age});
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every(x=>referenceMetadata(x).subjects.some(s=>s.age===age))).toBe(true);
  }
  for(const [period,min,max] of [['19',1800,1900],['20',1900,2000]]){
    const matches=filterReferences(LIBRARY_REFERENCES,{feature:'portrait',period});
    expect(matches.length).toBeGreaterThan(5);expect(matches.every(x=>(x.endYear??x.year)>=min && x.year<max)).toBe(true);
  }
  const results=filterReferences(LIBRARY_REFERENCES,{feature:'head',period:'20',age:'old',sex:'male',museum:'National Gallery of Art, Washington'});
  expect(results.length).toBeGreaterThan(2);
  expect(results.every(x=>x.year>=1900 && x.year<2000 && x.subjects.some(s=>s.age==='old' && s.sex==='male'))).toBe(true);
  // A female adult beside a male infant is not a female infant.
  const painting={id:'test',kind:'portrait',subjects:[{age:'young',sex:'female'},{age:'infant',sex:'male'}]};
  expect(filterReferences([painting],{age:'infant',sex:'female'})).toEqual([]);
  expect(filterReferences([painting],{age:'infant',sex:'male'})).toEqual([painting]);
});
test('visible filters show new paintings and load high-resolution art rather than the thumbnail',()=>{
  initReferenceLibrary(document);
  get('libraryPeriod').value='20';get('libraryPeriod').dispatchEvent(new Event('change'));
  get('libraryFeature').value='portrait';get('libraryFeature').dispatchEvent(new Event('change'));
  get('libraryAge').value='old';get('libraryAge').dispatchEvent(new Event('change'));
  get('librarySex').value='male';get('librarySex').dispatchEvent(new Event('change'));
  const expected=filterReferences(LIBRARY_REFERENCES,{period:'20',feature:'portrait',age:'old',sex:'male'});
  expect(get('photoGrid').children.length).toBe(expected.length);
  expect(get('photoGrid').firstChild.querySelector('img').getAttribute('src')).toBe(expected[0].thumbnail);
  get('photoGrid').firstChild.click();
  expect(get('largePhoto').getAttribute('src')).toBe(expected[0].path);
  expect(get('photoCredit').textContent).toContain(expected[0].date);
  expect(get('museumRecord').href).toBe(expected[0].url);
});

test('all later source artworks have reviewed feature details, including separate subjects in group works',()=>{
  const later=[...REALIST_PORTRAITS,...REALIST_FEATURE_REFERENCES];
  expect(REALIST_FEATURE_REFERENCES).toHaveLength(419);
  const kinds=Object.fromEntries(['eye','eyes','nose','mouth','ear','head'].map(kind=>[kind,REALIST_FEATURE_REFERENCES.filter(x=>x.kind===kind).length]));
  expect(kinds).toEqual({eye:141,eyes:66,nose:75,mouth:75,ear:44,head:18});
  for(const ref of REALIST_PORTRAITS.filter(x=>x.kind==='portrait')){
    const works=later.filter(x=>x.url===ref.url && x.kind!=='portrait');
    expect(works.some(x=>x.kind==='head')).toBe(true);
    expect(works.some(x=>['eye','eyes','nose','mouth','ear'].includes(x.kind))).toBe(true);
  }
  for(const ref of REALIST_FEATURE_REFERENCES){
    expect(ref.subjects).toHaveLength(1);
    expect(ref.url).toMatch(/^https:\/\//);
    const [l,t,r,b]=ref.sourceRect;
    expect(r).toBeGreaterThan(l);expect(b).toBeGreaterThan(t);
    expect(ref.pixels[0]).toBeLessThanOrEqual(r-l);expect(ref.pixels[1]).toBeLessThanOrEqual(b-t);
    if(ref.clientCrop){
      const [x,y,w,h]=ref.clientCrop.rect,[sw,sh]=ref.clientCrop.sourceSize;
      expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);
      expect(x+w).toBeLessThanOrEqual(sw);expect(y+h).toBeLessThanOrEqual(sh);
    }
  }
  initReferenceLibrary(document);
  expect(get('photoCount').textContent).toBe('1006 references · showing 48');
  get('libraryFeature').value='eye';get('libraryFeature').dispatchEvent(new Event('change'));
  expect(get('photoCount').textContent).toBe('280 references · showing 48');
});
