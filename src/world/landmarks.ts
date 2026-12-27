import * as THREE from 'three';

import type { LandmarkType } from '@/types/world';

function mat(color: string, extras?: THREE.MeshStandardMaterialParameters) {
	return new THREE.MeshStandardMaterial({
		color,
		roughness: 0.62,
		metalness: 0.08,
		...extras,
	});
}

function add(
	group: THREE.Group,
	geometry: THREE.BufferGeometry,
	material: THREE.Material,
	position: [number, number, number],
	scale?: [number, number, number]
) {
	const mesh = new THREE.Mesh(geometry, material);
	mesh.position.set(...position);
	if (scale) mesh.scale.set(...scale);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	group.add(mesh);
	return mesh;
}

function tree(group: THREE.Group, x: number, z: number, scale = 1) {
	add(group, new THREE.CylinderGeometry(0.06 * scale, 0.08 * scale, 0.35 * scale, 6), mat('#6b4226'), [
		x,
		0.18 * scale,
		z,
	]);
	add(group, new THREE.ConeGeometry(0.28 * scale, 0.55 * scale, 7), mat('#3f8f4d'), [
		x,
		0.55 * scale,
		z,
	]);
}

export function createLandmark(type: LandmarkType, color?: string): THREE.Group {
	const group = new THREE.Group();
	const tint = color || '#f0c27a';

	switch (type) {
		case 'tower': {
			add(group, new THREE.CylinderGeometry(0.22, 0.28, 1.3, 7), mat(tint), [0, 0.65, 0]);
			add(group, new THREE.ConeGeometry(0.34, 0.38, 7), mat('#ef6f6c'), [0, 1.48, 0]);
			add(group, new THREE.BoxGeometry(0.18, 0.18, 0.08), mat('#fff4d6'), [0, 0.9, 0.24]);
			break;
		}
		case 'workshop': {
			add(group, new THREE.BoxGeometry(0.9, 0.5, 0.7), mat(tint), [0, 0.25, 0]);
			add(group, new THREE.BoxGeometry(1.02, 0.12, 0.82), mat('#8a4b32'), [0, 0.54, 0]);
			add(group, new THREE.CylinderGeometry(0.07, 0.08, 0.4, 6), mat('#6b4a32'), [0.28, 0.72, -0.12]);
			break;
		}
		case 'rocket': {
			add(group, new THREE.CylinderGeometry(0.16, 0.18, 0.85, 8), mat('#f4f1ea'), [0, 0.55, 0]);
			add(group, new THREE.ConeGeometry(0.16, 0.32, 8), mat(tint), [0, 1.12, 0]);
			add(group, new THREE.BoxGeometry(0.08, 0.28, 0.22), mat('#ef6f6c'), [0.18, 0.28, 0]);
			add(group, new THREE.BoxGeometry(0.08, 0.28, 0.22), mat('#ef6f6c'), [-0.18, 0.28, 0]);
			add(group, new THREE.CylinderGeometry(0.28, 0.32, 0.08, 8), mat('#8d99ae'), [0, 0.04, 0]);
			break;
		}
		case 'lantern': {
			add(group, new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), mat('#5c4030'), [0, 0.35, 0]);
			add(
				group,
				new THREE.SphereGeometry(0.16, 10, 10),
				mat(tint, { emissive: tint, emissiveIntensity: 0.85 }),
				[0, 0.78, 0]
			);
			break;
		}
		case 'cottage':
		case 'house': {
			add(group, new THREE.BoxGeometry(0.78, 0.48, 0.64), mat(tint), [0, 0.24, 0]);
			add(group, new THREE.ConeGeometry(0.62, 0.4, 4), mat('#b55239'), [0, 0.66, 0]).rotation.y =
				Math.PI / 4;
			add(group, new THREE.BoxGeometry(0.16, 0.22, 0.04), mat('#5c4030'), [0, 0.14, 0.33]);
			break;
		}
		case 'tree': {
			tree(group, 0, 0, 1.15);
			break;
		}
		case 'park': {
			tree(group, -0.28, 0.1, 0.9);
			tree(group, 0.3, -0.12, 1.05);
			add(group, new THREE.CylinderGeometry(0.42, 0.42, 0.06, 10), mat('#6fbf73'), [0, 0.03, 0]);
			break;
		}
		case 'track': {
			const ring = add(
				group,
				new THREE.TorusGeometry(0.55, 0.08, 8, 24),
				mat(tint),
				[0, 0.08, 0]
			);
			ring.rotation.x = Math.PI / 2;
			add(group, new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16), mat('#7dbe74'), [0, 0.03, 0]);
			break;
		}
		case 'mountain': {
			add(group, new THREE.ConeGeometry(0.7, 1.15, 6), mat('#7f93a3'), [0, 0.55, 0]);
			add(group, new THREE.ConeGeometry(0.28, 0.32, 6), mat('#f4f7fb'), [0, 1.05, 0]);
			break;
		}
		case 'pavilion': {
			add(group, new THREE.CylinderGeometry(0.5, 0.5, 0.08, 8), mat('#d9c7a3'), [0, 0.04, 0]);
			for (const [x, z] of [
				[-0.28, -0.28],
				[0.28, -0.28],
				[-0.28, 0.28],
				[0.28, 0.28],
			] as const) {
				add(group, new THREE.CylinderGeometry(0.04, 0.04, 0.55, 6), mat('#8a5a32'), [x, 0.32, z]);
			}
			add(group, new THREE.ConeGeometry(0.62, 0.28, 8), mat(tint), [0, 0.72, 0]);
			break;
		}
		case 'lighthouse': {
			add(group, new THREE.CylinderGeometry(0.16, 0.22, 1.15, 8), mat(tint), [0, 0.58, 0]);
			add(
				group,
				new THREE.CylinderGeometry(0.2, 0.2, 0.18, 8),
				mat('#ffe08a', { emissive: '#ffcc66', emissiveIntensity: 0.9 }),
				[0, 1.22, 0]
			);
			add(group, new THREE.ConeGeometry(0.24, 0.2, 8), mat('#c44536'), [0, 1.4, 0]);
			break;
		}
		case 'observatory': {
			add(group, new THREE.CylinderGeometry(0.38, 0.42, 0.4, 10), mat(tint), [0, 0.2, 0]);
			add(group, new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#d9e4f2'), [
				0,
				0.4,
				0,
			]);
			add(group, new THREE.CylinderGeometry(0.05, 0.05, 0.45, 6), mat('#8d99ae'), [0.18, 0.62, 0]).rotation.z =
				-0.7;
			break;
		}
		case 'flag': {
			add(group, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), mat('#5c4030'), [0, 0.45, 0]);
			add(group, new THREE.BoxGeometry(0.38, 0.22, 0.03), mat(tint), [0.2, 0.75, 0]);
			break;
		}
		case 'crystal':
		default: {
			add(
				group,
				new THREE.OctahedronGeometry(0.28, 0),
				mat(tint, { emissive: tint, emissiveIntensity: 0.35, metalness: 0.3 }),
				[0, 0.38, 0]
			);
			break;
		}
	}

	group.traverse((child) => {
		if (child instanceof THREE.Mesh) {
			child.castShadow = true;
			child.receiveShadow = true;
		}
	});

	return group;
}

export function decorateBiome(biome: string, paletteAccent: string): THREE.Group {
	const group = new THREE.Group();
	if (biome === 'studio') {
		add(group, new THREE.BoxGeometry(0.5, 0.7, 0.5), mat('#d9a066'), [-2.1, 0.35, -1.6]);
		add(group, new THREE.BoxGeometry(0.4, 1.05, 0.4), mat('#c9844a'), [2.0, 0.52, -1.4]);
		add(group, new THREE.CylinderGeometry(0.08, 0.08, 0.5, 6), mat('#6b4a32'), [1.7, 0.9, 1.6]);
	} else if (biome === 'garden') {
		tree(group, -2.0, -1.5, 1);
		tree(group, 2.1, -1.2, 0.85);
		tree(group, -1.7, 1.8, 0.75);
		add(
			group,
			new THREE.SphereGeometry(0.1, 8, 8),
			mat(paletteAccent, { emissive: paletteAccent, emissiveIntensity: 0.7 }),
			[1.8, 0.55, 1.5]
		);
	} else if (biome === 'peak') {
		add(group, new THREE.ConeGeometry(1.1, 1.4, 6), mat('#7f93a3'), [-1.8, 0.7, -1.5]);
		add(group, new THREE.ConeGeometry(0.4, 0.4, 6), mat('#f4f7fb'), [-1.8, 1.35, -1.5]);
		tree(group, 1.9, 1.5, 0.8);
	} else if (biome === 'harbor') {
		add(
			group,
			new THREE.CylinderGeometry(1.5, 1.5, 0.08, 16),
			mat('#4f8fbf', { metalness: 0.4, roughness: 0.25, transparent: true, opacity: 0.85 }),
			[1.4, 0.02, 1.3]
		);
		add(group, new THREE.BoxGeometry(0.7, 0.12, 0.22), mat('#8a5a32'), [-1.6, 0.08, 1.7]);
	} else {
		tree(group, -1.8, 1.4, 0.9);
		tree(group, 1.7, -1.5, 1);
	}
	return group;
}
