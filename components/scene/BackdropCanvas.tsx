// Fondo vivo: partículas conectadas (al estilo particles.js) y un d20 de resina
// que forma parte de la misma red. Todo se dibuja en una sola imagen por fotograma.
import React, { useMemo } from 'react';
import { Canvas, Picture, Skia, createPicture, useClock, useFont, PaintStyle, TileMode, BlurStyle } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import {
    D20_VERTS, D20_FACES, D20_NORMALS, D20_CENTROIDS, D20_UPS, D20_RIGHTS, D20_FACE_QUATS, D20_LABELS, SPIN_AXES,
    qmul, qrot, axisAngle, slerp, type Quat,
} from '@/logic/d20';
import type { BackdropProps } from './types';

const LINK = 112;            // distancia máxima para unir partículas
const CAMERA = 5;            // distancia de la cámara, en radios del dado
const LIGHT = [-0.45, 0.62, 0.64]; // luz arriba a la izquierda, por delante
const HALF = [-0.45 / 2, (0.62) / 2, (0.64 + 1) / 2];
const HL = Math.hypot(HALF[0], HALF[1], HALF[2]);
const HALFWAY = [HALF[0] / HL, HALF[1] / HL, HALF[2] / HL];

// Colores en RGBA 0..1
const C_VELVET = [0.106, 0.086, 0.251];
const C_ABYSS = [0.055, 0.043, 0.149];
const C_DEEP = [0.20, 0.14, 0.50];
const C_RESIN = [0.60, 0.48, 1.0];
const C_LILAC = [0.79, 0.72, 1.0];
const C_GOLD = [1.0, 0.784, 0.341];
const C_MINT = [0.37, 0.88, 0.63];
const C_CORAL = [1.0, 0.42, 0.506];

const FONT_SIZE = 100;

function mulberry32(seed: number) {
    return () => {
        seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Cada partícula: x0, y0, vx, vy, radio, dorada (0/1). Su posición es función del tiempo,
// rebotando en los bordes, así que no hace falta guardar estado entre fotogramas.
function makeParticles(w: number, h: number): number[] {
    const rnd = mulberry32(2018);
    const n = Math.max(26, Math.min(78, Math.round((w * h) / 9000)));
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2;
        const speed = 8 + rnd() * 18;
        out.push(rnd() * w, rnd() * h, Math.cos(a) * speed, Math.sin(a) * speed, 1 + rnd() * 1.8, i % 7 === 0 ? 1 : 0);
    }
    return out;
}

function fold(v: number, max: number) {
    'worklet';
    const p = max * 2;
    const m = ((v % p) + p) % p;
    return m > max ? p - m : m;
}

function rgba(c: number[], a: number) {
    'worklet';
    return new Float32Array([c[0], c[1], c[2], Math.max(0, Math.min(1, a))]);
}

function mix(a: number[], b: number[], t: number) {
    'worklet';
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export default function BackdropCanvas({ width: w, height: h, die, symbol, signals, reduceMotion }: BackdropProps) {
    const clock = useClock();
    const font = useFont(require('@expo-google-fonts/unbounded/700Bold/Unbounded_700Bold.ttf'), FONT_SIZE);
    const particles = useMemo(() => makeParticles(w, h), [w, h]);
    const { cx, cy, r: R } = die;
    const { roll, fromFace, toFace, spinAxis, flash, flashKind, burst } = signals;

    const picture = useDerivedValue(() => {
        const t = clock.value / 1000;
        return createPicture((canvas) => {
            const paint = Skia.Paint();
            paint.setAntiAlias(true);

            // Terciopelo de fondo
            const bg = Skia.Paint();
            bg.setShader(Skia.Shader.MakeLinearGradient(
                { x: 0, y: 0 }, { x: 0, y: h }, [rgba(C_VELVET, 1), rgba(C_ABYSS, 1)], null, TileMode.Clamp));
            canvas.drawRect(Skia.XYWHRect(0, 0, w, h), bg);

            const fl = flash.value;
            const tint = flashKind.value > 0 ? C_MINT : C_CORAL;

            // ----- Orientación del dado -----
            const e = roll.value;
            const fa = fromFace.value * 4;
            const fb = toFace.value * 4;
            const qa: Quat = [D20_FACE_QUATS[fa], D20_FACE_QUATS[fa + 1], D20_FACE_QUATS[fa + 2], D20_FACE_QUATS[fa + 3]];
            const qb: Quat = [D20_FACE_QUATS[fb], D20_FACE_QUATS[fb + 1], D20_FACE_QUATS[fb + 2], D20_FACE_QUATS[fb + 3]];
            const ai = spinAxis.value * 3;
            let q = slerp(qa, qb, e);
            // Dos vueltas completas alrededor del eje de la tirada, que terminan en cero.
            q = qmul(axisAngle(SPIN_AXES[ai], SPIN_AXES[ai + 1], SPIN_AXES[ai + 2], (1 - e) * Math.PI * 4), q);
            const m = reduceMotion ? 0 : 1;
            q = qmul(qmul(axisAngle(1, 0, 0, Math.sin(t * 0.6) * 0.1 * m), axisAngle(0, 1, 0, Math.sin(t * 0.45 + 1) * 0.14 * m)), q);

            const hop = Math.sin(Math.PI * e) * (e < 1 ? 1 : 0);
            const scale = R * (1 - 0.07 * hop);
            const shake = flashKind.value < 0 ? Math.sin(t * 46) * 7 * fl : 0;
            const ox = cx + shake;
            const oy = cy - hop * R * 0.14;

            const px = new Array(12);
            const py = new Array(12);
            const pz = new Array(12);
            for (let i = 0; i < 12; i++) {
                const v = qrot(q, D20_VERTS[i * 3], D20_VERTS[i * 3 + 1], D20_VERTS[i * 3 + 2]);
                const k = CAMERA / (CAMERA - v[2]);
                px[i] = ox + v[0] * scale * k;
                py[i] = oy - v[1] * scale * k;
                pz[i] = v[2];
            }

            // Luz de lámpara detrás del dado
            if (R > 0) {
                const glowC = mix(C_RESIN, tint, fl * 0.7);
                const glow = Skia.Paint();
                glow.setShader(Skia.Shader.MakeRadialGradient(
                    { x: ox, y: oy }, R * 2.3, [rgba(glowC, 0.30 + fl * 0.25), rgba(glowC, 0)], null, TileMode.Clamp));
                canvas.drawCircle(ox, oy, R * 2.3, glow);
            }

            // ----- Partículas -----
            const n = particles.length / 6;
            const speed = reduceMotion ? 0.25 : 1;
            const qx = new Array(n);
            const qy = new Array(n);
            for (let i = 0; i < n; i++) {
                const o = i * 6;
                qx[i] = fold(particles[o] + particles[o + 2] * t * speed, w);
                qy[i] = fold(particles[o + 1] + particles[o + 3] * t * speed, h);
            }
            paint.setStyle(PaintStyle.Stroke);
            paint.setStrokeWidth(1);
            for (let i = 0; i < n; i++) {
                for (let j = i + 1; j < n; j++) {
                    const dx = qx[i] - qx[j];
                    const dy = qy[i] - qy[j];
                    const d2 = dx * dx + dy * dy;
                    if (d2 < LINK * LINK) {
                        paint.setColor(rgba(C_LILAC, (1 - Math.sqrt(d2) / LINK) * 0.26));
                        canvas.drawLine(qx[i], qy[i], qx[j], qy[j], paint);
                    }
                }
                // El dado también es parte de la red: sus vértices atraen enlaces.
                for (let v = 0; v < 12; v++) {
                    const dx = qx[i] - px[v];
                    const dy = qy[i] - py[v];
                    const d = Math.sqrt(dx * dx + dy * dy);
                    if (d < LINK * 1.25) {
                        paint.setColor(rgba(C_LILAC, (1 - d / (LINK * 1.25)) * 0.34));
                        canvas.drawLine(qx[i], qy[i], px[v], py[v], paint);
                    }
                }
            }
            paint.setStyle(PaintStyle.Fill);
            for (let i = 0; i < n; i++) {
                const gold = particles[i * 6 + 5] === 1;
                paint.setColor(gold ? rgba(C_GOLD, 0.8) : rgba(C_LILAC, 0.55));
                canvas.drawCircle(qx[i], qy[i], particles[i * 6 + 4], paint);
            }

            if (R <= 0) return;

            // ----- Dado -----
            const nz = new Array(20);
            const order: number[] = [];
            const fnx = new Array(20);
            const fny = new Array(20);
            for (let f = 0; f < 20; f++) {
                const nr = qrot(q, D20_NORMALS[f * 3], D20_NORMALS[f * 3 + 1], D20_NORMALS[f * 3 + 2]);
                fnx[f] = nr[0];
                fny[f] = nr[1];
                nz[f] = nr[2];
                order.push(f);
            }
            order.sort((a, b) => nz[a] - nz[b]);

            const edgeC = mix(C_LILAC, tint, fl * 0.8);
            const edges = Skia.Paint();
            edges.setAntiAlias(true);
            edges.setStyle(PaintStyle.Stroke);
            edges.setStrokeWidth(1.4);

            for (let oi = 0; oi < 20; oi++) {
                const f = order[oi];
                const a = D20_FACES[f * 3], b = D20_FACES[f * 3 + 1], c = D20_FACES[f * 3 + 2];
                const path = Skia.Path.Polygon([
                    { x: px[a], y: py[a] }, { x: px[b], y: py[b] }, { x: px[c], y: py[c] },
                ], true);
                if (nz[f] <= 0) {
                    // Caras traseras: se ven a través de la resina
                    paint.setColor(rgba(C_RESIN, 0.07));
                    canvas.drawPath(path, paint);
                    edges.setColor(rgba(C_LILAC, 0.14));
                    canvas.drawPath(path, edges);
                    continue;
                }
                const lam = Math.max(0, fnx[f] * LIGHT[0] + fny[f] * LIGHT[1] + nz[f] * LIGHT[2]);
                const spec = Math.pow(Math.max(0, fnx[f] * HALFWAY[0] + fny[f] * HALFWAY[1] + nz[f] * HALFWAY[2]), 28);
                let col = mix(C_DEEP, C_RESIN, 0.2 + 0.8 * lam);
                col = mix(col, [1, 1, 1], spec * 0.55);
                col = mix(col, tint, fl * 0.45);
                paint.setColor(rgba(col, 0.84));
                canvas.drawPath(path, paint);
                edges.setColor(rgba(edgeC, 0.35 + 0.4 * nz[f]));
                canvas.drawPath(path, edges);
            }

            // Números dorados grabados en las caras visibles
            if (font) {
                const ink = Skia.Paint();
                ink.setAntiAlias(true);
                for (let oi = 0; oi < 20; oi++) {
                    const f = order[oi];
                    if (nz[f] < 0.2) continue;
                    const isTarget = f === toFace.value && e > 0.88 && symbol !== '';
                    const label = isTarget ? symbol : String(D20_LABELS[f]);
                    const cc = qrot(q, D20_CENTROIDS[f * 3], D20_CENTROIDS[f * 3 + 1], D20_CENTROIDS[f * 3 + 2]);
                    const uu = qrot(q, D20_UPS[f * 3], D20_UPS[f * 3 + 1], D20_UPS[f * 3 + 2]);
                    const ww = qrot(q, D20_RIGHTS[f * 3], D20_RIGHTS[f * 3 + 1], D20_RIGHTS[f * 3 + 2]);
                    const proj = (x: number, y: number, z: number) => {
                        const k = CAMERA / (CAMERA - z);
                        return [ox + x * scale * k, oy - y * scale * k];
                    };
                    const d = 0.05;
                    const p0 = proj(cc[0], cc[1], cc[2]);
                    const pu = proj(cc[0] + uu[0] * d, cc[1] + uu[1] * d, cc[2] + uu[2] * d);
                    const pw = proj(cc[0] + ww[0] * d, cc[1] + ww[1] * d, cc[2] + ww[2] * d);
                    const k0 = d * R;
                    const sz = (isTarget ? 0.42 : 0.24) * R / FONT_SIZE;
                    canvas.save();
                    canvas.concat(Skia.Matrix([
                        ((pw[0] - p0[0]) / k0) * sz, ((p0[0] - pu[0]) / k0) * sz, p0[0],
                        ((pw[1] - p0[1]) / k0) * sz, ((p0[1] - pu[1]) / k0) * sz, p0[1],
                        0, 0, 1,
                    ]));
                    const tw = font.measureText(label).width;
                    const alpha = Math.min(1, (nz[f] - 0.2) * 1.6);
                    if (isTarget) {
                        ink.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 14, true));
                        ink.setColor(rgba(C_GOLD, 0.75 * alpha));
                        canvas.drawText(label, -tw / 2, FONT_SIZE * 0.36, ink, font);
                        ink.setMaskFilter(null);
                    }
                    // Cuando el dado cae, los demás números se apagan para que mande la operación.
                    ink.setColor(rgba(C_GOLD, (isTarget ? 1 : e > 0.88 ? 0.3 : 0.72) * alpha));
                    canvas.drawText(label, -tw / 2, FONT_SIZE * 0.36, ink, font);
                    canvas.restore();
                }
            }

            // Chispas al acertar
            const b = burst.value;
            if (b > 0 && b < 1 && !reduceMotion) {
                const out = 1 - Math.pow(1 - b, 3);
                for (let i = 0; i < 28; i++) {
                    const ang = (i / 28) * Math.PI * 2 + Math.sin(i * 7.1) * 0.25;
                    const reach = R * (0.55 + 1.25 * out) * (0.75 + 0.5 * ((i * 0.37) % 1));
                    paint.setColor(rgba(i % 3 === 0 ? C_MINT : C_GOLD, 1 - b));
                    canvas.drawCircle(ox + Math.cos(ang) * reach, oy + Math.sin(ang) * reach, 1 + 2.6 * (1 - b), paint);
                }
            }
        }, { width: w, height: h });
    }, [w, h, cx, cy, R, font, symbol, particles, reduceMotion]);

    return (
        <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }} pointerEvents="none">
            <Picture picture={picture} />
        </Canvas>
    );
}
