import {drills} from './drills_data.js';

// Curriculum is data, not a second drawing engine. Move lessons or add new
// reference/exercise combinations here without changing individual exercises.
const byKey = new Map(drills.map(drill => [drill.scoreKey, drill]));
function drill(key, title, instruction, optional = false) {
  const source = byKey.get(key);
  if (!source) throw new Error('Unknown exercise: ' + key);
  return {
    id: key, title: title || source.name, instruction, optional,
    type: 'drill', reference: 'Generated 2D · ' + source.subject,
    exercise: source.category, feedback: 'Existing drill score and accuracy', url: source.url
  };
}
function study(id, title, instruction, reference, preset, time, intervals, visual = false) {
  const query = new URLSearchParams({reference: preset, time, intervals});
  return {
    id, title, instruction, type: visual ? 'visual' : 'study',
    reference, exercise: 'Observation', feedback: visual ? 'Visual comparison · no automatic grade' : 'Line-placement accuracy · not completeness',
    url: 'quick_sketch.html?' + query
  };
}
function tool(id,title,instruction,url,reference) {
  return {id,title,instruction,url,reference,exercise:'Open study',type:'tool',optional:true,feedback:'Self-review · not tracked'};
}
export const chapters = [
  {
    id: 'control', title: 'Control the mark', subtitle: 'Dexterity', principle: 'Put the pencil exactly where you intend.',
    icon: 'point', color: '#577465', focus: 'Accuracy before speed. Use a light grip and complete each line in one deliberate motion.',
    lessons: [
      drill('dexterity_point_drill_large','Place the point','Tap large targets with your stylus.'),
      drill('dexterity_lines','Straight strokes','Follow the full line from end to end.'),
      drill('dexterity_triangles','Corners and direction','Trace three edges without drifting at the corners.'),
      drill('dexterity_contours','Curved strokes','Follow C and S curves with steady motion.'),
      drill('dexterity_ellipses','Continuous curves','Trace rotating ellipses without losing their axis.'),
      drill('dexterity_point_drill','Smaller targets','Reduce the target size for finer control.',true),
      drill('dexterity_point_drill_small','Precision points','Challenge fine placement only after accuracy is steady.',true),
      drill('peripherals_points','Peripheral placement','Keep your eye on the center and tap the surrounding points.',true)
    ]
  },
  {
    id: 'measure', title: 'See accurately', subtitle: 'Observation', principle: 'Judge what is there before you draw it.',
    icon: 'angle', color: '#a47543', focus: 'Compare relationships: angle, proportion, value, then hue and chroma.',
    lessons: [
      drill('angles_10','Judge an angle','Estimate the inclination in ten-degree steps.'),
      drill('dexterity_values','Match a value','Separate lightness from color.'),
      drill('dexterity_color','Match a color','Adjust hue, value and chroma against the visible swatch.'),
      drill('angles_5','Finer angle judgment','Try five-degree steps when the larger differences are easy.',true),
      tool('observe-square','Copy a visible shape','Draw the square beside the reference, then compare.','observation.html','Generated square')
    ]
  },
  {
    id: 'recall', title: 'Hold the image', subtitle: 'Memory', principle: 'Study the relationships and retain them after the reference disappears.',
    icon: 'recall', color: '#76658e', focus: 'Remember the location and relationship, not the individual movement of your hand.',
    lessons: [
      drill('point_drill_05','Recall a single point','Look for half a second and place the missing point.'),
      drill('two_points','Recall two points','Remember their separation and direction.'),
      drill('memory_lines','Recall a line','Recreate its angle, length and position.'),
      drill('memory_values','Recall value','Match a gray after the swatch disappears.'),
      drill('memory_color','Recall color','Bring hue, value and chroma back from memory.'),
      drill('three_points','Three-point map','Remember a set of three landmarks.',true),
      drill('four_points','Four-point map','Retain four independent landmarks.',true),
      drill('point_drill_025','Faster recall','Shorten the exposure to a quarter second.',true),
      drill('point_drill_01','Flash recall','Challenge recall with a tenth-second exposure.',true)
    ]
  },
  {
    id: 'shape', title: 'Build the contour', subtitle: 'Shape', principle: 'Turn isolated marks into measured silhouettes.',
    icon: 'shape', color: '#4e758d', focus: 'Start with the envelope and extreme points. Resolve the large angles before small curves.',
    lessons: [
      drill('memory_triangles','Recall a triangle','Place its three corners, then connect them.'),
      drill('dexterity_quadrilaterals','Trace a quadrilateral','Maintain control through four-sided forms.'),
      drill('memory_quadrilaterals','Recall a quadrilateral','Rebuild the four relationships from memory.'),
      drill('memory_ellipses','Recall an ellipse','Preserve angle, width and height.'),
      drill('memory_contours','Recall a contour','Capture the large rhythm of the line.'),
      drill('complex_shapes','Recall complex shapes','Combine straight and curved changes into one outline.'),
      drill('dexterity_complex_shapes','Trace complex contours','Return to tracing if execution is the difficulty.',true)
    ]
  },
  {
    id: 'reference', title: 'Draw from references', subtitle: 'Transfer', principle: 'Apply the same habits to actual drawings and masterworks.',
    icon: 'study', color: '#a25c48', focus: 'Choose the largest shape, relative landmarks and contour. Compare what you actually drew, rather than what you meant to draw.',
    lessons: [
      study('quick-vector','Vector observation','Copy simplified line studies without tracing.','Vector studies','vector-studies',45,3),
      study('quick-master','Masterwork feature studies','Study an eye, nose, mouth, ear or head. Compare the envelope and large shadow shape to the painting.','Old Master paintings','old-master-all',90,3,true),
      tool('browse-references','Explore the collection','Look closely at a feature with no timer.','reference_library.html','Old Master referenced crops & 3D models'),
      tool('free-canvas','Freehand study','Use the canvas independently to rehearse a difficult contour.','drawing_canvas.html','Choose your own reference')
    ]
  },
  {
    id: 'form', title: 'Draw form in space', subtitle: 'Capstone', principle: 'Turn what you see in three dimensions into an accurate drawing.',
    icon: 'cube', color: '#3c5b58', focus: 'Find the outer envelope, receding edges, angles, axes and shape of the shadow first. The grade checks line placement, not artistic completeness.',
    lessons: [
      study('quick-cube','Rotated cube','Draw several orientations; compare visible edges and proportions.','3D cube','basic-forms',60,3),
      study('quick-model','Draw a 3D model','Import a simple model, then a bust or complex form. Draw from a fixed pose, review and repeat.','Your imported 3D model','upload',120,3),
      tool('rotate-model','Inspect a model','Rotate and relight a model before the timed study.','reference_library.html','3D model library')
    ]
  }
];
export const coreLessons = chapters.flatMap(c => c.lessons).filter(l => !l.optional);
export function lessonURL(lesson) {
  const [path,query = ''] = lesson.url.split('?');
  const params = new URLSearchParams(query); params.set('from','training');
  return path + '?' + params.toString();
}
export function recommendedLesson(summaries) {
  return coreLessons.find(l => !summaries[l.id]?.total) || coreLessons.find(l => l.type === 'drill' && !summaries[l.id]?.consistent) || coreLessons.at(-1);
}
