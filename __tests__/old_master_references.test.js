import {readFileSync, existsSync} from 'node:fs';
import {OLD_MASTER_REFERENCES} from '../old_master_catalog.js';
import {MASTER_OPTIONS, masterCollection, createMasterDeck, containImage, masterImageURL} from '../old_master_references.js';
test('all 460 curated local crops are preserved and new studies are included in the six pools', () => {
  const all = masterCollection('old-master-all');
  expect(all).toHaveLength(937);
  expect(OLD_MASTER_REFERENCES).toHaveLength(460);
  expect(new Set(all.map(x => x.id)).size).toBe(937);
  expect(Object.keys(MASTER_OPTIONS).slice(1).map(key => masterCollection(key).length)).toEqual([280,132,154,149,67,155]);
  for (const item of all) {
    if(!item.path.startsWith('https://'))expect(existsSync(new URL('../' + item.path, import.meta.url))).toBe(true);
    expect(item.url).toMatch(/^https:\/\//);
  }
});
test('deck samples each reference before repeating', () => {
  const items = masterCollection('old-master-ear'), next = createMasterDeck(items, () => .4);
  const first = Array.from({length: items.length}, next);
  expect(new Set(first).size).toBe(items.length);
  expect(next()).not.toBe(first.at(-1));
});
test('reference image is letterboxed with its original aspect ratio', () => {
  expect(containImage({naturalWidth: 1000, naturalHeight: 500}, 500)).toEqual([0,125,500,250]);
});

test('revised eye and ear references use native-size metadata and cache-busted URLs', () => {
  const metadata = JSON.parse(readFileSync(new URL('../assets/old-masters/collection.json', import.meta.url)));
  const revised = OLD_MASTER_REFERENCES.filter(ref => ['eye','eyes','ear'].includes(ref.kind));
  expect(revised).toHaveLength(228);
  const byId = new Map(metadata.faces.flatMap(face => Object.entries(face.crops).map(([key,crop]) => [face.id+'-'+key,crop])));
  for (const ref of revised) {
    const crop = byId.get(ref.id);
    expect(ref.revision).toBe(2);
    expect(masterImageURL(ref)).toBe(ref.path+'?v=2');
    expect(crop.pixels).toEqual(ref.pixels);
    expect(crop.native).toEqual(ref.pixels);
    expect([crop.sourceRect[2]-crop.sourceRect[0],crop.sourceRect[3]-crop.sourceRect[1]]).toEqual(ref.pixels);
  }
});

test('all old and later nose crops extend beyond the nose to the brow and upper lip', () => {
  const metadata = JSON.parse(readFileSync(new URL('../assets/old-masters/collection.json', import.meta.url)));
  const byId = new Map(metadata.faces.flatMap(face => Object.entries(face.crops).map(([key,crop]) => [face.id+'-'+key,crop])));
  const local = OLD_MASTER_REFERENCES.filter(ref => ref.kind === 'nose');
  expect(local).toHaveLength(79);
  const noseRefs = masterCollection('old-master-nose');
  expect(noseRefs).toHaveLength(154);
  for (const ref of local) {
    const crop = byId.get(ref.id);
    expect(ref.revision).toBe(2);
    expect(crop.native).toEqual(ref.pixels);
    expect(crop.pixels).toEqual(ref.pixels);
    expect([crop.sourceRect[2]-crop.sourceRect[0],crop.sourceRect[3]-crop.sourceRect[1]]).toEqual(ref.pixels);
    expect(masterImageURL(ref)).toBe(ref.path+'?v=2');
  }
  for (const ref of noseRefs.filter(ref => !local.includes(ref))) {
    const [left,top,right,bottom] = ref.sourceRect;
    expect(bottom-top).toBeGreaterThan(0);
    expect(right-left).toBeGreaterThan(0);
    if (ref.clientCrop) {
      expect(ref.clientCrop.rect.slice(2)).toEqual(ref.pixels);
    } else {
      const region = [left,top,right-left,bottom-top].join(',');
      expect(ref.path).toContain('/'+region+'/');
      expect(ref.thumbnail).toContain('/'+region+'/');
      expect(ref.studyPath).toContain('/'+region+'/');
    }
  }
});
