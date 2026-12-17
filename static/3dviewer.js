import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';

const host = document.querySelector('#assembly-viewer');
const resetButton = document.querySelector('#model-reset');

if (!host) {
    throw new Error('3D viewer container not found');
}

const status = host.querySelector('.model-viewer__status');

let scene;
let camera;
let renderer;
let controls;
let defaultCameraPosition;
let defaultTarget;

try {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D model of the tAqua assembly');
    renderer.domElement.setAttribute('role', 'img');
    host.appendChild(renderer.domElement);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3;
    controls.maxDistance = 18;
    controls.screenSpacePanning = true;

    scene.add(new THREE.HemisphereLight(0xddefff, 0x77777d, 2.8));
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 8, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 1.15);
    fillLight.position.set(-5, 2, 6);
    scene.add(fillLight);

    const reflectedLight = new THREE.DirectionalLight(0x78b2f5, 0.35);
    reflectedLight.position.set(-6, 3, -5);
    scene.add(reflectedLight);
} catch (error) {
    showStatus(error instanceof Error ? error.message : 'Unable to start the 3D viewer.', true);
    throw error;
}

function showStatus(message, isError = false) {
    if (!status) return;
    status.dataset.error = String(isError);
    status.innerHTML = `<span>${isError ? '' : '<span class="model-viewer__spinner" aria-hidden="true"></span>'}${message}</span>`;
}

function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
}

function resetView() {
    if (!defaultCameraPosition || !defaultTarget) return;
    camera.position.copy(defaultCameraPosition);
    controls.target.copy(defaultTarget);
    controls.update();
}

const mtlLoader = new MTLLoader();
mtlLoader.load(
    '3D/assembly.mtl',
    (materials) => {
        materials.preload();
        const objLoader = new OBJLoader();
        objLoader.setMaterials(materials);
        objLoader.load(
            '3D/assembly.obj',
            (object) => {
                const box = new THREE.Box3().setFromObject(object);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                const largestDimension = Math.max(size.x, size.y, size.z);

                if (largestDimension === 0) {
                    showStatus('The 3D assembly has no visible geometry.', true);
                    return;
                }

                const scale = 4.5 / largestDimension;
                object.scale.setScalar(scale);
                object.position.sub(center).multiplyScalar(scale);

                const normalizedBox = new THREE.Box3().setFromObject(object);
                const normalizedSize = normalizedBox.getSize(new THREE.Vector3());
                const groundY = normalizedBox.min.y - 0.12;

                object.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });
                scene.add(object);

                const grid = new THREE.GridHelper(12, 24, 0x78b2f5, 0x55575d);
                grid.position.y = groundY;
                grid.material.opacity = 0.28;
                grid.material.transparent = true;
                scene.add(grid);

                const ground = new THREE.Mesh(
                    new THREE.CircleGeometry(6.5, 64),
                    new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.24 })
                );
                ground.rotation.x = -Math.PI / 2;
                ground.position.y = groundY - 0.01;
                ground.receiveShadow = true;
                scene.add(ground);

                const distance = (4.5 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * 1.25;
                defaultTarget = new THREE.Vector3(0, normalizedSize.y * 0.08, 0);
                defaultCameraPosition = new THREE.Vector3(distance * 0.72, distance * 0.52, distance * 0.72);
                resetView();
                controls.minDistance = Math.max(2, distance * 0.42);
                controls.maxDistance = distance * 2.5;

                if (resetButton) resetButton.disabled = false;
                status?.setAttribute('data-ready', 'true');
                setTimeout(() => status?.remove(), 300);
            },
            undefined,
            (error) => showStatus(`Unable to load the 3D assembly: ${error?.message || 'unknown error'}`, true)
        );
    },
    undefined,
    (error) => showStatus(`Unable to load 3D materials: ${error?.message || 'unknown error'}`, true)
);

if (resetButton) resetButton.addEventListener('click', resetView);

const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(host);
resize();

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();
