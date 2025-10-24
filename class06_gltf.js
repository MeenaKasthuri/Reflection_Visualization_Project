import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

let scene, camera, renderer, controls, model;

init();
animate();

function init() {
    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff); // white background

    // Camera
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 2, 6);

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);

    // Lighting - brighter, more neutral
    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambient);

    const directional = new THREE.DirectionalLight(0xffffff, 1.2);
    directional.position.set(5, 10, 5);
    directional.castShadow = true;
    directional.shadow.mapSize.set(2048, 2048);
    scene.add(directional);

    // Reflective floor (mirror plane)
    const mirrorGeometry = new THREE.PlaneGeometry(20, 20);
    const mirror = new Reflector(mirrorGeometry, {
        clipBias: 0.003,
        textureWidth: window.innerWidth * window.devicePixelRatio,
        textureHeight: window.innerHeight * window.devicePixelRatio,
        color: 0xdddddd // light gray tint for realism
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.y = 0;
    mirror.renderOrder = 0;
    scene.add(mirror);

    // Textured overlay floor for realism
    const floorTexture = new THREE.TextureLoader().load('./models/textures/Wet_Floor_Base_Color.png');
    floorTexture.wrapS = floorTexture.wrapT = THREE.RepeatWrapping;
    floorTexture.repeat.set(2, 2);

    const overlayMaterial = new THREE.MeshStandardMaterial({
        map: floorTexture,
        transparent: true,
        opacity: 0.7,
        metalness: 0.4,
        roughness: 0.3
    });

    const overlay = new THREE.Mesh(mirrorGeometry, overlayMaterial);
    overlay.rotation.x = -Math.PI / 2;
    overlay.position.y = 0.01; // slightly above mirror to prevent z-fighting
    overlay.receiveShadow = true;
    overlay.renderOrder = 1;
    scene.add(overlay);

    // Load Vintage Cannon GLB model
    const loader = new GLTFLoader();
    loader.load(
        './models/vintage_cannon_3d_model.glb',
        function (gltf) {
            model = gltf.scene;
            model.traverse((node) => {
                if (node.isMesh) {
                    node.castShadow = true;
                    node.receiveShadow = true;
                    node.material.metalness = 0.2;
                    node.material.roughness = 0.4;
                }
            });

            // Original cannon
            model.position.set(0, 0, 0);
            model.scale.set(1, 1, 1);
            scene.add(model);

            // Reflected cannon (real geometry above reflection)
            const reflectedModel = model.clone();
            reflectedModel.scale.y *= -1; // flip vertically for reflection
            reflectedModel.position.y = -0.02; // slightly below ground
            reflectedModel.traverse((node) => {
                if (node.isMesh) node.material.side = THREE.BackSide;
            });
            scene.add(reflectedModel);
        },
        undefined,
        function (error) {
            console.error('Error loading GLB model:', error);
        }
    );

    // Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1;
    controls.maxDistance = 10;

    window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
