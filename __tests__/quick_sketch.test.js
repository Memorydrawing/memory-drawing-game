/** @jest-environment jsdom */
import {readFileSync} from 'node:fs';
import {jest} from '@jest/globals';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
jest.unstable_mockModule('fflate', () => require('fflate'));
const {initQuickSketch} = await import('../quick_sketch.js');

let app;
beforeEach(async () => {
  document.body.innerHTML = readFileSync(new URL('../quick_sketch.html', import.meta.url), 'utf8');
  app = initQuickSketch(document, {sessionFactory: () => {
    get('sketchEditSetup').addEventListener('click', () => {get('quickSketchActive').hidden = true; get('quickSketchSetup').hidden = false;});
    return {start() {}, cancel() {}};
  }, previewFactory: () => ({show: async () => {}, clear() {}, dispose() {}})});
  await Promise.resolve();
});
const get = id => document.getElementById(id);
const submit = () => get('quickSketchSetup').dispatchEvent(new Event('submit', {cancelable: true}));
const chooseUpload = () => { get('sketchReference').value = 'upload'; get('sketchReference').dispatchEvent(new Event('change')); };
const upload = async files => {
  Object.defineProperty(get('sketchFiles'), 'files', {configurable: true, value: files});
  get('sketchFiles').dispatchEvent(new Event('change'));
  await new Promise(resolve => setTimeout(resolve, 0));
};
test('Start retains settings and opens active phase; editing preserves values', () => {
  get('sketchTime').value = '120'; get('sketchIntervals').value = '15'; submit();
  expect(app.getSession()).toMatchObject({time: 120, intervals: 15, reference: 'basic-forms'});
  expect(get('quickSketchSetup').hidden).toBe(true);
  expect(get('quickSketchActive').hidden).toBe(false);
  expect(get('activeStep').getAttribute('aria-current')).toBe('step');
  get('sketchEditSetup').click();
  expect(get('quickSketchSetup').hidden).toBe(false);
  expect(get('sketchTime').value).toBe('120');
});
test('invalid timing cannot advance', () => {
  get('sketchTime').value = '0'; submit();
  expect(app.getSession()).toBeNull(); expect(get('quickSketchActive').hidden).toBe(true);
});
test('upload requires a model and preserves companions and selected model into active phase', async () => {
  chooseUpload(); expect(get('sketchStart').disabled).toBe(true);
  const files = [new File(['mesh'], 'head.obj'), new File(['mesh'], 'body.gltf'), new File(['data'], 'body.bin')];
  await upload(files);
  expect(get('sketchStart').disabled).toBe(false);
  expect(Array.from(get('sketchReference').options).map(o => o.textContent)).toContain('head.obj');
  get('sketchReference').value = 'model:2'; get('sketchReference').dispatchEvent(new Event('change'));
  await Promise.resolve(); submit();
  expect(app.getSession().model).toBe(files[1]); expect(app.getSession().files).toEqual(files);
  get('sketchEditSetup').click(); expect(get('sketchReference').value).toBe('model:2');
});
test('unsupported upload reports an error and prevents Start', async () => {
  chooseUpload(); await upload([new File(['hello'], 'notes.txt')]);
  expect(get('sketchReferenceStatus').dataset.error).toBe('true'); expect(get('sketchStart').disabled).toBe(true);
  submit(); expect(app.getSession()).toBeNull();
});
test('future references are disabled and experimental navigation uses a native form', () => {
  expect(get('sketchReference').querySelector('option[value=bargue]').disabled).toBe(true);
  expect(get('sketchReference').querySelector('option[value=model-library]')).toBeNull();
  document.body.innerHTML = readFileSync(new URL('../experimental.html', import.meta.url), 'utf8');
  expect(get('quickSketchBtn').form.getAttribute('action')).toBe('quick_sketch.html');
});

test('adding another model retains prior dropdown entries and companion groups', async () => {
  chooseUpload(); const first = new File(['mesh'], 'first.obj'); await upload([first]);
  await upload([new File(['mesh'], 'second.obj')]);
  expect(get('sketchReference').querySelector('option[value="model:1"]').textContent).toBe('first.obj');
  get('sketchReference').value = 'model:1'; get('sketchReference').dispatchEvent(new Event('change')); await Promise.resolve(); submit();
  expect(app.getSession().model).toBe(first); expect(app.getSession().files).toEqual([first]);
});

test('Old Master feature choice uses the existing timed session', async () => {
  get('sketchReference').value = 'old-master-eyes';
  get('sketchReference').dispatchEvent(new Event('change'));
  await Promise.resolve();
  expect(get('sketchReferenceStatus').textContent).toContain('132 high-resolution');
  expect(get('sketchStart').disabled).toBe(false);
  submit();
  expect(app.getSession()).toMatchObject({reference:'old-master-eyes',time:60,intervals:10});
  expect(get('sketchSessionSummary').textContent).toContain('Pair of eyes');
});

test('training path presets choose editable settings without starting', async () => {
  window.history.replaceState({}, '', '/quick_sketch.html?from=training&reference=old-master-all&time=90&intervals=3');
  try {
    const guided = initQuickSketch(document,{previewFactory:()=>({show:async()=>{},clear(){},dispose(){}})});
    await Promise.resolve();
    expect(get('sketchReference').value).toBe('old-master-all');
    expect(get('sketchTime').value).toBe('90');
    expect(get('sketchIntervals').value).toBe('3');
    expect(guided.getSession()).toBeNull();
  } finally {window.history.replaceState({}, '', '/');}
});
