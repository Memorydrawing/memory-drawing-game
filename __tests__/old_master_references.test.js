import {readFileSync, existsSync} from 'node:fs';
import {MASTER_OPTIONS, masterCollection, createMasterDeck, containImage} from '../old_master_references.js';
test('all 460 curated crops exist and the six subject pools partition the collection', () => {
  const all = masterCollection('old-master-all');
  expect(all).toHaveLength(460);
  expect(new Set(all.map(x => x.id)).size).toBe(460);
  expect(Object.keys(MASTER_OPTIONS).slice(1).map(key => masterCollection(key).length)).toEqual([139,66,79,74,23,79]);
  for (const item of all) {
    expect(existsSync(new URL('../' + item.path, import.meta.url))).toBe(true);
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
