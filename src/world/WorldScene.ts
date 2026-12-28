import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Island } from '@/types/world';
import { arrange } from './layout';
import { createIsland } from './terrain';

function dispose(object: T.Object3D) {
	object.traverse((child) => {
		if (child instanceof T.Mesh || child instanceof T.Points) {
			child.geometry.dispose();
			child.material.dispose();
		}
	});
}

type Model = ReturnType<typeof createIsland> & { key: string; y: number };

export function createWorldScene(canvas: HTMLCanvasElement, select: (id: string) => void) {
	const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
	if (!context) return null;
	const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	renderer.toneMapping = T.NeutralToneMapping;
	renderer.toneMappingExposure = 1.01;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = T.PCFShadowMap;
	const world = new T.Scene();
	const camera = new T.PerspectiveCamera(38, 1, 0.1, 1500);
	const controls = new OrbitControls(camera, canvas);
	controls.enableDamping = true;
	controls.dampingFactor = 0.115;
	controls.minDistance = 5;
	controls.maxPolarAngle = Math.PI * 0.54;
	controls.minPolarAngle = 0.09;
	controls.zoomSpeed = 0.86;
	controls.panSpeed = 0.74;
	const sun = new T.DirectionalLight(0xffebc9, 2.48);
	sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	sun.shadow.normalBias = 0.025;
	sun.shadow.bias = -0.00015;
	world.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xc8bcff, 1.48));
	const rim = new T.DirectionalLight(0xffeedb, 1.07);
	rim.position.set(5, 5, -9);
	world.add(rim);
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
	const models = new Map<string, Model>();
	let islands: Island[] = [];
	let selected: string | null = null;
	let fit = 16;
	let width = 1,
		height = 1;
	let frame = 0;
	let previous = 0;
	let flight: {
		start: number;
		from: T.Vector3;
		to: T.Vector3;
		center: T.Vector3;
		target: T.Vector3;
	} | null = null;
	const ray = new T.Raycaster();
	const pointer = new T.Vector2();
	let down: { x: number; y: number } | null = null;

	function fly(target: T.Vector3, distance: number, instant = false) {
		const to = target.clone().addScaledVector(new T.Vector3(0, 0.54, 0.842).normalize(), distance);
		if (instant || reduced.matches) {
			flight = null;
			camera.position.copy(to);
			controls.target.copy(target);
			controls.update();
		} else {
			flight = {
				start: performance.now(),
				from: camera.position.clone(),
				to,
				center: controls.target.clone(),
				target,
			};
		}
	}
	function focus(id: string | null, instant = false) {
		selected = id;
		const model = id && models.get(id);
		const target = model ? model.group.position.clone() : new T.Vector3();
		if (model) target.y = model.y;
		const distance = model ? Math.max(16.75, 14.1 / camera.aspect) : fit;
		fly(target, distance, instant);
	}
	function layout() {
		if (!islands.length) return;
		const { positions, distance } = arrange(islands.length, camera.aspect);
		fit = distance;
		controls.maxDistance = Math.max(55, fit * 1.9);
		camera.far = Math.max(1500, fit * 4);
		camera.updateProjectionMatrix();
		islands.forEach((island, i) => {
			const model = models.get(island.id)!;
			const { x, y, z } = positions[i];
			model.y = y;
			model.group.position.set(x, y, z);
		});
		const span = Math.min(70, Math.max(6, fit * 0.65));
		Object.assign(sun.shadow.camera, {
			left: -span,
			right: span,
			top: span,
			bottom: -span,
			far: span * 6,
		});
		sun.position.set(-span * 1.22, span * 2, span * 0.94);
		sun.shadow.camera.updateProjectionMatrix();
	}
	function resize() {
		width = canvas.clientWidth || 1;
		height = canvas.clientHeight || 1;
		camera.aspect = width / height;
		renderer.setSize(width, height, false);
		layout();
		focus(selected, true);
	}
	function populate(items: Island[]) {
		const initial = !islands.length;
		const changed = items.map((t) => t.id).join('|') !== islands.map((t) => t.id).join('|');
		islands = items;
		const ids = new Set(items.map((item) => item.id));
		for (const [id, model] of models) {
			if (ids.has(id)) continue;
			dispose(model.group);
			world.remove(model.group);
			models.delete(id);
		}
		for (const item of items) {
			const key = JSON.stringify(item);
			const prior = models.get(item.id);
			if (prior?.key === key) continue;
			if (prior) {
				dispose(prior.group);
				world.remove(prior.group);
			}
			const model = createIsland(item);
			model.group.userData.id = item.id;
			world.add(model.group);
			models.set(item.id, { ...model, key, y: 0 });
		}
		layout();
		if (changed) focus(selected && ids.has(selected) ? selected : null, initial || items.length === 1);
	}
	function pick(event: PointerEvent) {
		const rect = canvas.getBoundingClientRect();
		pointer.set(
			((event.clientX - rect.left) / width) * 2 - 1,
			1 - ((event.clientY - rect.top) / height) * 2
		);
		ray.setFromCamera(pointer, camera);
		const hit = ray.intersectObjects(
			[...models.values()].map((m) => m.group),
			true
		)[0];
		return hit?.object.parent?.userData.id as string | undefined;
	}
	function start(e: PointerEvent) {
		down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
	}
	function move(e: PointerEvent) {
		if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) down = null;
		canvas.style.cursor = e.buttons ? 'grabbing' : pick(e) ? 'pointer' : 'grab';
	}
	function finish(e: PointerEvent) {
		if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
			const hit = pick(e);
			if (hit) select(hit);
		}
		down = null;
	}
	controls.addEventListener('start', () => {
		flight = null;
	});
	canvas.addEventListener('pointerdown', start);
	canvas.addEventListener('pointermove', move);
	canvas.addEventListener('pointerup', finish);
	const observer = new ResizeObserver(resize);
	observer.observe(canvas);
	resize();

	const labels = new Map<string, HTMLButtonElement>();
	const v = new T.Vector3();
	function tick(time: number) {
		frame = requestAnimationFrame(tick);
		if (!flight && time - previous < 30) return;
		previous = time;
		if (flight) {
			const t = Math.min(1, (time - flight.start) / 620);
			const u = t * t * (3 - 2 * t);
			camera.position.lerpVectors(flight.from, flight.to, u);
			controls.target.lerpVectors(flight.center, flight.target, u);
			if (t === 1) flight = null;
		}
		controls.update();
		camera.updateMatrixWorld();
		const shown: { x: number; y: number }[] = [];
		islands.forEach(({ id }, i) => {
			const model = models.get(id)!;
			const t = reduced.matches ? 0 : time * 0.001;
			model.group.position.y = model.y + 0.095 * Math.sin(t * 0.88 + i);
			if (model.rotor) model.rotor.rotation.z = 0.32 + t * 0.31;
			const label = labels.get(id);
			if (!label) return;
			v.copy(model.group.position);
			v.y -= 3.6;
			v.project(camera);
			const x = ((v.x + 1) * width) / 2;
			const y = ((1 - v.y) * height) / 2 + 9;
			const visible =
				v.z < 1 &&
				v.z > -1 &&
				x > 12 &&
				x < width - 12 &&
				y > 10 &&
				y < height - 8 &&
				!shown.some((p) => Math.abs(p.y - y) < 37 && Math.abs(p.x - x) < 144);
			label.hidden = !visible;
			if (visible) {
				shown.push({ x, y });
				label.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
			}
		});
		renderer.render(world, camera);
	}
	frame = requestAnimationFrame(tick);
	return {
		populate,
		focus,
		labels,
		zoom(factor: number) {
			flight = null;
			camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
			controls.update();
		},
		dispose() {
			cancelAnimationFrame(frame);
			observer.disconnect();
			canvas.removeEventListener('pointerdown', start);
			canvas.removeEventListener('pointermove', move);
			canvas.removeEventListener('pointerup', finish);
			controls.dispose();
			dispose(world);
			sun.shadow.dispose();
			renderer.dispose();
		},
	};
}
