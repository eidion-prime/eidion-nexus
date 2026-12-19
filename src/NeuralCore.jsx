import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { neuralView } from "./NeuralCoreControls";
import * as THREE from "three";

const BRAIN_URL = import.meta.env.BASE_URL + "models/brain.glb";
const CYAN = new THREE.Color("#22d3ee");
const VIOLET = new THREE.Color("#a78bfa");
const GOLD = new THREE.Color("#f5c451");

function splitBrain(scene) {
  scene.updateMatrixWorld(true);
  const raw = [];
  scene.traverse((node) => {
    if (!node.isMesh || !node.geometry || !node.geometry.attributes.position) return;
    const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry;
    const position = geometry.attributes.position;
    const vector = new THREE.Vector3();
    for (let i = 0; i < position.count; i += 1) {
      vector.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld);
      raw.push(vector.x, vector.y, vector.z);
    }
  });
  const box = new THREE.Box3();
  const point = new THREE.Vector3();
  for (let i = 0; i < raw.length; i += 3) box.expandByPoint(point.set(raw[i], raw[i + 1], raw[i + 2]));
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const scale = 2.25 / Math.max(size.x, size.y, size.z, 0.001);
  const sides = { left: [], right: [], leftPoints: [], rightPoints: [], leftColors: [], rightColors: [] };
  const normalized = [];
  for (let i = 0; i < raw.length; i += 3) {
    normalized.push((raw[i] - center.x) * scale, (raw[i + 1] - center.y) * scale, (raw[i + 2] - center.z) * scale);
  }
  for (let i = 0; i < normalized.length; i += 9) {
    const centroidX = (normalized[i] + normalized[i + 3] + normalized[i + 6]) / 3;
    const bucket = centroidX < 0 ? sides.left : sides.right;
    for (let j = 0; j < 9; j += 1) bucket.push(normalized[i + j]);
  }
  const step = Math.max(1, Math.floor(normalized.length / 3 / 9000));
  for (let i = 0; i < normalized.length; i += 3 * step) {
    const x = normalized[i];
    const y = normalized[i + 1];
    const mix = THREE.MathUtils.clamp((y + 1.1) / 2.2, 0, 1);
    const color = (x < 0 ? CYAN.clone() : VIOLET.clone()).lerp(GOLD, mix * 0.45);
    if (x < 0) { sides.leftPoints.push(x, y, normalized[i + 2]); sides.leftColors.push(color.r, color.g, color.b); }
    else { sides.rightPoints.push(x, y, normalized[i + 2]); sides.rightColors.push(color.r, color.g, color.b); }
  }
  function geometryFrom(positions, colors) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    if (colors) geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  return {
    leftMesh: geometryFrom(sides.left),
    rightMesh: geometryFrom(sides.right),
    leftPoints: geometryFrom(sides.leftPoints, sides.leftColors),
    rightPoints: geometryFrom(sides.rightPoints, sides.rightColors),
  };
}

function HudRing({ radius, color, speed, arc, tilt, ticks, glyphs, reduced }) {
  const ref = useRef();
  useFrame((state, delta) => {
    if (!ref.current || reduced) return;
    ref.current.rotation.z += delta * speed;
    ref.current.rotation.x = tilt + Math.sin(state.clock.elapsedTime * 0.35) * 0.06;
  });
  const tickItems = useMemo(() => Array.from({ length: ticks }, (_, i) => (i / ticks) * Math.PI * 2), [ticks]);
  const glyphItems = useMemo(() => Array.from({ length: glyphs }, (_, i) => (i / glyphs) * Math.PI * 2), [glyphs]);
  return (
    <group ref={ref} rotation={[tilt, 0, 0]}>
      <mesh>
        <torusGeometry args={[radius, 0.008, 8, 160, arc]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[radius, 0.004, 8, 160, arc * 0.55]} />
        <meshBasicMaterial color={color} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {tickItems.map((angle, i) => (
        <mesh key={"tick" + i} position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0]} rotation={[0, 0, angle]}>
          <boxGeometry args={[i % 6 === 0 ? 0.09 : 0.045, 0.012, 0.012]} />
          <meshBasicMaterial color={color} transparent opacity={i % 6 === 0 ? 0.95 : 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {glyphItems.map((angle, i) => (
        <mesh key={"glyph" + i} position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0.03]} rotation={[0.6, 0.6, angle]}>
          <octahedronGeometry args={[i % 3 === 0 ? 0.045 : 0.03]} />
          <meshBasicMaterial color={i % 3 === 0 ? "#f5c451" : color} wireframe transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function NeuralCore() {
  const { scene } = useGLTF(BRAIN_URL);
  const parts = useMemo(() => splitBrain(scene), [scene]);
  const root = useRef();
  const left = useRef();
  const right = useRef();
  const aura = useRef();
  const bridgePulses = useRef([]);
  const neuralPulses = useRef([]);
  const particles = useRef();
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const bridgeCurve = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.62, 0.28, 0), new THREE.Vector3(0, 0.92, 0.12), new THREE.Vector3(0.62, 0.28, 0)), []);
  const bridgeGeometry = useMemo(() => new THREE.TubeGeometry(bridgeCurve, 48, 0.014, 8, false), [bridgeCurve]);
  const bridgeNodes = useMemo(() => Array.from({ length: 9 }, (_, i) => bridgeCurve.getPoint(i / 8)), [bridgeCurve]);
  const pulsePaths = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const a = new THREE.Vector3(-0.45 - Math.random() * 0.45, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.9);
    const b = new THREE.Vector3(0.45 + Math.random() * 0.45, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.9);
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.y += 0.35 + Math.random() * 0.4; mid.z += (Math.random() - 0.5) * 0.5;
    return { curve: new THREE.QuadraticBezierCurve3(a, mid, b), offset: i / 22, speed: 0.12 + Math.random() * 0.16 };
  }), []);
  const particleGeometry = useMemo(() => {
    const positions = [];
    const colors = [];
    for (let i = 0; i < 750; i += 1) {
      const radius = 1.55 + Math.random() * 1.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions.push(radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi) * 0.72, radius * Math.sin(phi) * Math.sin(theta));
      const color = CYAN.clone().lerp(i % 5 === 0 ? GOLD : VIOLET, Math.random() * 0.7);
      colors.push(color.r, color.g, color.b);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  }, []);
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (root.current) {
      neuralView.spinOffset = (neuralView.spinOffset || 0) + neuralView.spin; neuralView.spin = 0; if (neuralView.lastReset !== neuralView.resetNonce) { neuralView.lastReset = neuralView.resetNonce; neuralView.spinOffset = 0; } const targetY = neuralView.paused ? root.current.rotation.y : (reduced ? 0 : state.pointer.x * 0.45) + neuralView.spinOffset;
      const targetX = reduced ? 0 : -state.pointer.y * 0.28;
      root.current.rotation.y = THREE.MathUtils.lerp(root.current.rotation.y, targetY + (reduced ? 0 : Math.sin(t * 0.18) * 0.22), 0.045);
      root.current.rotation.x = THREE.MathUtils.lerp(root.current.rotation.x, targetX, 0.045);
      const heartbeat = reduced ? 1 : 1 + Math.max(0, Math.sin(t * 2.4)) ** 6 * 0.025 + Math.sin(t * 1.1) * 0.008;
      root.current.scale.setScalar(heartbeat);
      root.current.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.045;
    }
    const separation = reduced ? 0.16 : 0.16 + Math.sin(t * 1.1) * 0.045;
    if (left.current) left.current.position.x = -separation;
    if (right.current) right.current.position.x = separation;
    if (aura.current) {
      const breath = reduced ? 1 : 1 + Math.sin(t * 1.1) * 0.07;
      aura.current.scale.setScalar(breath);
      aura.current.material.opacity = reduced ? 0.05 : 0.045 + (Math.sin(t * 1.1) + 1) * 0.025;
      if (!reduced && !neuralView.paused) aura.current.rotation.y += delta * 0.08;
    }
    bridgePulses.current.forEach((mesh, i) => {
      if (!mesh) return;
      const u = reduced ? i / 5 : (t * 0.22 + i / 5) % 1;
      mesh.position.copy(bridgeCurve.getPoint(u));
      mesh.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.9);
    });
    neuralPulses.current.forEach((mesh, i) => {
      if (!mesh) return;
      const path = pulsePaths[i];
      const u = reduced ? path.offset : (t * path.speed + path.offset) % 1;
      mesh.position.copy(path.curve.getPoint(u));
    });
    if (particles.current && !reduced && !neuralView.paused) particles.current.rotation.y += delta * 0.025;
  });
  return (
    <group ref={root}>
      <mesh ref={aura}>
        <sphereGeometry args={[1.48, 32, 32]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.06} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} />
      </mesh>
      <mesh rotation={[0.4, 0.2, 0]}>
        <icosahedronGeometry args={[1.52, 1]} />
        <meshBasicMaterial color="#7c3aed" wireframe transparent opacity={0.09} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <group ref={left}>
        <mesh geometry={parts.leftMesh}><meshBasicMaterial color="#0e7490" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        <mesh geometry={parts.leftMesh}><meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
        <points geometry={parts.leftPoints}><pointsMaterial size={0.022} vertexColors transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation /></points>
      </group>
      <group ref={right}>
        <mesh geometry={parts.rightMesh}><meshBasicMaterial color="#5b21b6" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        <mesh geometry={parts.rightMesh}><meshBasicMaterial color="#a78bfa" wireframe transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
        <points geometry={parts.rightPoints}><pointsMaterial size={0.022} vertexColors transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation /></points>
      </group>
      <mesh geometry={bridgeGeometry}><meshBasicMaterial color="#f5c451" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      {bridgeNodes.map((position, i) => (
        <mesh key={"bridge" + i} position={position}><sphereGeometry args={[i === 4 ? 0.055 : 0.032, 16, 16]} /><meshBasicMaterial color="#ffe9a8" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={"bp" + i} ref={(mesh) => { bridgePulses.current[i] = mesh; }}><sphereGeometry args={[0.035, 16, 16]} /><meshBasicMaterial color="#fff3c4" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      ))}
      {pulsePaths.map((path, i) => (
        <mesh key={"np" + i} ref={(mesh) => { neuralPulses.current[i] = mesh; }}><sphereGeometry args={[0.022, 12, 12]} /><meshBasicMaterial color={i % 4 === 0 ? "#f5c451" : "#67e8f9"} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      ))}
      <HudRing radius={1.58} color="#22d3ee" speed={0.32} arc={Math.PI * 1.45} tilt={1.18} ticks={48} glyphs={12} reduced={reduced} />
      <HudRing radius={1.8} color="#f5c451" speed={-0.2} arc={Math.PI * 1.1} tilt={1.38} ticks={36} glyphs={9} reduced={reduced} />
      <HudRing radius={2.02} color="#a78bfa" speed={0.13} arc={Math.PI * 1.7} tilt={0.98} ticks={60} glyphs={15} reduced={reduced} />
      <points ref={particles} geometry={particleGeometry}><pointsMaterial size={0.025} vertexColors transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation /></points>
    </group>
  );
}
useGLTF.preload(BRAIN_URL);
