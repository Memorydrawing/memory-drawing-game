# Artist Trainer

by Sawyer Wall

Artist Trainer is a small browser game where you try to memorize and recreate randomly generated shapes.

## Running the Game

1. Open `index.html` in any modern web browser. No build step or server is required—just open the file directly.
2. The menu provides buttons for **Tutorial**, **Drills**, **Scenarios**, and **About**. The Drills menu combines memorization and dexterity exercises and includes a search bar and tag filter dropdown.

## Basic Controls

- **Time (sec)** – How long the shape stays visible before you draw.
- **Sides** – The number of sides of the polygon (or pick *Point* or *Line Segment*).
- **Size** – Small, Medium, or Big shapes.
- **Grid** – Show an optional grid on the canvas.
- **Point-to-Point / Freehand** – Toggle how you draw. Point-to-point lets you place dots; freehand lets you draw with the pointer.
  In freehand mode, once you release your line a tone plays indicating how close your drawing was to the hidden shape.
- **Highest/Lowest/Left-most/Right-most** – When checked, these reference points of the shape will remain visible while you draw.
- **New Shape** – Generate a new random shape.
- **Previous Shape** – View the last shape again.
- **Retry Shape** – Try drawing the current shape again.

When you are done drawing, the original shape is revealed so you can compare.

## Dependencies

The existing drawing drills use HTML5 and JavaScript. **References → 3D Models**
uses a bundled copy of Three.js and needs a browser with WebGL 2 support.
It opens directly from `viewport3d.html`, with no server or CDN required.

### 3D Viewport experiment

The reference and one compact control panel form a centered workspace. The panel
groups Model, Camera, and Lighting controls; a Help button opens the full
instructions. Model filenames sit above the red outlined viewport, and light /
background color pickers share one row.

- Upload a ZIP directly, or one GLB, glTF, OBJ, or STL model. ZIP files are
  unpacked locally, including ZIPs inside other ZIPs, nested folders, and glTF
  companion files. If an
  archive contains several models, a dropdown lets you choose one. Standard,
  unencrypted ZIPs up to 100 MB (250 MB of extracted model files) are supported.
  For loose glTF files, select their `.bin` and texture
  files in the same selection. GLB is the simplest single-file option.
- Drag with one finger to orbit, pinch to zoom, or move two fingers to pan.
  Mouse controls are left-drag, scroll, and right-drag respectively.
- **Reset View** fits the model back into the frame.
- **Lens** selects a 15, 24, 35, 50, 85, or 135 mm full-frame-equivalent view,
  using the center crop for the square viewport. Lens changes refit the model
  by adjusting camera distance: wider lenses view it from closer up; longer
  lenses from farther away. These are ideal perspective lenses without barrel
  distortion or depth-of-field blur.
- **Random Orientation** gives the model a random 3D orientation, including tilt,
  and fits it back into the frame.
- Roll the **Lighting** sphere with one finger to move the light around the
  model. Swipes continue around the full sphere, including the back, top, and
  underside. The sphere preview shows the current direction relative to your
  view. You can also use arrow keys when the sphere is focused.
- Choose **Light color** and adjust **Brightness** from 0–200%. **Reset Light**
  restores a white light above and in front of your current view. A gentle fixed
  fill keeps the model visible when the key light is dimmed or behind it.
- Choose **Background color** with the same color picker to change the viewport
  background.
- **Randomize Lighting** picks a new light direction, color, and brightness
  (30–200%) and updates the sphere and controls to match.
- OBJ/STL use a neutral material; glTF/GLB retain supported materials/textures.
  Draco/Meshopt-compressed geometry and KTX2 textures are not supported yet.
- Imports are local, are not uploaded, and are not retained after reload.

The experiment deliberately has no timer or automatic interval changes.
For development, use `npm ci`, `npm run build:3d`, and `npm test`. Commit the
generated `viewport3d.bundle.js` and its legal notice after changing the viewport
source. See `vendor/README.md` for dependency and license details.

### Lines view

**References → 3D Models → Lines** replaces the shaded model in the same
viewport with black lines on white for the
visible outer contour and the main light's form-shadow boundary. It shares the
same model and camera, updating after orbiting, importing, lens changes, random
orientation, and light changes. Drag to rotate and pinch to zoom in either view. Turn the switch off to return
to the shaded model, preserving the model,
camera, lighting and line settings. Old Contour Study links open this mode
automatically.

The line pass uses depth-tested visible surface normals and a light-facing mask,
then extracts silhouette and light/shadow transitions on the GPU. Hidden surfaces
do not draw through the model. Cast shadows, texture markings, and drawing/scoring
are outside this first experiment.

**Light-side planes** adds selected plane changes across the light, with a
broader and more sensitive range of detection. **Plane detail** tunes the minimum plane angle, proximity
to shadow, and light-value difference. Lower values keep only stronger, darker
plane changes; higher values include more detail. Disabling the option restores
the contour and form-shadow-only view.
Surface-normal filtering removes small scan noise, and a binary gap-closing pass
produces connected, strengthened black strokes with no gray shader output.

## License

### Quick-sketch experiment

**Exercises → Quick-sketch** has setup, active, and review phases. Choose
seconds per pose (1–3600), the number of timed intervals (1–1000), and a reference.
Cube is the initial model; each uploaded GLB/glTF/OBJ/STL or nested ZIP model gets
its own dropdown entry, with companion files retained. The small setup preview
supports touch orbit, zoom and pan. Vector studies provides a small demonstration
collection of normalized polylines; Bargue plates remains a disabled placeholder
until actual vector plates are added.

Start opens two fixed 500 × 500 study viewports: reference and drawing. Pencil,
eraser, separate sizes, undo/redo and undoable clear mirror the Canvas Tool.
Each interval starts with a randomized 3D orientation or a randomly selected
vector study (no immediate repeats when the collection has several plates).
References remain fixed during the interval. Four small translucent blue dots
on the drawing surface mark the reference’s screen-space top, bottom, left and
right extrema. This separate overlay follows each pose and is excluded from
stroke capture, erasing, undo history and grading. The countdown begins after the
reference is ready, supports Pause/Resume, and pauses when the page is hidden.
Finish & review saves the current partial attempt; Return to setup cancels it.

Every completed interval captures the drawing and grades its visible ink pixels.
For 3D references, a matching black/white contour mask is generated from the same
camera, orientation and light, with shadow tone excluded. Vector references use
point-to-segment projection. Sections within four pixels of reference lines are
green; others are red, using the shared accuracy calculation. The percentage
measures line placement, not how completely the reference was drawn. Blank
attempts score zero. Erased ink does not count.

Review lists all attempts in order with individual and mean accuracy. Open an
attempt to inspect colored lines over the grading lines. Thumbnails and expanded
attempts use the identical graded overlay.
Uploads and attempts stay in memory for the session; reloading clears them.
Run `npm run build:quick-sketch` and `npm run build:3d` after shared source changes.

### Old Master reference studies (Quick-sketch)

Open Exercises → Quick-sketch, then choose one of the Old Master study categories in the existing reference dropdown. Select your interval length and count as usual. The reference panel uses the original-resolution cropped painting image; studies use the existing drawing tools and visual review rather than a contour accuracy score. The dataset is in `assets/old-masters`.

### Reference Library

Browse Old Master image details by feature, museum or artist; click any image for a full-size view and museum attribution. Choose 3D Models to access the cube, sphere, cylinder, cone and pyramid in the integrated viewport. Upload OBJ, STL, GLB, glTF or ZIP models (select companion files together). Imported models are stored in this browser's IndexedDB when available, not uploaded to a server. The former 3D Viewport link redirects into the model tab.

## Progression (first iteration)

The home menu contains four options: Exercises (including drills, Quick-sketch, and scenarios), References (image and model libraries), Progression (guided path and practice history), and Canvas (freehand drawing). Open Progression to access `training_path.html`. Its curriculum is intentionally
separate from the exercise engine:

- **Reference:** generated 2D targets, vector line studies, the Old Master image
  collection, and rendered or imported 3D models.
- **Exercise:** the action requested of the artist (trace, estimate, copy, recall,
  or sustained observation) and constraints such as time and target tolerance.
- **Canvas:** the drawing surface and input tools, independent of the reference
  and exercise. Existing canvases remain in place for this iteration.
- **Review and progression:** existing graders report results; the path records
  completed practice under the current local player name. No global skill score
  is claimed. Old Master studies receive visual review, and Quick-sketch
  placement accuracy is not completeness.

`training_curriculum.js` is the editable map. A chapter introduces control,
visual judgment, memory, contour, reference studies, or spatial form.
Core lessons are suggested sequentially; optional practice is always available.
A lesson is introduced only after a recorded exercise result or a nonblank
Quick-sketch session reaches review. Three consecutive recorded drill runs at
85% or higher are a **provisional consistency benchmark**, not an unlock or a
measure of overall drawing ability. History is independent of legacy high
scores, local to the browser/player, and stores up to 100 recent runs per drill.

The next engineering step is to unify the reference provider, exercise
configuration, canvas and grading interfaces gradually. In particular, add
direct copy and delayed recall modes that can reuse the same reference; a
coverage/completeness measure for line grading; and separately calibrated
accuracy goals for each training task. Do not replace the existing rendering,
drill scoring or drawing tools just to fit the map.
