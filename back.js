(function ensureViewportDoesNotZoomOnDoubleTap() {
  const viewport = document.querySelector('meta[name="viewport"]');
  if (!viewport) return;

  const content = viewport.getAttribute('content') || '';
  const directives = content
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean);

  const order = [];
  const map = new Map();

  directives.forEach((directive) => {
    const [key, ...rest] = directive.split('=');
    const name = key.trim();
    const value = rest.join('=').trim();
    if (!order.includes(name)) order.push(name);
    map.set(name, value);
  });

  const desired = {
    'maximum-scale': '1',
    'user-scalable': 'no'
  };

  Object.keys(desired).forEach((key) => {
    if (!order.includes(key)) order.push(key);
    map.set(key, desired[key]);
  });

  const updatedContent = order
    .map((key) => {
      const value = map.get(key);
      return value ? `${key}=${value}` : key;
    })
    .join(', ');

  viewport.setAttribute('content', updatedContent);
})();

(function preventTouchGestureZoom() {
  let lastTouchEnd = 0;

  const cancelIfMultiTouch = (event) => {
    if (event.touches && event.touches.length > 1) {
      event.preventDefault();
    }
  };

  document.addEventListener('touchstart', cancelIfMultiTouch, { passive: false });
  document.addEventListener('touchmove', cancelIfMultiTouch, { passive: false });

  document.addEventListener(
    'touchend',
    (event) => {
      const now = Date.now();
      if (now - lastTouchEnd <= 300) {
        event.preventDefault();
      }
      lastTouchEnd = now;
    },
    { passive: false }
  );

  document.addEventListener(
    'gesturestart',
    (event) => {
      event.preventDefault();
    },
    { passive: false }
  );
})();

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('backBtn');
  if (!btn) return;

  const PAGE_CONFIG = {
    'training_path.html': { label: 'Main Menu', target: 'index.html' },
    'scenarios.html': { label: 'Exercises', target: 'drills.html' },
    'experimental.html': { label: 'Progression', target: 'training_path.html' },
    'about.html': { label: 'Progression', target: 'training_path.html' },
    'tutorial.html': { label: 'Exercises', target: 'drills.html' },
    'drawing_canvas.html': { label: 'Main Menu', target: 'index.html' },
    'viewport3d.html': { label: 'References', target: 'reference_library.html' },
    'reference_library.html': { label: 'Main Menu', target: 'index.html' },
    'quick_sketch.html': { label: 'Exercises', target: 'drills.html' },
    'contour_study.html': { label: 'References', target: 'reference_library.html' },
    'scenario_play.html': { label: 'Scenarios', target: 'scenarios.html' },
    'scenario_player.html': { label: 'Scenarios', target: 'scenarios.html' },
    'drills.html': { label: 'Main Menu', target: 'index.html' },
    ...Object.fromEntries([
      'two_points', 'three_points', 'four_points', 'lines', 'memory_contours', 'triangles',
      'quadrilaterals', 'ellipses', 'complex_shapes', 'point_drill_01', 'point_drill_025',
      'point_drill_05', 'memory_color', 'memory_values', 'memorization'
    ].map(name => [name + '.html', { label: 'Exercises', target: 'drills.html?category=Memory' }])),
    ...Object.fromEntries([
      'angles', 'observation', 'dexterity_values', 'dexterity_color', 'svg_shape_drill'
    ].map(name => [name + '.html', { label: 'Exercises', target: 'drills.html?category=Observation' }])),
    ...Object.fromEntries([
      'dexterity_contours', 'dexterity_thick_contours', 'dexterity_thick_lines', 'dexterity_lines',
      'dexterity_point_drill', 'dexterity_point_drill_large', 'dexterity_point_drill_small',
      'dexterity_ellipses', 'dexterity_triangles', 'dexterity_quadrilaterals',
      'dexterity_complex_shapes', 'peripherals_points', 'snake'
    ].map(name => [name + '.html', { label: 'Exercises', target: 'drills.html?category=Dexterity' }]))
  };

  const page = window.location.pathname.split('/').pop();
  const params = new URLSearchParams(window.location.search);
  const fromTraining = params.get('from') === 'training' && page !== 'training_path.html';
  if (page === 'svg_shape_drill.html' && params.has('category')) {
    PAGE_CONFIG[page] = { label: 'Exercises', target: 'drills.html?category=Memory' };
  }
  const cfg = (fromTraining ? { label: 'Progression', target: 'training_path.html' } : PAGE_CONFIG[page]) || { label: 'Main Menu', target: 'index.html' };

  btn.textContent = `\u2190 ${cfg.label}`;
  btn.addEventListener('click', () => {
    window.location.href = cfg.target;
  });
});
