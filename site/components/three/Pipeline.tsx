"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  type Group,
  type MeshStandardMaterial,
} from "three";

const NODES = [
  { label: "Domain", x: -2.4, color: "#4DE3C1" },
  { label: "Detect", x: -1.2, color: "#60A5FA" },
  { label: "Backend", x: 0, color: "#A78BFA" },
  { label: "Token", x: 1.2, color: "#FBBF24" },
  { label: "Replay", x: 2.4, color: "#4ADE80" },
];

const NODE_INTRO_MS = 720;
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

function Node({
  x,
  color,
  active,
  index,
}: {
  x: number;
  color: string;
  active: boolean;
  index: number;
}) {
  const group = useRef<Group>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const start = useRef<number | null>(null);

  useFrame(() => {
    if (start.current === null) start.current = performance.now();
    const p = Math.min(
      1,
      (performance.now() - start.current - index * 90) / NODE_INTRO_MS,
    );
    const e = p <= 0 ? 0 : 1 - (1 - p) ** 3;
    if (group.current) {
      group.current.position.y = -(1 - e) * 0.5;
      group.current.scale.setScalar(0.6 + 0.4 * e);
    }
    if (material.current) {
      material.current.emissiveIntensity =
        (active ? 0.8 : 0.35) * (0.2 + 0.8 * e);
    }
  });

  return (
    <group ref={group} position={[x, 0, 0]}>
      <mesh>
        <sphereGeometry args={[0.22, 24, 24]} />
        <meshStandardMaterial
          ref={material}
          color={color}
          emissive={color}
          emissiveIntensity={active ? 0.8 : 0.35}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}

export default function Pipeline({
  tier = "full",
  selected = null,
}: {
  tier?: "full" | "lite";
  selected?: string | null;
}) {
  return (
    <Canvas
      dpr={tier === "lite" ? 1 : [1, 1.5]}
      camera={{ position: [0, 0.35, 6], fov: 45 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      frameloop="demand"
      style={{ width: "100%", height: "100%" }}
    >
      <Entrance />
      <ambientLight intensity={0.75} />
      <directionalLight position={[2, 4, 5]} intensity={1.0} />
      <pointLight position={[0, -2.5, 3]} color="#4DE3C1" intensity={0.5} />
      {NODES.map((node) => (
        <Glow
          key={`${node.label}-glow`}
          position={[node.x, 0, -0.35]}
          color={node.color}
          scale={1.3}
          opacity={0.22}
        />
      ))}
      {NODES.slice(0, -1).map((node, index) => {
        const next = NODES[index + 1];
        const active =
          selected === node.label.toLowerCase() ||
          selected === next.label.toLowerCase();
        return (
          <mesh
            key={`${node.label}-line`}
            position={[(node.x + next.x) / 2, 0, 0]}
          >
            <boxGeometry args={[next.x - node.x - 0.48, 0.025, 0.025]} />
            <meshStandardMaterial
              color={active ? "#4DE3C1" : "#223041"}
              emissive={active ? "#4DE3C1" : "#223041"}
              emissiveIntensity={active ? 0.5 : 0.2}
            />
          </mesh>
        );
      })}
      {NODES.map((node, index) => (
        <Node
          key={node.label}
          x={node.x}
          color={node.color}
          active={selected === node.label.toLowerCase()}
          index={index}
        />
      ))}
    </Canvas>
  );
}
