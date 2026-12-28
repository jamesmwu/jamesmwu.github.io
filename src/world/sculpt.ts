import * as T from 'three';

export type Point = [number, number, number];
type Tint = number | T.Color;

// Bake small details into one vertex-colored mesh per moving part. Even a forest
// of individual trunks, branches and leaves takes one draw call.
export class Sculpture {
	private positions: number[] = [];
	private colors: number[] = [];
	private v = new T.Vector3();

	triangle(a: Point, b: Point, c: Point, tint: Tint) {
		this.positions.push(...a, ...b, ...c);
		const color = new T.Color(tint);
		for (let i = 0; i < 3; i++) this.colors.push(color.r, color.g, color.b);
	}

	private add(
		geo: T.BufferGeometry,
		tint: Tint,
		x: number,
		y: number,
		z: number,
		rotation?: Point | T.Quaternion
	) {
		const pos = geo.attributes.position;
		const color = new T.Color(tint);
		const q = Array.isArray(rotation)
			? new T.Quaternion().setFromEuler(new T.Euler(...rotation))
			: rotation;
		for (let i = 0; i < (geo.index?.count ?? pos.count); i++) {
			this.v.fromBufferAttribute(pos, geo.index?.getX(i) ?? i);
			if (q) this.v.applyQuaternion(q);
			this.positions.push(this.v.x + x, this.v.y + y, this.v.z + z);
			this.colors.push(color.r, color.g, color.b);
		}
		geo.dispose();
	}

	box(tint: Tint, x: number, y: number, z: number, w: number, h: number, d: number, rot?: Point) {
		this.add(new T.BoxGeometry(w, h, d), tint, x, y, z, rot);
	}
	pillar(
		tint: Tint,
		x: number,
		y: number,
		z: number,
		base: number,
		top: number,
		h: number,
		n = 8,
		rot?: Point
	) {
		this.add(new T.CylinderGeometry(top, base, h, n), tint, x, y, z, rot);
	}
	stone(tint: Tint, x: number, y: number, z: number, r: number, h = r, d = r, spin = 0) {
		this.add(new T.DodecahedronGeometry(1).scale(r, h, d), tint, x, y, z, [0, spin, 0]);
	}
	pole(tint: Tint, a: Point, b: Point, r: number, end = r, n = 6) {
		const dir = new T.Vector3(...b).sub(new T.Vector3(...a));
		const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
		this.add(
			new T.CylinderGeometry(end, r, dir.length(), n),
			tint,
			(a[0] + b[0]) / 2,
			(a[1] + b[1]) / 2,
			(a[2] + b[2]) / 2,
			q
		);
	}

	mesh() {
		const geo = new T.BufferGeometry();
		geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
		geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
		geo.computeVertexNormals();
		const mesh = new T.Mesh(
			geo,
			new T.MeshStandardMaterial({
				vertexColors: true,
				flatShading: true,
				roughness: 0.92,
				side: T.DoubleSide,
			})
		);
		mesh.castShadow = mesh.receiveShadow = true;
		return mesh;
	}
}
