import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function initModelViewer({ canvas, modelPath, color = 0x2f5d4f, autoRotateSpeed = 1.4, rotX = null, rotY = 0, rotZ = 0 }) {
  const deg = (d) => (d * Math.PI) / 180;
  const scene = new THREE.Scene();
  const w = canvas.clientWidth || 1;
  const h = canvas.clientHeight || 1;
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.01, 2000);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene.add(camera);
  camera.add(new THREE.AmbientLight(0xffffff, 0.85));
  const key = new THREE.DirectionalLight(0xffffff, 1.25);
  key.position.set(3, 5, 4);
  camera.add(key);
  const fill = new THREE.DirectionalLight(0xDFCEB2, 0.55);
  fill.position.set(-4, 1, 2);
  camera.add(fill);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = autoRotateSpeed;

  const group = new THREE.Group();
  scene.add(group);

  const ext = modelPath.split('.').pop().toLowerCase();
  const stdMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1 });

  const effRotX = rotX !== null ? rotX : (ext === 'stl' ? -90 : 0);

  function frame(object3d) {
    object3d.rotation.set(deg(effRotX), deg(rotY), deg(rotZ));
    const box = new THREE.Box3().setFromObject(object3d);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 1.8 / maxDim;
    object3d.scale.setScalar(scale);
    const centered = new THREE.Box3().setFromObject(object3d).getCenter(new THREE.Vector3());
    object3d.position.sub(centered);
    group.add(object3d);
    camera.position.set(2.4, 1.8, 2.6);
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function fallback() {
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), stdMat));
  }

  if (ext === 'glb' || ext === 'gltf') {
    new GLTFLoader().load(modelPath, (g) => frame(g.scene), undefined, fallback);
  } else if (ext === 'stl') {
    new STLLoader().load(modelPath, (geo) => {
      geo.computeVertexNormals();
      frame(new THREE.Mesh(geo, stdMat));
    }, undefined, fallback);
  } else if (ext === 'obj') {
    new OBJLoader().load(modelPath, (obj) => {
      obj.traverse((c) => { if (c.isMesh) c.material = stdMat; });
      frame(obj);
    }, undefined, fallback);
  }

  let mouseX = 0;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width - 0.5) * 0.3;
  });

  let raf;
  function resize() {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (canvas.width !== cw || canvas.height !== ch) {
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
    }
  }
  function animate() {
    resize();
    group.rotation.y += (mouseX - group.rotation.y * 0.05) * 0.02;
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(animate);
  }

  let running = false;
  function start() { if (!running) { running = true; animate(); } }
  function stop() { running = false; cancelAnimationFrame(raf); }
  const vis = new IntersectionObserver(([e]) => { e.isIntersecting ? start() : stop(); }, { threshold: 0.01 });
  vis.observe(canvas);

  return { start, stop };
}
