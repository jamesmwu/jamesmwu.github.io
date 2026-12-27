import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import type { WorldConnection, WorldData, WorldIsland, WorldNode } from '@/types/world';
import { biomePalette } from '@/world/biomes';
import { createLandmark, decorateBiome } from '@/world/landmarks';
import { islandPosition, nodeOffset } from '@/world/layout';

export type SceneHit =
	| { kind: 'island'; id: string }
	| { kind: 'node'; id: string; islandId: string }
	| { kind: 'connection'; id: string };

export interface LabelAnchor {
	id: string;
	kind: 'island' | 'node' | 'connection';
	world: THREE.Vector3;
	visible: boolean;
}

interface IslandRecord {
	id: string;
	group: THREE.Group;
	baseY: number;
	phase: number;
	radius: number;
}

interface FlyState {
	active: boolean;
	elapsed: number;
	duration: number;
	fromPos: THREE.Vector3;
	toPos: THREE.Vector3;
	fromTarget: THREE.Vector3;
	toTarget: THREE.Vector3;
}

const OVERVIEW_POS = new THREE.Vector3(0, 16, 26);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);

export class WorldScene {
	readonly labels: LabelAnchor[] = [];

	private readonly renderer: THREE.WebGLRenderer;
	private readonly scene = new THREE.Scene();
	private readonly camera: THREE.PerspectiveCamera;
	private readonly controls: OrbitControls;
	private readonly raycaster = new THREE.Raycaster();
	private readonly pointer = new THREE.Vector2();
	private readonly startedAt = performance.now();
	private lastTick = performance.now();
	private readonly islands = new Map<string, IslandRecord>();
	private readonly nodeGroups = new Map<string, THREE.Group>();
	private readonly connectionMeshes = new Map<string, THREE.Mesh>();
	private readonly clouds: THREE.Group[] = [];
	private readonly stars: THREE.Points;
	private readonly root = new THREE.Group();
	private data: WorldData | null = null;
	private focusedIslandId: string | null = null;
	private hovered: SceneHit | null = null;
	private frame = 0;
	private disposed = false;
	private pointerDown: { x: number; y: number } | null = null;
	private fly: FlyState = {
		active: false,
		elapsed: 0,
		duration: 1.05,
		fromPos: new THREE.Vector3(),
		toPos: new THREE.Vector3(),
		fromTarget: new THREE.Vector3(),
		toTarget: new THREE.Vector3(),
	};

	onHover: ((hit: SceneHit | null) => void) | null = null;
	onSelect: ((hit: SceneHit | null) => void) | null = null;

	constructor(private readonly canvas: HTMLCanvasElement) {
		this.renderer = new THREE.WebGLRenderer({
			canvas,
			antialias: true,
			alpha: false,
		});
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = THREE.PCFShadowMap;
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;

		this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
		this.camera.position.copy(OVERVIEW_POS);

		this.controls = new OrbitControls(this.camera, canvas);
		this.controls.enableDamping = true;
		this.controls.dampingFactor = 0.06;
		this.controls.minDistance = 7;
		this.controls.maxDistance = 48;
		this.controls.maxPolarAngle = Math.PI * 0.48;
		this.controls.target.copy(OVERVIEW_TARGET);

		this.scene.fog = new THREE.FogExp2('#8eb7d8', 0.018);
		this.scene.add(this.root);
		this.addLights();
		this.addSky();
		this.stars = this.addStars();
		this.addClouds();

		this.canvas.addEventListener('pointermove', this.handlePointerMove);
		this.canvas.addEventListener('pointerdown', this.handlePointerDown);
		this.canvas.addEventListener('pointerup', this.handlePointerUp);
		this.canvas.addEventListener('pointerleave', this.handlePointerLeave);

		this.resize();
		this.tick();
	}

	setData(data: WorldData) {
		this.data = data;
		this.rebuild();
	}

	setFocus(islandId: string | null) {
		this.focusedIslandId = islandId;
		if (!islandId) {
			this.flyTo(OVERVIEW_POS, OVERVIEW_TARGET);
			return;
		}
		const island = this.islands.get(islandId);
		if (!island) return;
		const pos = island.group.position;
		this.flyTo(
			new THREE.Vector3(pos.x + 0.2, pos.y + 5.4, pos.z + 8.2),
			new THREE.Vector3(pos.x, pos.y + 0.6, pos.z)
		);
	}

	resize() {
		const width = this.canvas.clientWidth || window.innerWidth;
		const height = this.canvas.clientHeight || window.innerHeight;
		this.camera.aspect = width / Math.max(height, 1);
		this.camera.updateProjectionMatrix();
		this.renderer.setSize(width, height, false);
	}

	projectLabels(width: number, height: number) {
		return this.labels.map((label) => {
			const projected = label.world.clone().project(this.camera);
			const visible =
				label.visible && projected.z < 1 && projected.z > -1 && Math.abs(projected.x) < 1.2;
			return {
				...label,
				x: (projected.x * 0.5 + 0.5) * width,
				y: (-projected.y * 0.5 + 0.5) * height,
				visible,
			};
		});
	}

	dispose() {
		this.disposed = true;
		cancelAnimationFrame(this.frame);
		this.canvas.removeEventListener('pointermove', this.handlePointerMove);
		this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
		this.canvas.removeEventListener('pointerup', this.handlePointerUp);
		this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
		this.controls.dispose();
		this.scene.traverse((object) => {
			if (object instanceof THREE.Mesh) {
				object.geometry.dispose();
				const materials = Array.isArray(object.material) ? object.material : [object.material];
				materials.forEach((material) => material.dispose());
			}
		});
		this.renderer.dispose();
	}

	private addLights() {
		const hemi = new THREE.HemisphereLight('#ffe6c2', '#3d4d6b', 1.05);
		this.scene.add(hemi);
		const sun = new THREE.DirectionalLight('#ffd7a8', 1.55);
		sun.position.set(12, 18, 8);
		sun.castShadow = true;
		sun.shadow.mapSize.set(1024, 1024);
		sun.shadow.camera.near = 1;
		sun.shadow.camera.far = 60;
		sun.shadow.camera.left = -24;
		sun.shadow.camera.right = 24;
		sun.shadow.camera.top = 24;
		sun.shadow.camera.bottom = -24;
		this.scene.add(sun);
		this.scene.add(new THREE.AmbientLight('#9bb7d4', 0.28));
	}

	private addSky() {
		const uniforms = {
			topColor: { value: new THREE.Color('#1b3b6f') },
			midColor: { value: new THREE.Color('#6aa7d8') },
			bottomColor: { value: new THREE.Color('#f3c9a0') },
		};
		const sky = new THREE.Mesh(
			new THREE.SphereGeometry(90, 24, 16),
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				uniforms,
				vertexShader: `
					varying vec3 vWorld;
					void main() {
						vec4 world = modelMatrix * vec4(position, 1.0);
						vWorld = world.xyz;
						gl_Position = projectionMatrix * viewMatrix * world;
					}
				`,
				fragmentShader: `
					uniform vec3 topColor;
					uniform vec3 midColor;
					uniform vec3 bottomColor;
					varying vec3 vWorld;
					void main() {
						float h = clamp(normalize(vWorld).y * 0.5 + 0.5, 0.0, 1.0);
						vec3 color = mix(bottomColor, midColor, smoothstep(0.15, 0.55, h));
						color = mix(color, topColor, smoothstep(0.55, 0.95, h));
						gl_FragColor = vec4(color, 1.0);
					}
				`,
			})
		);
		this.scene.add(sky);
	}

	private addStars() {
		const count = 420;
		const positions = new Float32Array(count * 3);
		for (let i = 0; i < count; i += 1) {
			const r = 50 + Math.random() * 30;
			const theta = Math.random() * Math.PI * 2;
			const phi = Math.random() * Math.PI * 0.45;
			positions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
			positions[i * 3 + 1] = Math.cos(phi) * r * 0.7 + 8;
			positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
		}
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
		const stars = new THREE.Points(
			geometry,
			new THREE.PointsMaterial({
				color: '#fff6dd',
				size: 0.18,
				transparent: true,
				opacity: 0.75,
				depthWrite: false,
			})
		);
		this.scene.add(stars);
		return stars;
	}

	private addClouds() {
		for (let i = 0; i < 9; i += 1) {
			const cloud = new THREE.Group();
			const material = new THREE.MeshStandardMaterial({
				color: '#f7fbff',
				roughness: 1,
				transparent: true,
				opacity: 0.78,
			});
			const puffs = 3 + (i % 3);
			for (let p = 0; p < puffs; p += 1) {
				const puff = new THREE.Mesh(new THREE.SphereGeometry(0.7 + Math.random() * 0.5, 8, 8), material);
				puff.position.set(p * 0.7, Math.random() * 0.2, Math.random() * 0.4);
				puff.scale.y = 0.55;
				cloud.add(puff);
			}
			cloud.position.set((Math.random() - 0.5) * 46, 6 + Math.random() * 5, (Math.random() - 0.5) * 40);
			cloud.userData.speed = 0.15 + Math.random() * 0.2;
			this.clouds.push(cloud);
			this.scene.add(cloud);
		}
	}

	private rebuild() {
		this.root.clear();
		this.islands.clear();
		this.nodeGroups.clear();
		this.connectionMeshes.clear();
		this.labels.length = 0;
		if (!this.data) return;

		const islands = [...this.data.islands].sort((a, b) => a.order - b.order);
		islands.forEach((island, index) => {
			this.root.add(this.buildIsland(island, index, islands.length));
		});
		this.data.connections.forEach((connection) => {
			const mesh = this.buildConnection(connection);
			if (mesh) this.root.add(mesh);
		});
	}

	private buildIsland(island: WorldIsland, index: number, total: number) {
		const palette = biomePalette(island.biome, island.color, island.accent);
		const radius = 3.15;
		const group = new THREE.Group();
		const position = islandPosition(island, index, total);
		group.position.copy(position);
		group.userData.hit = { kind: 'island', id: island.id } satisfies SceneHit;

		const top = new THREE.Mesh(
			new THREE.CylinderGeometry(radius, radius * 0.96, 0.55, 8),
			new THREE.MeshStandardMaterial({ color: palette.top, roughness: 0.8 })
		);
		top.position.y = 0.1;
		top.receiveShadow = true;
		top.castShadow = true;
		group.add(top);

		const soil = new THREE.Mesh(
			new THREE.CylinderGeometry(radius * 0.96, radius * 0.72, 0.7, 8),
			new THREE.MeshStandardMaterial({ color: palette.soil, roughness: 0.9 })
		);
		soil.position.y = -0.5;
		soil.castShadow = true;
		group.add(soil);

		const rock = new THREE.Mesh(
			new THREE.ConeGeometry(radius * 0.7, 1.8, 7),
			new THREE.MeshStandardMaterial({ color: palette.rock, roughness: 0.95 })
		);
		rock.position.y = -1.7;
		rock.rotation.x = Math.PI;
		rock.castShadow = true;
		group.add(rock);

		const rim = new THREE.Mesh(
			new THREE.TorusGeometry(radius * 0.98, 0.06, 8, 24),
			new THREE.MeshStandardMaterial({
				color: palette.accent,
				emissive: palette.accent,
				emissiveIntensity: 0.25,
			})
		);
		rim.rotation.x = Math.PI / 2;
		rim.position.y = 0.38;
		group.add(rim);

		group.add(decorateBiome(island.biome, palette.accent));

		const nodes = (this.data?.nodes ?? []).filter((node) => node.islandId === island.id);
		nodes.forEach((node, nodeIndex) => {
			group.add(this.buildNode(node, nodeIndex, nodes.length));
		});

		const unread = (this.data?.updates ?? []).some(
			(update) => update.islandId === island.id && !update.dismissed
		);
		if (unread) {
			const beacon = new THREE.Mesh(
				new THREE.SphereGeometry(0.18, 12, 12),
				new THREE.MeshBasicMaterial({
					color: '#ffe08a',
				})
			);
			beacon.position.set(0, 2.5, 0);
			beacon.name = 'beacon';
			group.add(beacon);
			const glow = new THREE.PointLight('#ffd27a', 1.4, 6);
			glow.position.set(0, 2.5, 0);
			group.add(glow);
		}

		this.islands.set(island.id, {
			id: island.id,
			group,
			baseY: position.y,
			phase: index * 0.9,
			radius,
		});

		this.labels.push({
			id: island.id,
			kind: 'island',
			world: new THREE.Vector3(),
			visible: true,
		});
		nodes.forEach((node) => {
			this.labels.push({
				id: node.id,
				kind: 'node',
				world: new THREE.Vector3(),
				visible: false,
			});
		});

		return group;
	}

	private buildNode(node: WorldNode, index: number, total: number) {
		const group = createLandmark(node.landmarkType, node.color);
		const offset = nodeOffset(node, index, total);
		group.position.set(offset.x, 0.38, offset.z);
		group.userData.hit = {
			kind: 'node',
			id: node.id,
			islandId: node.islandId,
		} satisfies SceneHit;
		this.nodeGroups.set(node.id, group);
		return group;
	}

	private buildConnection(connection: WorldConnection) {
		const from = this.anchorFor(connection.fromIslandId, connection.fromNodeId);
		const to = this.anchorFor(connection.toIslandId, connection.toNodeId);
		if (!from || !to) return null;
		const mid = from.clone().add(to).multiplyScalar(0.5);
		mid.y += 3.4 + from.distanceTo(to) * 0.08;
		const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
		const geometry = new THREE.TubeGeometry(curve, 32, 0.038, 8, false);
		const color = connection.color || '#ffe08a';
		const mesh = new THREE.Mesh(
			geometry,
			new THREE.MeshStandardMaterial({
				color,
				emissive: color,
				emissiveIntensity: 0.85,
				transparent: true,
				opacity: 0.9,
			})
		);
		mesh.userData.hit = { kind: 'connection', id: connection.id } satisfies SceneHit;
		this.connectionMeshes.set(connection.id, mesh);
		this.labels.push({
			id: connection.id,
			kind: 'connection',
			world: mid.clone(),
			visible: false,
		});
		return mesh;
	}

	private anchorFor(islandId: string, nodeId?: string) {
		const island = this.islands.get(islandId);
		if (!island) return null;
		if (nodeId) {
			const node = this.nodeGroups.get(nodeId);
			if (node) {
				const world = new THREE.Vector3();
				node.getWorldPosition(world);
				world.y += 0.8;
				return world;
			}
		}
		return island.group.position.clone().add(new THREE.Vector3(0, 0.8, 0));
	}

	private flyTo(position: THREE.Vector3, target: THREE.Vector3) {
		this.fly = {
			active: true,
			elapsed: 0,
			duration: 1.05,
			fromPos: this.camera.position.clone(),
			toPos: position.clone(),
			fromTarget: this.controls.target.clone(),
			toTarget: target.clone(),
		};
		this.controls.enabled = false;
	}

	private tick = () => {
		if (this.disposed) return;
		this.frame = requestAnimationFrame(this.tick);
		const now = performance.now();
		const dt = Math.min((now - this.lastTick) / 1000, 0.05);
		this.lastTick = now;
		const t = (now - this.startedAt) / 1000;

		this.islands.forEach((island) => {
			const bob = Math.sin(t * 0.9 + island.phase) * 0.16;
			island.group.position.y = island.baseY + bob;
			const hovered = this.hovered?.kind === 'island' && this.hovered.id === island.id;
			const focused = this.focusedIslandId === island.id;
			const targetScale = hovered || focused ? 1.045 : 1;
			island.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
			const beacon = island.group.getObjectByName('beacon');
			if (beacon) {
				beacon.position.y = 2.45 + Math.sin(t * 3 + island.phase) * 0.12;
				beacon.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
			}
		});

		this.nodeGroups.forEach((group, id) => {
			const hovered = this.hovered?.kind === 'node' && this.hovered.id === id;
			const target = hovered ? 1.16 : 1;
			group.scale.lerp(new THREE.Vector3(target, target, target), 0.16);
			group.rotation.y = hovered ? Math.sin(t * 3) * 0.08 : group.rotation.y * 0.9;
		});

		this.connectionMeshes.forEach((mesh, id) => {
			mesh.visible = !this.focusedIslandId;
			const material = mesh.material as THREE.MeshStandardMaterial;
			const hovered = this.hovered?.kind === 'connection' && this.hovered.id === id;
			material.emissiveIntensity = hovered ? 1.4 : 0.75 + Math.sin(t * 2) * 0.12;
		});

		this.clouds.forEach((cloud) => {
			cloud.position.x += cloud.userData.speed * dt;
			if (cloud.position.x > 28) cloud.position.x = -28;
		});

		(this.stars.material as THREE.PointsMaterial).opacity = 0.45 + Math.sin(t * 0.7) * 0.2;

		if (this.fly.active) {
			this.fly.elapsed += dt;
			const u = Math.min(this.fly.elapsed / this.fly.duration, 1);
			const eased = 1 - Math.pow(1 - u, 3);
			this.camera.position.lerpVectors(this.fly.fromPos, this.fly.toPos, eased);
			this.controls.target.lerpVectors(this.fly.fromTarget, this.fly.toTarget, eased);
			if (u >= 1) {
				this.fly.active = false;
				this.controls.enabled = true;
			}
		} else {
			this.controls.update();
		}

		this.updateLabelWorldPositions();
		this.renderer.render(this.scene, this.camera);
	};

	private updateLabelWorldPositions() {
		this.labels.forEach((label) => {
			if (label.kind === 'island') {
				const island = this.islands.get(label.id);
				if (!island) {
					label.visible = false;
					return;
				}
				label.world.copy(island.group.position).add(new THREE.Vector3(0, 2.15, 0));
				label.visible = !this.focusedIslandId || this.focusedIslandId === label.id;
			} else if (label.kind === 'node') {
				const node = this.nodeGroups.get(label.id);
				if (!node) {
					label.visible = false;
					return;
				}
				node.getWorldPosition(label.world);
				label.world.y += 1.15;
				const islandId = (node.userData.hit as SceneHit | undefined)?.kind === 'node'
					? (node.userData.hit as Extract<SceneHit, { kind: 'node' }>).islandId
					: null;
				label.visible = Boolean(this.focusedIslandId && islandId === this.focusedIslandId);
			} else {
				label.visible = this.hovered?.kind === 'connection' && this.hovered.id === label.id;
			}
		});
	}

	private setPointerFromEvent(event: PointerEvent) {
		const rect = this.canvas.getBoundingClientRect();
		this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
		this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
	}

	private hitTest(): SceneHit | null {
		this.raycaster.setFromCamera(this.pointer, this.camera);
		const hits = this.raycaster.intersectObjects(this.root.children, true);
		for (const hit of hits) {
			let current: THREE.Object3D | null = hit.object;
			let hidden = false;
			while (current) {
				if (!current.visible) hidden = true;
				if (!hidden && current.userData.hit) return current.userData.hit as SceneHit;
				current = current.parent;
			}
		}
		return null;
	}

	private handlePointerMove = (event: PointerEvent) => {
		this.setPointerFromEvent(event);
		const hit = this.hitTest();
		const changed =
			hit?.kind !== this.hovered?.kind ||
			(hit && this.hovered && 'id' in hit && 'id' in this.hovered && hit.id !== this.hovered.id);
		this.hovered = hit;
		this.canvas.style.cursor = hit ? 'pointer' : 'grab';
		if (changed) this.onHover?.(hit);
	};

	private handlePointerDown = (event: PointerEvent) => {
		this.pointerDown = { x: event.clientX, y: event.clientY };
	};

	private handlePointerUp = (event: PointerEvent) => {
		if (!this.pointerDown) return;
		const dx = event.clientX - this.pointerDown.x;
		const dy = event.clientY - this.pointerDown.y;
		this.pointerDown = null;
		if (Math.hypot(dx, dy) > 6) return;
		this.setPointerFromEvent(event);
		this.onSelect?.(this.hitTest());
	};

	private handlePointerLeave = () => {
		this.hovered = null;
		this.onHover?.(null);
	};
}
