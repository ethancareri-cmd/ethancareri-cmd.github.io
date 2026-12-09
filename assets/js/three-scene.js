import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function initScene({ canvas, modelPath, fallbackColor = 0x023B2C, autoRotateSpeed = 0.6, cameraZ = 3.2 }) {
  const scene = new THREE.Scene();
  const initW = canvas.clientWidth || 1;
  const initH = canvas.clientHeight || 1;
  const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.1, 100);
  camera.position.set(0, 0.5, 2.5);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(initW, initH, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene.add(camera);

  camera.add(new THREE.AmbientLight(0xffffff, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 4, 5);
  camera.add(key);

  const fill = new THREE.DirectionalLight(0xDFCEB2, 0.6);
  fill.position.set(-3, 2, 2);
  camera.add(fill);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = autoRotateSpeed;
  controls.minPolarAngle = Math.PI / 2.5;
  controls.maxPolarAngle = Math.PI / 1.8;
  controls.target.set(0, 0.3, 0);

  const group = new THREE.Group();
  scene.add(group);

  const loader = new GLTFLoader();
  loader.load(
    modelPath,
    (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;

      const scale = 3.5 / maxDim;
      model.scale.setScalar(scale);

      model.position.x = -center.x * scale;
      model.position.y = (-center.y * scale) - 0.8;
      model.position.z = -center.z * scale;

      group.add(model);
    },
    undefined,
    () => {
      const geo = new THREE.IcosahedronGeometry(1, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: fallbackColor, roughness: 0.35, metalness: 0.15, flatShading: true
      });
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
      const wire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.05, 0),
        new THREE.MeshBasicMaterial({ color: 0xDFCEB2, wireframe: true, transparent: true, opacity: 0.4 })
      );
      group.add(wire);
    }
  );

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  let mouseX = 0, mouseY = 0;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width - 0.5) * 0.3;
    mouseY = ((e.clientY - r.top) / r.height - 0.5) * 0.2;
  });

  function animate() {
    resize();
    group.rotation.y += (mouseX - group.rotation.y * 0.05) * 0.02;
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  return { scene, camera, renderer, group };
}
