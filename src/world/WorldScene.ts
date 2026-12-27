import * as THREE from 'three';
import type { WorldIsland, WorldNode } from '@/types/world';
import { biomePalette } from './biomes';
import { createLandmark, decorateBiome } from './landmarks';
import { projectPositions } from './layout';

// Share a single WebGL context across the map. Redraw only after a change or a drag.
let renderer: THREE.WebGLRenderer | null | undefined;

function getRenderer() {
	if (renderer !== undefined) return renderer;
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
	renderer = context ? new THREE.WebGLRenderer({ canvas, context, alpha: true }) : null;
	return renderer;
}

export function createScene(island: WorldIsland, nodes: WorldNode[], selected?: string) {
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-3.65, 3.65, 3.65, -3.65, 0.1, 80);
	camera.position.set(0, 12, 18);
	camera.lookAt(0, 0, 0);
	const sun = new THREE.DirectionalLight('#fff3df', 2.55);
	sun.position.set(-7, 12, 6);
	sun.castShadow = true;
	sun.shadow.mapSize.set(1024, 1024);
	scene.add(sun, new THREE.HemisphereLight('#fffaff', '#acb9ec', 2));
	const land = new THREE.Group();
	scene.add(land);
	const palette = biomePalette(island.biome, island.color, island.accent);
	function layer(top: number, base: number, y: number, depth: number, color: string) {
		const mesh = new THREE.Mesh(
			new THREE.CylinderGeometry(top, base, depth, 12),
			new THREE.MeshStandardMaterial({ color, flatShading: true })
		);
		mesh.position.y = y;
		mesh.receiveShadow = true;
		mesh.castShadow = true;
		land.add(mesh);
	}
	layer(3.08, 3.2, 0.22, 0.32, palette.top);
	layer(3.2, 3.1, -0.01, 0.16, palette.accent);
	layer(3.1, 2.55, -0.36, 0.58, palette.soil);
	layer(2.55, 0.7, -1.16, 1.1, palette.rock);
	const stone = new THREE.MeshStandardMaterial({ color: palette.rock, flatShading: true });
	for (let i = 0; i < 13; i++) {
		const shard = new THREE.Mesh(new THREE.DodecahedronGeometry(0.74), stone);
		const r = i === 12 ? 0 : 1.87;
		shard.position.set(r * Math.sin((i * Math.PI) / 6), -1.05, r * Math.cos((i * Math.PI) / 6));
		shard.scale.y = i === 12 ? 2.1 : 0.7 + (i % 3) * 0.35;
		shard.rotation.z = 0.28 * Math.cos(i);
		land.add(shard);
	}
	const decor = decorateBiome(island.biome, palette.accent);
	decor.position.y = 0.38;
	land.add(decor);
	const positions = projectPositions(nodes);
	const models = nodes.map((node, i) => {
		const model = createLandmark(node.landmarkType, node.color ?? palette.prop);
		const scale = Math.min(1.35, 2.7 / Math.sqrt(nodes.length));
		model.scale.setScalar(scale);
		model.position.set(positions[i].x, 0.38, positions[i].y);
		model.rotation.y = -0.32;
		if (selected === node.id) {
			const halo = new THREE.Mesh(
				new THREE.RingGeometry(0.72, 0.82, 40),
				new THREE.MeshBasicMaterial({ color: '#fffde2' })
			);
			halo.rotation.x = -Math.PI / 2;
			halo.position.y = 0.035;
			model.add(halo);
		}
		land.add(model);
		return model;
	});
	return {
		draw(canvas: HTMLCanvasElement, angle: number) {
			const renderer = getRenderer();
			if (!renderer) return null;
			renderer.shadowMap.enabled = true;
			renderer.shadowMap.type = THREE.PCFShadowMap;
			land.rotation.y = angle;
			const size = Math.min(1440, Math.ceil(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
			if (canvas.width !== size) canvas.width = canvas.height = size;
			renderer.setSize(size, size, false);
			renderer.render(scene, camera);
			const ctx = canvas.getContext('2d')!;
			ctx.clearRect(0, 0, size, size);
			ctx.drawImage(renderer.domElement, 0, 0);
			return models.map((model) => {
				const p = model.localToWorld(new THREE.Vector3(0, 0.45, 0)).project(camera);
				return { x: (p.x + 1) * 0.5, y: (1 - p.y) * 0.5 };
			});
		},
		pick(x: number, y: number) {
			const ray = new THREE.Raycaster();
			ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
			const hit = ray.intersectObjects(models, true)[0];
			return hit ? models.findIndex((model) => model === hit.object.parent) : -1;
		},
		dispose() {
			sun.shadow.dispose();
			scene.traverse((object) => {
				if (object instanceof THREE.Mesh) {
					object.geometry.dispose();
					object.material.dispose();
				}
			});
		},
	};
}
