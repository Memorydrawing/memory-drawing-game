/** @jest-environment jsdom */
import { readFileSync, existsSync } from 'node:fs';

const page = name => new DOMParser().parseFromString(
  readFileSync(new URL('../' + name, import.meta.url), 'utf8'), 'text/html'
);

test('the main menu has exactly four working section links in order', () => {
  const links = [...page('index.html').querySelectorAll('main nav a')];
  expect(links.map(a => a.textContent)).toEqual(['Exercises', 'References', 'Progression', 'Canvas']);
  expect(links.map(a => a.getAttribute('href'))).toEqual([
    'drills.html', 'reference_library.html', 'training_path.html', 'drawing_canvas.html'
  ]);
  links.forEach(a => expect(existsSync(new URL('../' + a.getAttribute('href'), import.meta.url))).toBe(true));
});
test('exercise categories and old tools remain reachable from the four sections', () => {
  const exercises = page('drills.html');
  expect([...exercises.querySelectorAll('[data-category]')].map(el => el.dataset.category)).toEqual([
    'Dexterity', 'Observation', 'Memory'
  ]);
  expect([...exercises.querySelectorAll('.exercise-shortcuts a')].map(a => a.getAttribute('href'))).toEqual([
    'quick_sketch.html', 'scenarios.html', 'tutorial.html'
  ]);
  expect(page('reference_library.html').getElementById('modelTab')).not.toBeNull();
  expect(page('training_path.html').querySelector('a[href="experimental.html"]')).not.toBeNull();
  expect(page('drawing_canvas.html').getElementById('canvasBack').getAttribute('href')).toBe('index.html');
});
