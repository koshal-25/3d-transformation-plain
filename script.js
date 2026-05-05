/**
 * ═══════════════════════════════════════════════════════════════
 *  3D Transform Studio — script.js
 *  Three.js r128 · No framework dependencies
 * ═══════════════════════════════════════════════════════════════
 *
 *  Architecture:
 *    1. Scene setup  — renderer, camera, scene, lights
 *    2. Object       — geometry + material + mesh creation
 *    3. Orbit        — OrbitControls for mouse/touch navigation
 *    4. Transform    — apply & read slider values onto mesh
 *    5. UI           — wire up every control, readout, buttons
 *    6. Animation    — requestAnimationFrame loop
 *    7. Resize       — responsive canvas handling
 */

'use strict';

/* ──────────────────────────────────────────────────────────────
   SECTION 1 — Scene Setup
   ────────────────────────────────────────────────────────────── */

const canvas  = document.getElementById('three-canvas');
const wrapper = document.getElementById('canvas-wrapper');

// Renderer: antialiased, alpha background so our CSS gradient shows through
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled  = true;
renderer.shadowMap.type     = THREE.PCFSoftShadowMap;
renderer.outputEncoding     = THREE.sRGBEncoding;

// Camera: perspective, positioned slightly above and in front
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
camera.position.set(0, 2, 6);

// Scene
const scene = new THREE.Scene();

// Grid helper — adds depth cue without clutter
const grid = new THREE.GridHelper(20, 40, 0x1a2030, 0x111620);
grid.position.y = -1.6;
scene.add(grid);

/* ──────────────────────────────────────────────────────────────
   SECTION 2 — Lighting
   Three-point rig: ambient fill + key directional + rim light
   ────────────────────────────────────────────────────────────── */

// Ambient: soft fill so shadows aren't pitch black
const ambientLight = new THREE.AmbientLight(0x1a2040, 0.8);
scene.add(ambientLight);

// Key light: main directional, casts shadows
const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
keyLight.position.set(5, 8, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far  = 50;
keyLight.shadow.camera.left = keyLight.shadow.camera.bottom = -10;
keyLight.shadow.camera.right = keyLight.shadow.camera.top  = 10;
scene.add(keyLight);

// Rim light: coloured back light for depth & drama
const rimLight = new THREE.DirectionalLight(0x00e5ff, 0.6);
rimLight.position.set(-4, 3, -5);
scene.add(rimLight);

// Fill light: warm bounce from below-right
const fillLight = new THREE.PointLight(0xff6b35, 0.4, 20);
fillLight.position.set(3, -2, 2);
scene.add(fillLight);

/* ──────────────────────────────────────────────────────────────
   SECTION 3 — Object (mesh) System
   Supports cube, sphere, torus knot — cycle with Shape button
   ────────────────────────────────────────────────────────────── */

// Available geometry factories
const GEOMETRIES = [
  () => new THREE.BoxGeometry(1.5, 1.5, 1.5, 3, 3, 3),          // Cube
  () => new THREE.SphereGeometry(0.9, 64, 64),                    // Sphere
  () => new THREE.TorusKnotGeometry(0.7, 0.28, 128, 24),          // Knot
  () => new THREE.OctahedronGeometry(1.1, 2),                     // Octahedron
];
const SHAPE_NAMES = ['Cube', 'Sphere', 'Torus Knot', 'Octahedron'];
let shapeIndex = 0;

// Shared material — metallic cyan tint
const material = new THREE.MeshStandardMaterial({
  color:     0x1a9fff,
  metalness: 0.55,
  roughness: 0.28,
  envMapIntensity: 0.6,
});

// Shadow receiver plane (invisible except for shadow)
const shadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.ShadowMaterial({ opacity: 0.25 })
);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.y = -1.6;
shadowPlane.receiveShadow = true;
scene.add(shadowPlane);

// Build mesh from current geometry
let mesh;
function createMesh() {
  if (mesh) {
    // Dispose old geometry to free GPU memory
    mesh.geometry.dispose();
    scene.remove(mesh);
  }
  mesh = new THREE.Mesh(GEOMETRIES[shapeIndex](), material);
  mesh.castShadow  = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}
createMesh();

/* ──────────────────────────────────────────────────────────────
   SECTION 4 — Orbit Controls
   Lets the user tumble / zoom the camera independently of the
   object's own transform.
   ────────────────────────────────────────────────────────────── */

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping  = true;       // smooth inertial feel
controls.dampingFactor  = 0.06;
controls.minDistance    = 1.5;
controls.maxDistance    = 20;
controls.enablePan      = true;
controls.panSpeed       = 0.6;
controls.rotateSpeed    = 0.7;
controls.zoomSpeed      = 1.0;

/* ──────────────────────────────────────────────────────────────
   SECTION 5 — Transform State & Application
   All transform values live in one plain object.
   applyTransforms() writes them to the mesh each frame.
   ────────────────────────────────────────────────────────────── */

const DEG2RAD = Math.PI / 180;

// Central transform state
const T = {
  translate: { x: 0, y: 0, z: 0 },
  rotate:    { x: 0, y: 0, z: 0 },     // degrees for human readability
  scale:     { x: 1, y: 1, z: 1 },
};

/**
 * Writes T → mesh transform properties.
 * Called every animation frame so it is always in sync.
 */
function applyTransforms() {
  // Translation: directly sets world position
  mesh.position.set(T.translate.x, T.translate.y, T.translate.z);

  // Rotation: Three.js uses radians, we store degrees in T
  mesh.rotation.set(
    T.rotate.x * DEG2RAD,
    T.rotate.y * DEG2RAD,
    T.rotate.z * DEG2RAD
  );

  // Scale: non-uniform — each axis independent
  mesh.scale.set(T.scale.x, T.scale.y, T.scale.z);
}

/* ──────────────────────────────────────────────────────────────
   SECTION 6 — UI Wiring
   ────────────────────────────────────────────────────────────── */

// Helpers to grab DOM elements
const $ = (id) => document.getElementById(id);

// Slider → state → output label mapping
const sliders = [
  // [slider id, output id, T-group, T-axis, formatter]
  ['tx', 'tx-val', 'translate', 'x', v => v.toFixed(2)],
  ['ty', 'ty-val', 'translate', 'y', v => v.toFixed(2)],
  ['tz', 'tz-val', 'translate', 'z', v => v.toFixed(2)],
  ['rx', 'rx-val', 'rotate',    'x', v => `${Math.round(v)}°`],
  ['ry', 'ry-val', 'rotate',    'y', v => `${Math.round(v)}°`],
  ['rz', 'rz-val', 'rotate',    'z', v => `${Math.round(v)}°`],
  ['sx', 'sx-val', 'scale',     'x', v => v.toFixed(2)],
  ['sy', 'sy-val', 'scale',     'y', v => v.toFixed(2)],
  ['sz', 'sz-val', 'scale',     'z', v => v.toFixed(2)],
];

// Wire up standard sliders
sliders.forEach(([sid, oid, group, axis, fmt]) => {
  const slider = $(sid);
  const output = $(oid);
  slider.addEventListener('input', () => {
    const val = parseFloat(slider.value);
    T[group][axis] = val;
    output.textContent = fmt(val);
  });
});

// ── Uniform Scale slider
// Drives all three scale axes simultaneously
const suSlider = $('su');
const suVal    = $('su-val');
suSlider.addEventListener('input', () => {
  const v = parseFloat(suSlider.value);
  // Apply to all three axes (uniform scale)
  T.scale.x = T.scale.y = T.scale.z = v;
  suVal.textContent = `${v.toFixed(2)}×`;
  // Also sync the individual scale sliders visually
  ['sx','sy','sz'].forEach(id => { $(id).value = v; });
  $('sx-val').textContent = v.toFixed(2);
  $('sy-val').textContent = v.toFixed(2);
  $('sz-val').textContent = v.toFixed(2);
});

// When individual scale sliders move, clear uniform slider highlight
['sx','sy','sz'].forEach(id => {
  $(id).addEventListener('input', () => {
    // Uniform slider shows average — optional visual feedback
    const avg = (T.scale.x + T.scale.y + T.scale.z) / 3;
    suSlider.value = avg.toFixed(2);
    suVal.textContent = `${avg.toFixed(2)}×`;
  });
});

// ── Wireframe Toggle
const btnWireframe = $('btn-wireframe');
let wireframe = false;
btnWireframe.addEventListener('click', () => {
  wireframe = !wireframe;
  material.wireframe = wireframe;
  btnWireframe.classList.toggle('active', wireframe);
});

// ── Shape Cycle Button
const btnShape = $('btn-shape');
btnShape.addEventListener('click', () => {
  shapeIndex = (shapeIndex + 1) % GEOMETRIES.length;
  createMesh();
  // Re-apply current transforms to new mesh immediately
  applyTransforms();
  // Show shape name briefly in topbar
  btnShape.textContent = `${SHAPE_NAMES[shapeIndex]} ↻`;
  clearTimeout(btnShape._t);
  btnShape._t = setTimeout(() => { btnShape.textContent = 'Shape ↻'; }, 1500);
});

// ── Reset Button
// Returns all transforms to identity and syncs all sliders/outputs
$('btn-reset').addEventListener('click', resetAll);

function resetAll() {
  // Reset transform state
  T.translate = { x: 0, y: 0, z: 0 };
  T.rotate    = { x: 0, y: 0, z: 0 };
  T.scale     = { x: 1, y: 1, z: 1 };

  // Sync sliders back to defaults
  sliders.forEach(([sid, oid, group, axis, fmt]) => {
    const defaultVal = (group === 'scale') ? 1 : 0;
    $(sid).value = defaultVal;
    $(oid).textContent = fmt(defaultVal);
  });

  // Sync uniform scale slider
  suSlider.value     = 1;
  suVal.textContent  = '1.00×';

  // Animate camera back to default position
  animateCameraReset();
}

// Smooth camera reset animation
function animateCameraReset() {
  const startPos    = camera.position.clone();
  const targetPos   = new THREE.Vector3(0, 2, 6);
  const startTarget = controls.target.clone();
  const targetTarget= new THREE.Vector3(0, 0, 0);
  let   progress    = 0;
  const DURATION    = 600; // ms
  const startTime   = performance.now();

  function step(now) {
    progress = Math.min((now - startTime) / DURATION, 1);
    const t  = easeOutCubic(progress);
    camera.position.lerpVectors(startPos, targetPos, t);
    controls.target.lerpVectors(startTarget, targetTarget, t);
    controls.update();
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

/* ──────────────────────────────────────────────────────────────
   SECTION 7 — Readout HUD
   Live display of current transform values
   ────────────────────────────────────────────────────────────── */

const readoutPos = $('readout-pos');
const readoutRot = $('readout-rot');
const readoutScl = $('readout-scl');

function updateReadout() {
  const p = T.translate;
  const r = T.rotate;
  const s = T.scale;
  readoutPos.textContent =
    `POS  ${p.x >= 0 ? ' ' : ''}${p.x.toFixed(2)} / ${p.y >= 0 ? ' ' : ''}${p.y.toFixed(2)} / ${p.z >= 0 ? ' ' : ''}${p.z.toFixed(2)}`;
  readoutRot.textContent =
    `ROT  ${Math.round(r.x)}° / ${Math.round(r.y)}° / ${Math.round(r.z)}°`;
  readoutScl.textContent =
    `SCL  ${s.x.toFixed(2)} / ${s.y.toFixed(2)} / ${s.z.toFixed(2)}`;
}

/* ──────────────────────────────────────────────────────────────
   SECTION 8 — Responsive Renderer Sizing
   ────────────────────────────────────────────────────────────── */

function onResize() {
  const w = wrapper.clientWidth;
  const h = wrapper.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', onResize);
onResize(); // initial call

/* ──────────────────────────────────────────────────────────────
   SECTION 9 — Animation Loop
   Everything that needs to run every frame goes here.
   ────────────────────────────────────────────────────────────── */

// Subtle auto-spin Y when user isn't dragging
let autoSpin = true;
controls.addEventListener('start', () => { autoSpin = false; });
controls.addEventListener('end',   () => {
  // Resume auto-spin 3 s after user releases control
  clearTimeout(autoSpin._t);
  autoSpin._t = setTimeout(() => { autoSpin = true; }, 3000);
});

function animate() {
  requestAnimationFrame(animate);

  // Gentle idle rotation when untouched
  if (autoSpin) {
    T.rotate.y = (T.rotate.y + 0.18) % 360;
    // Sync slider without firing input event (no infinite loop)
    const ry = document.getElementById('ry');
    ry.value = T.rotate.y;
    $('ry-val').textContent = `${Math.round(T.rotate.y)}°`;
  }

  // Write transforms to mesh
  applyTransforms();

  // Update HUD
  updateReadout();

  // Update orbit controls (required for damping)
  controls.update();

  // Render
  renderer.render(scene, camera);
}

animate();

/* ──────────────────────────────────────────────────────────────
   SECTION 10 — Keyboard Shortcuts  (bonus UX)
   R = Reset, W = Wireframe, S = cycle Shape
   ────────────────────────────────────────────────────────────── */

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return; // don't intercept slider focus
  switch (e.key.toLowerCase()) {
    case 'r': resetAll(); break;
    case 'w': btnWireframe.click(); break;
    case 's': btnShape.click(); break;
  }
});
