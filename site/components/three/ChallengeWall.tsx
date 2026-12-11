"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  type Group,
  type MeshStandardMaterial,
} from "three";

const PANELS = [
  { label: "jsd", x: -2.1, color: "#4DE3C1" },
  { label: "managed", x: 0, color: "#A78BFA" },
  { label: "turnstile", x: 2.1, color: "#60A5FA" },
];

const PANEL_INTRO_MS = 640;
const INTRO_MS = 1200;
const INTRO_FRAMES = 72; // one-shot invalidate loop, then frameloop="demand" goes quiet again

let glowTexture: CanvasTexture | null = null;
function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,0.85)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new CanvasTexture(canvas);
  return glowTexture;
}

function Glow({
  position,
  color,
  scale,
  opacity,
}: {
  position: [number, number, number];
  color: string;
  scale: number;
  opacity: number;
}) {
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial
        map={getGlowTexture()}
        color={color}
        blending={AdditiveBlending}
        depthWrite={false}
        transparent
        opacity={opacity}
      />
    </sprite>
  );
}

function Entrance() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    let frame = 0;
    let raf = 0;
    const tick = () => {
      invalidate();
      if (++frame < INTRO_FRAMES) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [invalidate]);
  return null;
}

function Panel({
  x,
  color,
  active,
}: {
  x: number;
  color: string;
  active: boolean;
}) {
  const group = useRef<Group>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const start = useRef<number | null>(null);

  useFrame(() => {
    if (start.current === null) start.current = performance.now();
    const p = Math.min(1, (performance.now() - start.current) / PANEL_INTRO_MS);
    const e = 1 - (1 - p) ** 3;
    if (group.current) {
      group.current.position.y = 0.45 - (1 - e) * 0.45;
      group.current.scale.setScalar(0.92 + 0.08 * e);
    }
    if (material.current) {
      material.current.emissiveIntensity =
        (active ? 0.52 : 0.16) * (0.25 + 0.75 * e);
    }
  });

  return (
    <group ref={group} position={[x, 0.45, 0]}>
      <mesh>
        <boxGeometry args={[1.65, 1.05, 0.07]} />
        <meshStandardMaterial
          ref={material}
          color={color}
          emissive={color}
          emissiveIntensity={active ? 0.52 : 0.16}
          roughness={0.42}
          metalness={0.18}
        />
      </mesh>
    </group>
  );
}

function Token({ active }: { active: boolean }) {
  const group = useRef<Group>(null);
  const start = useRef<number | null>(null);
  // The clearance token is deliberately static: the design forbids auto-rotating models.
  useFrame(() => {
    if (start.current === null) start.current = performance.now();
    const p = Math.min(1, (performance.now() - start.current) / INTRO_MS);
    const e = 1 - (1 - p) ** 3;
    if (group.current) group.current.position.y = -1.15 - (1 - e) * 0.6;
  });
  return (
    <>
      <Glow
        position={[0, -1.15, 0.05]}
        color="#4DE3C1"
        scale={1.4}
        opacity={0.35}
      />
      <group ref={group} position={[0, -1.15, 0.1]}>
        <mesh>
          <icosahedronGeometry args={[0.3, 0]} />
          <meshStandardMaterial
            color="#4DE3C1"
            emissive="#4DE3C1"
            emissiveIntensity={active ? 0.85 : 0.6}
            roughness={0.2}
            metalness={0.1}
          />
        </mesh>
      </group>
    </>
  );
}

function Sweep() {
  const mesh = useRef<Group>(null);
  const start = useRef<number | null>(null);
  useFrame(() => {
    if (start.current === null) start.current = performance.now();
    const p = Math.min(1, (performance.now() - start.current) / INTRO_MS);
    const e = p < 1 ? 1 - (1 - p) ** 2 : 1;
    if (!mesh.current) return;
    mesh.current.position.x = -2.9 + 5.8 * e;
    mesh.current.visible = p < 1;
  });
  return (
    <group ref={mesh} position={[-2.9, 0.45, 0.9]}>
      <Glow position={[0, 0, 0]} color="#EAF1F8" scale={0.9} opacity={0.5} />
    </group>
  );
}

function CameraRig() {
  const { camera, pointer, invalidate, gl } = useThree();
  const leaving = useRef(false);

  // `frameloop="demand"` means pointer movement alone does not schedule a frame.
  // R3F only invalidates on pointer handlers attached to objects, and these meshes
  // have none, so wire the DOM element to invalidate explicitly.
  useEffect(() => {
    const el = gl.domElement;
    const onMove = () => {
      leaving.current = false;
      invalidate();
    };
    const onLeave = () => {
      leaving.current = true;
      invalidate();
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [gl, invalidate]);

  /* eslint-disable react-hooks/immutability -- R3F cameras are imperative three.js
     objects; mutating position inside useFrame is the documented pattern and the
     React Compiler rule does not model it. */
  useFrame(() => {
    const w = window as Window & {
      __CF_SCENE_METRICS?: boolean;
      __sceneFrames?: number;
    };
    if (w.__CF_SCENE_METRICS) w.__sceneFrames = (w.__sceneFrames ?? 0) + 1;

    const targetX = leaving.current ? 0 : pointer.x * 0.35;
    const targetY = leaving.current ? 0 : pointer.y * 0.18;
    const dx = targetX - camera.position.x;
    const dy = targetY - camera.position.y;
    if (Math.abs(dx) < 0.002 && Math.abs(dy) < 0.002) return;
    camera.position.x += dx * 0.12;
    camera.position.y += dy * 0.12;
    camera.lookAt(0, 0, 0);
    invalidate();
  });
  /* eslint-enable react-hooks/immutability */
  return null;
}

export default function ChallengeWall({
  tier = "full",
  selected = null,
}: {
  tier?: "full" | "lite";
  selected?: string | null;
}) {
  return (
    <Canvas
      dpr={tier === "lite" ? 1 : [1, 1.5]}
      camera={{ position: [0, 0, 6], fov: 45 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      frameloop="demand"
      style={{ width: "100%", height: "100%" }}
    >
      <Entrance />
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 4, 5]} intensity={1.15} />
      <pointLight position={[-3, 2, 2]} color="#A78BFA" intensity={1.6} />
      <pointLight position={[3, -2, 3]} color="#4DE3C1" intensity={0.5} />
      {PANELS.map((panel) => (
        <group key={`${panel.label}-glow`}>
          <Glow
            position={[panel.x, 0.45, -0.3]}
            color={panel.color}
            scale={2.2}
            opacity={0.16}
          />
        </group>
      ))}
      {PANELS.map((panel) => (
        <Panel
          key={panel.label}
          x={panel.x}
          color={panel.color}
          active={selected === panel.label}
        />
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 5.4, 8]} />
        <meshStandardMaterial
          color="#4DE3C1"
          emissive="#4DE3C1"
          emissiveIntensity={0.55}
        />
      </mesh>
      <Token active={selected === null} />
      <Sweep />
      <CameraRig />
    </Canvas>
  );
}
