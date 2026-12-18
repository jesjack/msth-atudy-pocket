// Geometría del icosaedro (d20) y utilidades de cuaterniones.
// Las funciones marcadas con 'worklet' se ejecutan cada fotograma en el hilo de UI.

export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number]; // x, y, z, w

export function qmul(a: Quat, b: Quat): Quat {
    'worklet';
    return [
        a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
        a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
        a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
        a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
    ];
}

export function qrot(q: Quat, x: number, y: number, z: number): Vec3 {
    'worklet';
    // v' = v + 2w(q×v) + 2 q×(q×v)
    const tx = 2 * (q[1] * z - q[2] * y);
    const ty = 2 * (q[2] * x - q[0] * z);
    const tz = 2 * (q[0] * y - q[1] * x);
    return [
        x + q[3] * tx + (q[1] * tz - q[2] * ty),
        y + q[3] * ty + (q[2] * tx - q[0] * tz),
        z + q[3] * tz + (q[0] * ty - q[1] * tx),
    ];
}

export function axisAngle(x: number, y: number, z: number, angle: number): Quat {
    'worklet';
    const s = Math.sin(angle / 2);
    return [x * s, y * s, z * s, Math.cos(angle / 2)];
}

export function slerp(a: Quat, b: Quat, t: number): Quat {
    'worklet';
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    let bb: Quat = b;
    if (d < 0) {
        d = -d;
        bb = [-b[0], -b[1], -b[2], -b[3]];
    }
    if (d > 0.9995) {
        const r: Quat = [
            a[0] + (bb[0] - a[0]) * t,
            a[1] + (bb[1] - a[1]) * t,
            a[2] + (bb[2] - a[2]) * t,
            a[3] + (bb[3] - a[3]) * t,
        ];
        const l = Math.hypot(r[0], r[1], r[2], r[3]);
        return [r[0] / l, r[1] / l, r[2] / l, r[3] / l];
    }
    const th = Math.acos(d);
    const s = Math.sin(th);
    const wa = Math.sin((1 - t) * th) / s;
    const wb = Math.sin(t * th) / s;
    return [
        a[0] * wa + bb[0] * wb,
        a[1] * wa + bb[1] * wb,
        a[2] * wa + bb[2] * wb,
        a[3] * wa + bb[3] * wb,
    ];
}

const norm = (v: Vec3): Vec3 => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// 12 vértices: permutaciones cíclicas de (0, ±1, ±φ), normalizados a radio 1.
const PHI = (1 + Math.sqrt(5)) / 2;
const rawVerts: Vec3[] = [];
for (const a of [-1, 1]) for (const b of [-PHI, PHI]) {
    rawVerts.push([0, a, b], [a, b, 0], [b, 0, a]);
}
const verts = rawVerts.map(norm);

// Las caras son los tríos de vértices mutuamente vecinos (la arista es la distancia mínima).
const edge = Math.min(...verts.slice(1).map((v) => Math.hypot(v[0] - verts[0][0], v[1] - verts[0][1], v[2] - verts[0][2])));
const near = (i: number, j: number) =>
    Math.abs(Math.hypot(verts[i][0] - verts[j][0], verts[i][1] - verts[j][1], verts[i][2] - verts[j][2]) - edge) < 1e-6;
const faces: [number, number, number][] = [];
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    if (near(i, j) && near(j, k) && near(i, k)) faces.push([i, j, k]);
}

const centroids = faces.map(([a, b, c]): Vec3 => [
    (verts[a][0] + verts[b][0] + verts[c][0]) / 3,
    (verts[a][1] + verts[b][1] + verts[c][1]) / 3,
    (verts[a][2] + verts[b][2] + verts[c][2]) / 3,
]);
const normals = centroids.map(norm);

// Numeración de dado real: las caras opuestas suman 21.
const labels: number[] = new Array(20).fill(0);
let next = 1;
for (let f = 0; f < 20; f++) {
    if (labels[f]) continue;
    const opposite = normals.findIndex((n) => dot(n, normals[f]) < -0.999);
    labels[f] = next;
    labels[opposite] = 21 - next;
    next++;
}

// Ejes del plano de cada cara: u apunta al primer vértice, w queda a la derecha.
const ups = faces.map(([a], f) => norm([verts[a][0] - centroids[f][0], verts[a][1] - centroids[f][1], verts[a][2] - centroids[f][2]]));
const rights = ups.map((u, f) => cross(u, normals[f]));

// Orientación que deja cada cara de frente a la cámara (+z) con su primer vértice arriba.
function fromTo(n: Vec3, to: Vec3): Quat {
    const d = dot(n, to);
    if (d > 0.999999) return [0, 0, 0, 1];
    if (d < -0.999999) return [1, 0, 0, 0];
    const axis = norm(cross(n, to));
    return axisAngle(axis[0], axis[1], axis[2], Math.acos(d));
}
const faceQuats = normals.map((n, f) => {
    const q1 = fromTo(n, [0, 0, 1]);
    const apex = qrot(q1, ...ups[f]);
    const twist = axisAngle(0, 0, 1, Math.PI / 2 - Math.atan2(apex[1], apex[0]));
    return qmul(twist, q1);
});

export const D20_VERTS: number[] = verts.flat();
export const D20_FACES: number[] = faces.flat();
export const D20_NORMALS: number[] = normals.flat();
export const D20_CENTROIDS: number[] = centroids.flat();
export const D20_UPS: number[] = ups.flat();
export const D20_RIGHTS: number[] = rights.flat();
export const D20_FACE_QUATS: number[] = faceQuats.flat();
export const D20_LABELS: number[] = labels;

// Ejes de giro para la tirada (normalizados), elegidos para que no parezcan repetidos.
export const SPIN_AXES: number[] = ([[1, 0.3, 0.1], [0.2, 1, 0.4], [0.6, 0.6, -0.5], [-0.8, 0.4, 0.3], [0.3, -0.7, 0.6], [0.9, -0.2, -0.4]] as Vec3[])
    .map(norm)
    .flat();

// Proporciones de la cara frontal respecto al radio del dado (para colocar los números).
export const FACE_HALF_WIDTH = edge / 2;
