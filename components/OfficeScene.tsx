"use client";

import { Canvas } from "@react-three/fiber";
import { Float, Html, OrbitControls } from "@react-three/drei";
import { agents, type Agent } from "@/lib/agents";

function Desk({ position, agent, selected, onSelect }: { position: [number, number, number]; agent: Agent; selected: boolean; onSelect: () => void }) {
  return (
    <group position={position} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
      <mesh position={[0, 0.48, 0]} castShadow>
        <boxGeometry args={[1.45, 0.12, 0.85]} />
        <meshStandardMaterial color={selected ? "#34566a" : "#26364a"} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.23, 0]}><boxGeometry args={[0.12, 0.46, 0.12]} /><meshStandardMaterial color="#63758a" /></mesh>
      <mesh position={[0, 0.88, -0.22]}><boxGeometry args={[0.62, 0.42, 0.055]} /><meshStandardMaterial color="#101d2b" emissive={agent.color} emissiveIntensity={0.5} /></mesh>
      <Float speed={1.4} floatIntensity={0.12}>
        <group position={[0, 1.35, 0.28]}>
          <mesh castShadow><capsuleGeometry args={[0.22, 0.34, 5, 10]} /><meshStandardMaterial color={agent.color} /></mesh>
          <mesh position={[0, 0.38, 0]} castShadow><sphereGeometry args={[0.19, 20, 16]} /><meshStandardMaterial color="#d8b49a" /></mesh>
          <mesh position={[0, 0.39, 0.17]}><sphereGeometry args={[0.035, 10, 10]} /><meshStandardMaterial color="#172638" /></mesh>
        </group>
      </Float>
      <Html position={[0, 2.05, 0]} center distanceFactor={10} style={{ pointerEvents: "none" }}>
        <div className="scene-label"><strong>{agent.name}</strong><span>{agent.title}</span></div>
      </Html>
      {selected && <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.9, 1.02, 48]} /><meshBasicMaterial color="#7bd7df" /></mesh>}
    </group>
  );
}

export default function OfficeScene({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  const visible = agents.filter((agent) => agent.department !== "Command");
  return (
    <div className="scene-canvas">
      <Canvas camera={{ position: [10, 11, 13], fov: 42 }} shadows>
        <color attach="background" args={["#0b1725"]} />
        <ambientLight intensity={1.2} />
        <directionalLight position={[7, 12, 6]} intensity={2.1} castShadow />
        <pointLight position={[-5, 5, -3]} color="#4b9eb2" intensity={18} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow><planeGeometry args={[22, 17]} /><meshStandardMaterial color="#142438" /></mesh>
        <gridHelper args={[18, 18, "#36516a", "#20364b"]} position={[0, -0.06, 0]} />
        {visible.map((agent, index) => {
          const column = index % 4;
          const row = Math.floor(index / 4);
          return <Desk key={agent.id} position={[(column - 1.5) * 3.3, 0, (row - 1) * 3.5]} agent={agent} selected={selectedId === agent.id} onSelect={() => onSelect(agent.id)} />;
        })}
        <OrbitControls makeDefault target={[0, 1, 0]} minDistance={7} maxDistance={24} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>
      <div className="scene-overlay"><span className="live-dot" /> LIVE OFFICE FLOOR <span>Drag to orbit · Scroll to zoom · Select an employee</span></div>
    </div>
  );
}