/** @jest-environment jsdom */

import { jest } from '@jest/globals';
import { existsSync, readFileSync } from 'node:fs';
import { drills } from '../drills_data.js';
import { previewKeys, previewColumns, previewRows } from '../exercise_preview_index.js';

test('every exercise card has a dedicated animated WebP and a poster cell', () => {
  expect(previewKeys).toEqual(drills.map(drill => drill.scoreKey));
  expect(new Set(previewKeys).size).toBe(drills.length);
  expect(previewColumns * previewRows).toBeGreaterThanOrEqual(drills.length);
  for (const key of previewKeys) {
    const asset = new URL('../assets/exercise-previews/' + key + '.webp', import.meta.url);
    expect(existsSync(asset)).toBe(true);
    expect(readFileSync(asset).includes(Buffer.from('ANIM'))).toBe(true);
  }
  expect(existsSync(new URL('../assets/exercise-previews/posters.webp',import.meta.url))).toBe(true);
});

function setup(reduced) {
  document.body.innerHTML = `
    <button class="drill-category-button" data-category="Dexterity"></button>
    <button class="drill-category-button" data-category="Observation"></button>
    <button class="drill-category-button" data-category="Memory"></button>
    <h3 id="activeCategoryTitle"></h3><div id="exerciseList"></div>`;
  Object.defineProperty(document, 'readyState', {value:'complete',configurable:true});
  window.matchMedia=jest.fn(()=>({matches:reduced,addEventListener:jest.fn()}));
  window.history.replaceState({}, '', '/drills.html');
}
const activePreviews=()=>Array.from(document.querySelectorAll('img[data-preview-src][src]'));
test('thumbnails automatically animate; prototypes are omitted only from the exercise menu', async () => {
  setup(false);
  await import('../drills.js');
  expect(document.querySelectorAll('.exercise-item')).toHaveLength(drills.length - 2);
  expect(activePreviews()).toHaveLength(drills.filter(d=>d.category==='Dexterity').length);
  document.querySelector('[data-category=Memory].drill-category-button').click();
  expect(activePreviews()).toHaveLength(drills.filter(d=>d.category==='Memory').length);
  expect(document.querySelectorAll('.exercise-item[title="SVG plates pending"]')).toHaveLength(10);
  expect(document.querySelectorAll('.exercise-item .category-label')).toHaveLength(0);
  expect(document.querySelectorAll('.exercise-info p:not(.high-score)')).toHaveLength(0);
  expect(document.querySelectorAll('.exercise-item .difficulty-label')).toHaveLength(drills.length - 2);
  expect(document.querySelector('#animatePreviews')).toBeNull();
  document.querySelector('[data-category=Observation].drill-category-button').click();
  expect(activePreviews()).toHaveLength(4);
  expect(document.querySelector('.exercise-item[data-score-key=observation]')).toBeNull();
  expect(document.querySelector('.exercise-item[data-score-key=svg_shape_drill]')).toBeNull();
  for (const key of ['observation','svg_shape_drill']) {
    expect(drills.some(d=>d.scoreKey===key)).toBe(true);
  }
});
test('reduced-motion preference defaults to still posters', async () => {
  jest.resetModules();
  setup(true);
  await import('../drills.js');
  expect(activePreviews()).toHaveLength(0);
  expect(document.querySelector('#animatePreviews')).toBeNull();
});
