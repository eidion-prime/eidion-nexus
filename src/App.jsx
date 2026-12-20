
import { useEffect, useMemo, useRef, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Stars,
  useGLTF,
  Html,
} from "@react-three/drei";
import * as THREE from "three";
import "./App.css";
import ChatPanel from "./ChatPanel";
import BookmarksPanel from "./BookmarksPanel";
import OmniboxPanel from "./OmniboxPanel";
import AgentPanel from "./AgentPanel";
import VirtualComputer from "./VirtualComputer";
import VoicePanel from "./VoicePanel";
import AegisPanel from "./AegisPanel";
import ProfilePanel from "./ProfilePanel";
import FeaturesPanel from "./FeaturesPanel";
import TrustPanel from "./TrustPanel";
import GrowthPanel from "./GrowthPanel";
import SocialPanel from "./SocialPanel";
import NavShell from "./NavShell";
import NeuralCore from "./NeuralCore";
import { NeuralCoreControls, NeuralViewRig } from "./NeuralCoreControls";
import ErrorBoundary from "./ErrorBoundary";

const BRAIN_URL = `${import.meta.env.BASE_URL}models/brain.glb`;
const REDUCED_MOTION =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Keep the whole Neural Core in frame on narrow (phone) viewports:
// dolly the camera back as the stage aspect ratio shrinks.
function CameraRig() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    camera.position.z = Math.min(8.5, Math.max(5, 5.2 / Math.max(aspect, 0.55)));
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

// ---------------------------------------------
// HOLOGRAPHIC BRAIN
// ---------------------------------------------

function HolographicBrain() {
  const { scene } = useGLTF(BRAIN_URL);
  const brain = useRef();
  const glow = useRef();

  const model = useMemo(() => {
    const clone = scene.clone(true);

    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    const maxDimension = Math.max(size.x, size.y, size.z) || 1;
    const scale = 2.5 / maxDimension;

    clone.position.copy(center).multiplyScalar(-scale);
    clone.scale.setScalar(scale);

    clone.traverse((child) => {
      if (!child.isMesh) return;

      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];

      const hologramMaterials = materials.map((original) => {
        const material = original.clone();

        material.color.set("#e8b34e");
        material.emissive = new THREE.Color("#b87519");
        material.emissiveIntensity = 1.1;
        material.metalness = 0.75;
        material.roughness = 0.25;
        material.transparent = true;
        material.opacity = 0.62;
        material.depthWrite = false;
        material.side = THREE.DoubleSide;

        return material;
      });

      child.material = Array.isArray(child.material)
        ? hologramMaterials
        : hologramMaterials[0];

      child.castShadow = true;
      child.receiveShadow = true;
    });

    return clone;
  }, [scene]);

  useFrame((state) => {
    if (REDUCED_MOTION) return;
    const time = state.clock.elapsedTime;
    const phase = (time * 1.1) % 1;

    const beatOne = Math.exp(-Math.pow((phase - 0.10) / 0.045, 2));
    const beatTwo = Math.exp(-Math.pow((phase - 0.28) / 0.055, 2));
    const heartbeat = beatOne + beatTwo * 0.7;

    if (brain.current) {
      brain.current.scale.setScalar(1 + heartbeat * 0.035);
      brain.current.rotation.y = Math.sin(time * 0.2) * 0.09;
    }

    if (glow.current) {
      glow.current.intensity = 2 + heartbeat * 6;
    }
  });

  return (
    <group>
      <group ref={brain}>
        <primitive object={model} />

        <pointLight
          ref={glow}
          position={[0, 0, 1.4]}
          color="#ffc45c"
          intensity={2}
          distance={5}
        />
      </group>
    </group>
  );
}

// ---------------------------------------------
// ENERGY RINGS
// ---------------------------------------------

function EnergyRings() {
  const rings = useRef();

  useFrame((state, delta) => {
    if (!rings.current || REDUCED_MOTION) return;

    rings.current.rotation.y += delta * 0.12;
    rings.current.rotation.z += delta * 0.025;

    const pulse = 1 + Math.sin(state.clock.elapsedTime * 7) * 0.012;
    rings.current.scale.setScalar(pulse);
  });

  return (
    <group ref={rings}>
      {[1.65, 1.85, 2.05].map((radius, index) => (
        <mesh
          key={index}
          rotation={[
            Math.PI / 2 + index * 0.2,
            index * 0.3,
            index * 0.2,
          ]}
        >
          <torusGeometry args={[radius, 0.008, 12, 180]} />

          <meshBasicMaterial
            color="#e9b653"
            transparent
            opacity={0.65}
          />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------
// 3D NEURAL SCENE
// ---------------------------------------------

function Scene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 42 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false }}
    >
      <color attach="background" args={["#050505"]} />
      <NeuralViewRig />

      <ambientLight intensity={1.5} />

      <pointLight position={[3, 3, 4]} intensity={35} color="#ffcf79" />
      <pointLight position={[-3, -2, 2]} intensity={20} color="#a65b16" />

      <Stars radius={45} depth={35} count={1000} factor={2} fade />

      <Suspense
        fallback={
          <Html center>
            <div style={{ color: "#e8b34e", whiteSpace: "nowrap" }}>
              INITIALIZING NEURAL CORE...
            </div>
          </Html>
        }
      >
        <NeuralCore />
      </Suspense>

      

      <OrbitControls
        enableZoom={false} minDistance={3} maxDistance={9}
        enablePan={false}
        rotateSpeed={0.5}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={(Math.PI * 2) / 3}
      />
    </Canvas>
  );
}

// ---------------------------------------------
// MAIN EIDION APPLICATION
// ---------------------------------------------

export default function App() {
  return (
    <main className="nexus">

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">E</span>

          <div>
            <h1>
              EIDION <span>NEXUS</span>
            </h1>

            <p>EVOLVING INTELLIGENCE</p>
          </div>
        </div>

        <div className="system-status">
          <span className="status-dot" />
          NEURAL CORE ONLINE
        </div>
      </header>

      <section className="hero">

        <div className="hero-copy">
          <p className="eyebrow">
            THE NEXT EVOLUTION OF INTELLIGENCE
          </p>

          <h2>
            Beyond the
            <br />
            <span>Digital Mind.</span>
          </h2>

          <p className="description">
            An intelligent digital environment designed to connect
            knowledge, creativity and technology.
          </p>

          <button
            className="launch-button"
            onClick={() =>
              document.getElementById("command-centre")?.scrollIntoView({
                behavior: "smooth",
              })
            }
          >
            OPEN COMMAND CENTRE ↗
          </button>
        </div>

        <div className="brain-stage">
          <ErrorBoundary><Scene /></ErrorBoundary>
<NeuralCoreControls />
          <div className="core-label">
            EIDION NEURAL CORE
          </div>
        </div>

      </section>

      {/* ONE CHAT PANEL ONLY */}

      <div id="command-centre">
        <NavShell />
      <section aria-label="Command Centre chat"><ChatPanel /></section>
      </div>

      <VoicePanel />
      <OmniboxPanel />
        <AgentPanel />
      <VirtualComputer />
      <AegisPanel />
      <ProfilePanel />
      <FeaturesPanel />
<TrustPanel />
<GrowthPanel />
<SocialPanel />

      <BookmarksPanel />

      <footer>
        <span>EIDION TECHNOLOGIES</span>
        <span>NEURAL SYSTEMS · NEXUS INTERFACE</span>
        <span>VERSION 1.0</span>
      </footer>

    </main>
  );
}

useGLTF.preload(BRAIN_URL);
