import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Float, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { SafetyStatus } from '../../types';

function GasParticles({ status, ppm }: { status: SafetyStatus; ppm: number }) {
  const count = 48;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        angle: (i / count) * Math.PI * 2 + Math.random() * 0.5,
        radius: 0.08 + Math.random() * 0.25,
        speed: 0.4 + Math.random() * 0.7,
        offset: Math.random() * 10,
        scale: 0.025 + Math.random() * 0.035,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    const intensity = status === 'DANGER' ? 1.5 : status === 'WARNING' ? 0.9 : 0.25;
    seeds.forEach((s, i) => {
      const cycle = ((t * s.speed * intensity + s.offset) % 2.4) / 2.4;
      const x = 0.0 + Math.cos(s.angle + t * 0.6) * (s.radius + cycle * 0.45) + cycle * 0.75;
      const y = 1.15 + Math.sin(cycle * Math.PI) * 0.35 - cycle * 0.2;
      const z = Math.sin(s.angle + t * 0.6) * (s.radius + cycle * 0.45);
      const scl = s.scale * Math.sin(cycle * Math.PI) * (status === 'SAFE' ? 0.35 : 1.25);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(0.001, scl));
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  const color =
    status === 'DANGER' ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : '#38bdf8';

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={ppm > 199 ? 1.1 : 0.4}
        transparent
        opacity={status === 'SAFE' ? 0.18 : 0.55}
      />
    </instancedMesh>
  );
}

function LpgCylinderAndSensor({ status, ppm }: { status: SafetyStatus; ppm: number }) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const sensorLedRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (pulseRef.current) {
      const speed = status === 'DANGER' ? 6 : status === 'WARNING' ? 3 : 1.5;
      const s = 1 + Math.sin(t * speed) * 0.08;
      pulseRef.current.scale.set(s, 1, s);
    }
    if (sensorLedRef.current) {
      const mat = sensorLedRef.current.material as THREE.MeshStandardMaterial;
      if (status === 'DANGER') {
        mat.emissiveIntensity = 1.2 + Math.sin(t * 14) * 1.0;
      } else if (status === 'WARNING') {
        mat.emissiveIntensity = 0.8 + Math.sin(t * 6) * 0.6;
      } else {
        mat.emissiveIntensity = 0.9;
      }
    }
  });

  const statusColor =
    status === 'DANGER' ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : '#10b981';

  return (
    <group position={[0, -0.55, 0]}>
      {/* Base status ring */}
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.78, 0]}>
        <ringGeometry args={[1.25, 1.38, 64]} />
        <meshStandardMaterial
          color={statusColor}
          emissive={statusColor}
          emissiveIntensity={1.4}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* LPG Cylinder */}
      <group position={[-0.45, 0, 0]}>
        {/* Foot ring */}
        <mesh position={[0, -0.68, 0]}>
          <cylinderGeometry args={[0.42, 0.46, 0.16, 36]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
        </mesh>

        {/* Bottom dome */}
        <mesh position={[0, -0.45, 0]}>
          <sphereGeometry args={[0.56, 36, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.45} roughness={0.32} />
        </mesh>

        {/* Main cylinder body */}
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.56, 0.56, 1.2, 40]} />
          <meshStandardMaterial color="#dc2626" metalness={0.42} roughness={0.3} />
        </mesh>

        {/* Specular safety stripe */}
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.564, 0.564, 0.12, 40]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.2} roughness={0.4} />
        </mesh>

        {/* Top shoulder dome */}
        <mesh position={[0, 0.75, 0]}>
          <sphereGeometry args={[0.56, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.45} roughness={0.32} />
        </mesh>

        {/* Protective collar / shroud */}
        <mesh position={[0, 1.32, 0]}>
          <cylinderGeometry args={[0.27, 0.3, 0.34, 28, 1, true]} />
          <meshStandardMaterial
            color="#991b1b"
            metalness={0.5}
            roughness={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 1.48, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.032, 12, 32]} />
          <meshStandardMaterial color="#991b1b" metalness={0.5} roughness={0.35} />
        </mesh>

        {/* Brass valve & regulator */}
        <mesh position={[0, 1.36, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 0.24, 18]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0.14, 1.42, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.2, 20]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
        </mesh>
        {/* Handwheel */}
        <mesh position={[0, 1.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.11, 0.022, 10, 24]} />
          <meshStandardMaterial color="#0f172a" metalness={0.3} roughness={0.5} />
        </mesh>
      </group>

      {/* SmartSniffer Detector Unit mounted next to Cylinder */}
      <Float speed={1.5} rotationIntensity={0.05} floatIntensity={0.08}>
        <group position={[0.92, 0.55, 0.12]} rotation={[0, -0.32, 0]}>
          {/* SmartSniffer Enclosure */}
          <mesh>
            <boxGeometry args={[0.72, 0.5, 0.22]} />
            <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.115]}>
            <boxGeometry args={[0.66, 0.44, 0.02]} />
            <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.5} />
          </mesh>

          {/* Mini OLED/LCD readout bar */}
          <mesh position={[0, 0.1, 0.13]}>
            <planeGeometry args={[0.48, 0.16]} />
            <meshStandardMaterial
              color="#052e16"
              emissive={statusColor}
              emissiveIntensity={0.35}
            />
          </mesh>

          {/* MQ-6 Cylindrical Mesh Head */}
          <mesh position={[-0.16, -0.1, 0.17]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 0.12, 24]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.16, -0.1, 0.235]}>
            <cylinderGeometry args={[0.09, 0.09, 0.015, 24]} />
            <meshStandardMaterial
              color="#94a3b8"
              emissive={status === 'DANGER' ? '#ef4444' : '#fb923c'}
              emissiveIntensity={status === 'DANGER' ? 0.9 : 0.25}
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>

          {/* Status LED */}
          <mesh ref={sensorLedRef} position={[0.2, -0.1, 0.14]}>
            <sphereGeometry args={[0.042, 16, 16]} />
            <meshStandardMaterial
              color={statusColor}
              emissive={statusColor}
              emissiveIntensity={1.2}
            />
          </mesh>

          {/* Wi-Fi Stub Antenna */}
          <mesh position={[0.28, 0.34, 0]}>
            <cylinderGeometry args={[0.022, 0.028, 0.28, 14]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.3} />
          </mesh>

          <Html position={[-0.45, 0.72, 0]} center distanceFactor={6.5} zIndexRange={[10, 0]}>
            <div className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-sky-400/40 text-[10px] sm:text-[11px] font-mono text-white whitespace-nowrap shadow-lg">
              MQ-6 + ESP8266 • <span className="text-sky-400">{ppm} PPM</span>
            </div>
          </Html>
        </group>
      </Float>

      <GasParticles status={status} ppm={ppm} />
    </group>
  );
}

export function HeroCylinderScene({ status, ppm }: { status: SafetyStatus; ppm: number }) {
  return (
    <div className="w-full h-[310px] sm:h-[420px] lg:h-[480px] relative rounded-3xl overflow-hidden border border-slate-700/60 bg-gradient-to-b from-slate-900/70 to-[#050914] touch-none">
      <Canvas camera={{ position: [2.25, 1.55, 3.45], fov: 46 }} dpr={[1, 2]}>
        <color attach="background" args={['#050a16']} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 6, 4]} intensity={1.35} color="#e0f2fe" />
        <pointLight position={[-3, 3, -2]} intensity={0.8} color="#38bdf8" />
        <pointLight
          position={[1.5, 1.2, 1.5]}
          intensity={status === 'DANGER' ? 2.2 : 0.7}
          color={status === 'DANGER' ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : '#10b981'}
        />

        <LpgCylinderAndSensor status={status} ppm={ppm} />

        <ContactShadows
          position={[0, -1.33, 0]}
          opacity={0.5}
          scale={7}
          blur={2.4}
          far={3}
        />
        <OrbitControls
          enablePan={false}
          minDistance={2.2}
          maxDistance={5.5}
          autoRotate
          autoRotateSpeed={0.9}
          maxPolarAngle={Math.PI / 2 - 0.05}
        />
      </Canvas>

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
        <span className="px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700/70 text-[11px] font-mono text-slate-300">
          Drag to rotate • Scroll to zoom
        </span>
        <span className="px-3 py-1 rounded-full bg-slate-950/80 border border-sky-500/40 text-[11px] font-mono text-sky-300">
          3D LPG Sensor Twin
        </span>
      </div>
    </div>
  );
}
