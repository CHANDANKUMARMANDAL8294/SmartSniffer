import { useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import type {
  BuzzerMode,
  CircuitComponentId,
  PinConfig,
  SafetyStatus,
} from '../../types';
import { CIRCUIT_COMPONENTS } from './circuitMetadata';

interface CommonProps {
  selectedId: CircuitComponentId | null;
  hoveredId: CircuitComponentId | null;
  onSelect: (id: CircuitComponentId) => void;
  onHover: (id: CircuitComponentId | null) => void;
  exploded: boolean;
  showLabels: boolean;
}

const BASE_POS: Record<CircuitComponentId, [number, number, number]> = {
  breadboard: [-2.45, 0.05, 0.0],
  led: [-2.25, 0.25, -0.15],
  buzzer: [-4.3, 0.2, -0.35],
  power: [-2.45, 0.18, 1.55],
  nodemcu: [0.15, 0.22, 0.0],
  mq6: [0.15, 0.18, 1.55],
  lcd: [3.05, 0.52, -0.35],
  gsm: [2.45, 0.24, 1.55],
  gsmPower: [4.2, 0.2, 1.55],
};

const EXPLODED_OFFSET: Record<CircuitComponentId, [number, number, number]> = {
  breadboard: [-0.55, -0.32, 0.0],
  led: [-0.65, 0.85, -0.35],
  buzzer: [-1.15, 0.7, -0.55],
  power: [-0.55, 0.45, 0.95],
  nodemcu: [0.0, 0.9, 0.0],
  mq6: [0.0, 0.55, 1.05],
  lcd: [1.15, 0.75, -0.25],
  gsm: [0.75, 0.65, 1.05],
  gsmPower: [1.35, 0.45, 1.05],
};

function useExplodedPosition(id: CircuitComponentId, exploded: boolean) {
  const groupRef = useRef<THREE.Group>(null);
  const base = BASE_POS[id];
  const off = EXPLODED_OFFSET[id];

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const tx = base[0] + (exploded ? off[0] : 0);
    const ty = base[1] + (exploded ? off[1] : 0);
    const tz = base[2] + (exploded ? off[2] : 0);
    const lerpFactor = Math.min(1, delta * 7);
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, tx, lerpFactor);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, ty, lerpFactor);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, tz, lerpFactor);
  });

  return groupRef;
}

function getWorldAnchor(
  id: CircuitComponentId,
  localOffset: [number, number, number],
  exploded: boolean
): THREE.Vector3 {
  const b = BASE_POS[id];
  const o = EXPLODED_OFFSET[id];
  return new THREE.Vector3(
    b[0] + (exploded ? o[0] : 0) + localOffset[0],
    b[1] + (exploded ? o[1] : 0) + localOffset[1],
    b[2] + (exploded ? o[2] : 0) + localOffset[2]
  );
}

function SelectableWrapper({
  id,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  exploded,
  showLabels,
  labelOffset = [0, 0.65, 0],
  dimmed = false,
  children,
}: CommonProps & {
  id: CircuitComponentId;
  labelOffset?: [number, number, number];
  dimmed?: boolean;
  children: React.ReactNode;
}) {
  const ref = useExplodedPosition(id, exploded);
  const isSelected = selectedId === id;
  const isHovered = hoveredId === id;
  const meta = CIRCUIT_COMPONENTS[id];

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(id);
  };
  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(id);
    document.body.style.cursor = 'pointer';
  };
  const handleOut = () => {
    onHover(null);
    document.body.style.cursor = 'auto';
  };

  return (
    <group
      ref={ref}
      position={BASE_POS[id]}
      onClick={handleClick}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
    >
      {children}

      {(isSelected || isHovered) && (
        <mesh position={[0, -0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45, 0.53, 32]} />
          <meshBasicMaterial
            color={isSelected ? '#38bdf8' : '#7dd3fc'}
            transparent
            opacity={isSelected ? 0.85 : 0.45}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {(showLabels || isHovered || isSelected) && (
        <Html position={labelOffset} center distanceFactor={9.5} zIndexRange={[10, 0]}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect(id);
            }}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold whitespace-nowrap border backdrop-blur-md transition shadow-lg ${
              isSelected
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : dimmed
                  ? 'bg-slate-950/70 text-slate-500 border-slate-800'
                  : isHovered
                    ? 'bg-slate-900/95 text-sky-300 border-sky-400/70'
                    : 'bg-slate-950/85 text-slate-200 border-slate-700/80'
            }`}
          >
            {meta.shortLabel}
            {dimmed ? ' (OFF)' : ''}
          </button>
        </Html>
      )}
    </group>
  );
}

/* 1. NodeMCU ESP8266 */
export function NodeMcuModel(
  props: CommonProps & { status: SafetyStatus; ppm: number; wifiEnabled: boolean }
) {
  const { selectedId, hoveredId, status, wifiEnabled } = props;
  const highlight = selectedId === 'nodemcu' || hoveredId === 'nodemcu';
  const wifiRing1 = useRef<THREE.Mesh>(null);
  const wifiRing2 = useRef<THREE.Mesh>(null);
  const procRingRef = useRef<THREE.Mesh>(null);

  const shieldTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ESP-12E', 128, 92);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ESP8266MOD', 128, 128);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Wi-Fi 2.4GHz', 128, 168);
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const speed = status === 'DANGER' ? 2.2 : status === 'WARNING' ? 1.4 : 0.85;
    [wifiRing1.current, wifiRing2.current].forEach((ring, idx) => {
      if (!ring) return;
      ring.visible = wifiEnabled;
      if (!wifiEnabled) return;
      const phase = (t * speed + idx * 0.5) % 1;
      ring.scale.setScalar(0.5 + phase * 1.5);
      ring.position.y = 0.25 + phase * 0.72;
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.7;
    });

    if (procRingRef.current) {
      procRingRef.current.visible = status !== 'SAFE';
      if (status !== 'SAFE') {
        procRingRef.current.rotation.z = t * (status === 'DANGER' ? 5 : 2.5);
        const s = 1 + Math.sin(t * 8) * 0.08;
        procRingRef.current.scale.set(s, s, 1);
      }
    }
  });

  const pinOffsets = useMemo(
    () => Array.from({ length: 15 }, (_, i) => -0.77 + i * 0.11),
    []
  );

  const waveColor = status === 'DANGER' ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : '#38bdf8';

  return (
    <SelectableWrapper {...props} id="nodemcu" labelOffset={[0, 0.72, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.07, 1.02]} />
        <meshStandardMaterial
          color="#111827"
          roughness={0.45}
          metalness={0.25}
          emissive={highlight ? '#0ea5e9' : status === 'DANGER' ? '#7f1d1d' : '#000000'}
          emissiveIntensity={highlight ? 0.25 : status === 'DANGER' ? 0.2 : 0}
        />
      </mesh>

      <mesh position={[-0.36, 0.055, 0]}>
        <boxGeometry args={[0.92, 0.04, 0.66]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>

      <mesh position={[-0.22, 0.11, 0]}>
        <boxGeometry args={[0.56, 0.09, 0.54]} />
        <meshStandardMaterial map={shieldTexture} metalness={0.8} roughness={0.25} />
      </mesh>

      <mesh ref={procRingRef} position={[-0.22, 0.165, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.31, 0.36, 6]} />
        <meshBasicMaterial color={waveColor} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[-0.71, 0.08, 0]}>
        <boxGeometry args={[0.18, 0.015, 0.52]} />
        <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.25} />
      </mesh>

      <mesh position={[0.45, 0.06, 0]}>
        <boxGeometry args={[0.22, 0.04, 0.22]} />
        <meshStandardMaterial color="#090d16" roughness={0.35} />
      </mesh>

      <mesh position={[0.93, 0.075, 0]}>
        <boxGeometry args={[0.18, 0.09, 0.32]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
      </mesh>

      <mesh position={[0.72, 0.06, -0.26]}>
        <boxGeometry args={[0.12, 0.05, 0.12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} />
      </mesh>
      <mesh position={[0.72, 0.06, 0.26]}>
        <boxGeometry args={[0.12, 0.05, 0.12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} />
      </mesh>

      <mesh position={[0.25, 0.06, -0.22]}>
        <sphereGeometry args={[0.025, 12, 12]} />
        <meshStandardMaterial
          color={status === 'DANGER' ? '#ef4444' : '#38bdf8'}
          emissive={status === 'DANGER' ? '#ef4444' : '#38bdf8'}
          emissiveIntensity={status === 'DANGER' ? 2.4 : 1.5}
        />
      </mesh>

      {pinOffsets.map((x, idx) => (
        <group key={idx}>
          <mesh position={[x, -0.06, -0.44]}>
            <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[x, 0.05, -0.44]}>
            <boxGeometry args={[0.055, 0.05, 0.06]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh position={[x, -0.06, 0.44]}>
            <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[x, 0.05, 0.44]}>
            <boxGeometry args={[0.055, 0.05, 0.06]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        </group>
      ))}

      <mesh ref={wifiRing1} position={[-0.65, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.014, 8, 32]} />
        <meshBasicMaterial color={waveColor} transparent opacity={0.6} />
      </mesh>
      <mesh ref={wifiRing2} position={[-0.65, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.014, 8, 32]} />
        <meshBasicMaterial color={waveColor} transparent opacity={0.45} />
      </mesh>
    </SelectableWrapper>
  );
}

/* 2. MQ-6 LPG Gas Sensor Module */
export function Mq6SensorModel(
  props: CommonProps & { status: SafetyStatus; ppm: number }
) {
  const { selectedId, hoveredId, status, ppm } = props;
  const highlight = selectedId === 'mq6' || hoveredId === 'mq6';
  const glowRef = useRef<THREE.Mesh>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshStandardMaterial;
      const baseGlow = 0.25 + Math.min(2.0, ppm / 260);
      mat.emissiveIntensity = baseGlow + Math.sin(t * (status === 'DANGER' ? 12 : 3)) * 0.3;
    }
    if (pulseRingRef.current) {
      const active = status !== 'SAFE';
      pulseRingRef.current.visible = active;
      if (active) {
        const phase = (t * (status === 'DANGER' ? 2.6 : 1.2)) % 1;
        pulseRingRef.current.scale.setScalar(0.5 + phase * 1.85);
        (pulseRingRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.8;
      }
    }
  });

  return (
    <SelectableWrapper {...props} id="mq6" labelOffset={[0, 0.65, 0.1]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.06, 1.15]} />
        <meshStandardMaterial
          color="#1d4ed8"
          roughness={0.35}
          metalness={0.2}
          emissive={highlight ? '#38bdf8' : status === 'DANGER' ? '#ef4444' : '#000000'}
          emissiveIntensity={highlight ? 0.28 : status === 'DANGER' ? 0.25 : 0}
        />
      </mesh>

      <mesh position={[0, 0.17, 0.15]}>
        <cylinderGeometry args={[0.26, 0.28, 0.28, 28]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh ref={glowRef} position={[0, 0.315, 0.15]}>
        <cylinderGeometry args={[0.21, 0.21, 0.02, 24]} />
        <meshStandardMaterial
          color="#475569"
          emissive={status === 'DANGER' ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : '#fb923c'}
          emissiveIntensity={0.45}
          metalness={0.5}
          roughness={0.4}
        />
      </mesh>

      <mesh ref={pulseRingRef} position={[0, 0.36, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.22, 0.29, 32]} />
        <meshBasicMaterial
          color={status === 'DANGER' ? '#ef4444' : '#f59e0b'}
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[-0.2, 0.075, -0.25]}>
        <boxGeometry args={[0.18, 0.09, 0.18]} />
        <meshStandardMaterial color="#2563eb" roughness={0.4} />
      </mesh>

      <mesh position={[0.22, 0.05, -0.22]}>
        <sphereGeometry args={[0.028, 12, 12]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0.22, 0.05, -0.32]}>
        <sphereGeometry args={[0.032, 12, 12]} />
        <meshStandardMaterial
          color={status !== 'SAFE' ? '#ef4444' : '#334155'}
          emissive={status !== 'SAFE' ? '#ef4444' : '#000000'}
          emissiveIntensity={2.0}
        />
      </mesh>

      {[-0.21, -0.07, 0.07, 0.21].map((x, idx) => (
        <mesh key={idx} position={[x, 0.06, -0.58]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.16, 8]} />
          <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
    </SelectableWrapper>
  );
}

/* 3. 5V Active Buzzer */
export function ActiveBuzzerModel(
  props: CommonProps & { buzzerMode: BuzzerMode; enabled: boolean }
) {
  const { selectedId, hoveredId, buzzerMode, enabled } = props;
  const highlight = selectedId === 'buzzer' || hoveredId === 'buzzer';
  const bodyRef = useRef<THREE.Group>(null);
  const wave1Ref = useRef<THREE.Mesh>(null);
  const wave2Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const isIntermittentActive = buzzerMode === 'INTERMITTENT' && (t % 1.0) < 0.28;
    const active = enabled && (buzzerMode === 'CONTINUOUS' || isIntermittentActive);

    if (bodyRef.current) {
      if (active) {
        bodyRef.current.position.x = Math.sin(t * 78) * 0.02;
        bodyRef.current.position.z = Math.cos(t * 70) * 0.02;
      } else {
        bodyRef.current.position.set(0, 0, 0);
      }
    }

    [wave1Ref.current, wave2Ref.current].forEach((wave, idx) => {
      if (!wave) return;
      wave.visible = active;
      if (active) {
        const phase = (t * 2.6 + idx * 0.5) % 1;
        wave.scale.setScalar(0.5 + phase * 2.1);
        wave.position.y = 0.28 + phase * 0.52;
        (wave.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.8;
      }
    });
  });

  const waveColor = buzzerMode === 'CONTINUOUS' ? '#ef4444' : '#f59e0b';

  return (
    <SelectableWrapper {...props} id="buzzer" dimmed={!enabled} labelOffset={[0, 0.68, 0]}>
      <group ref={bodyRef}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.28, 32]} />
          <meshStandardMaterial
            color={enabled ? '#0f172a' : '#334155'}
            roughness={0.38}
            metalness={0.2}
            emissive={highlight ? '#38bdf8' : '#000000'}
            emissiveIntensity={highlight ? 0.28 : 0}
          />
        </mesh>
        <mesh position={[0, 0.282, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.07, 0.14, 24]} />
          <meshStandardMaterial color="#475569" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.281, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.01, 20]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} />
        </mesh>
        <mesh position={[-0.08, -0.05, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.14, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
        </mesh>
        <mesh position={[0.08, -0.05, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.14, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
        </mesh>
      </group>

      <mesh ref={wave1Ref} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.25, 0.014, 8, 32]} />
        <meshBasicMaterial color={waveColor} transparent opacity={0.75} />
      </mesh>
      <mesh ref={wave2Ref} position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.25, 0.014, 8, 32]} />
        <meshBasicMaterial color={waveColor} transparent opacity={0.55} />
      </mesh>
    </SelectableWrapper>
  );
}

/* 4. I2C 16x2 LCD Display with Emergency Messages */
export function I2cLcdModel(
  props: CommonProps & { status: SafetyStatus; ppm: number; enabled?: boolean }
) {
  const { selectedId, hoveredId, status, ppm, enabled = true } = props;
  const highlight = selectedId === 'lcd' || hoveredId === 'lcd';

  const lcdCanvas = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    return canvas;
  }, []);

  const lcdTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(lcdCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [lcdCanvas]);

  useMemo(() => {
    const ctx = lcdCanvas.getContext('2d');
    if (!ctx) return;

    if (!enabled) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 28px "JetBrains Mono", monospace';
      ctx.fillText('LCD DISABLED', 120, 138);
      lcdTexture.needsUpdate = true;
      return;
    }

    const bg =
      status === 'DANGER'
        ? '#7f1d1d'
        : status === 'WARNING'
          ? '#78350f'
          : '#3f6212';
    const fg =
      status === 'DANGER'
        ? '#fecaca'
        : status === 'WARNING'
          ? '#fef08a'
          : '#ecfccb';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    for (let x = 20; x < 492; x += 29) {
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x, 234);
      ctx.stroke();
    }

    ctx.fillStyle = fg;
    ctx.font = 'bold 32px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SMARTSNIFFER 2.0', 24, 68);

    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.fillText(`GAS: ${String(ppm).padStart(3, ' ')} PPM`, 24, 136);

    const statusLine =
      status === 'DANGER'
        ? 'GAS LEAKAGE DETECTED'
        : status === 'WARNING'
          ? 'GAS WARNING'
          : 'STATUS: SAFE';
    ctx.font =
      status === 'DANGER'
        ? 'bold 28px "JetBrains Mono", monospace'
        : 'bold 32px "JetBrains Mono", monospace';
    ctx.fillText(statusLine, 24, 206);

    lcdTexture.needsUpdate = true;
  }, [lcdCanvas, lcdTexture, ppm, status, enabled]);

  return (
    <SelectableWrapper {...props} id="lcd" dimmed={!enabled} labelOffset={[0, 0.95, 0]}>
      <group rotation={[-0.28, -0.22, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.5, 1.12, 0.08]} />
          <meshStandardMaterial
            color="#15803d"
            roughness={0.42}
            metalness={0.18}
            emissive={highlight ? '#38bdf8' : '#000000'}
            emissiveIntensity={highlight ? 0.22 : 0}
          />
        </mesh>

        <mesh position={[0.04, 0, 0.075]}>
          <boxGeometry args={[2.1, 0.82, 0.09]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.4} />
        </mesh>

        <mesh position={[0.04, 0, 0.123]}>
          <planeGeometry args={[1.92, 0.66]} />
          <meshBasicMaterial map={lcdTexture} />
        </mesh>

        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i} position={[-0.95 + i * 0.11, 0.48, 0.055]}>
            <cylinderGeometry args={[0.015, 0.015, 0.05, 8]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} />
          </mesh>
        ))}

        <mesh position={[-0.55, 0, -0.07]}>
          <boxGeometry args={[1.05, 0.48, 0.06]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>

        {[0.18, 0.06, -0.06, -0.18].map((y, idx) => (
          <mesh key={idx} position={[-1.28, y, -0.03]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.016, 0.016, 0.16, 8]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} />
          </mesh>
        ))}
      </group>
    </SelectableWrapper>
  );
}

/* 5. 5V Regulated Power Supply */
export function PowerSupplyModel(props: CommonProps) {
  const { selectedId, hoveredId } = props;
  const highlight = selectedId === 'power' || hoveredId === 'power';

  return (
    <SelectableWrapper {...props} id="power" labelOffset={[0, 0.55, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.24, 0.68]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.4}
          metalness={0.4}
          emissive={highlight ? '#38bdf8' : '#000000'}
          emissiveIntensity={highlight ? 0.25 : 0}
        />
      </mesh>
      <mesh position={[-0.52, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 0.24, 16]} />
        <meshStandardMaterial color="#090d16" roughness={0.5} />
      </mesh>
      <mesh position={[0.48, 0.07, -0.12]}>
        <boxGeometry args={[0.2, 0.16, 0.36]} />
        <meshStandardMaterial color="#16a34a" roughness={0.45} />
      </mesh>
      <mesh position={[0.15, 0.13, 0.18]}>
        <sphereGeometry args={[0.032, 12, 12]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} />
      </mesh>
    </SelectableWrapper>
  );
}

/* 6. 400-Point Breadboard */
export function BreadboardModel(props: CommonProps) {
  const { selectedId, hoveredId } = props;
  const highlight = selectedId === 'breadboard' || hoveredId === 'breadboard';

  const bbTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(20, 18, 472, 4);
    ctx.fillRect(20, 234, 472, 4);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(20, 40, 472, 4);
    ctx.fillRect(20, 212, 472, 4);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(16, 120, 480, 16);

    ctx.fillStyle = '#1e293b';
    for (let c = 0; c < 30; c++) {
      const x = 32 + c * 15.5;
      [28, 48, 68, 82, 96, 110, 146, 160, 174, 188, 202, 224].forEach((y) => {
        ctx.fillRect(x - 2, y - 2, 4, 4);
      });
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  return (
    <SelectableWrapper {...props} id="breadboard" labelOffset={[0, 0.45, -0.5]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.14, 1.25]} />
        <meshStandardMaterial
          map={bbTexture}
          roughness={0.55}
          emissive={highlight ? '#38bdf8' : '#000000'}
          emissiveIntensity={highlight ? 0.18 : 0}
        />
      </mesh>
    </SelectableWrapper>
  );
}

/* 7. Status Alert LED */
export function StatusLedModel(props: CommonProps & { status: SafetyStatus }) {
  const { selectedId, hoveredId, status } = props;
  const highlight = selectedId === 'led' || hoveredId === 'led';
  const bulbRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!bulbRef.current) return;
    const t = clock.getElapsedTime();
    const mat = bulbRef.current.material as THREE.MeshStandardMaterial;
    if (status === 'DANGER') {
      mat.emissiveIntensity = 1.8 + Math.sin(t * 14) * 1.0;
    } else if (status === 'WARNING') {
      mat.emissiveIntensity = (t % 1.0) < 0.3 ? 1.8 : 0.2;
    } else {
      mat.emissiveIntensity = 0.15;
    }
  });

  return (
    <SelectableWrapper {...props} id="led" labelOffset={[0, 0.48, 0]}>
      <mesh ref={bulbRef} position={[0, 0.1, 0]}>
        <sphereGeometry args={[0.065, 18, 18]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive={highlight ? '#38bdf8' : '#ef4444'}
          emissiveIntensity={0.4}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.065, 0.075, 0.1, 18]} />
        <meshStandardMaterial color="#dc2626" roughness={0.25} />
      </mesh>
      <mesh position={[-0.025, -0.06, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.14, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
      </mesh>
      <mesh position={[0.025, -0.06, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.14, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
      </mesh>
    </SelectableWrapper>
  );
}

/* 8. SIM800L GSM Cellular Module */
export function Sim800lModel(
  props: CommonProps & { status: SafetyStatus; enabled: boolean }
) {
  const { selectedId, hoveredId, status, enabled } = props;
  const highlight = selectedId === 'gsm' || hoveredId === 'gsm';
  const netLedRef = useRef<THREE.Mesh>(null);
  const gsmWave1 = useRef<THREE.Mesh>(null);
  const gsmWave2 = useRef<THREE.Mesh>(null);

  const chipTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SIM800L', 128, 105);
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = '#334155';
    ctx.fillText('GSM / GPRS', 128, 148);
    ctx.fillText('QUAD-BAND', 128, 182);
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (netLedRef.current) {
      const mat = netLedRef.current.material as THREE.MeshStandardMaterial;
      if (!enabled) {
        mat.emissiveIntensity = 0;
      } else if (status === 'DANGER') {
        mat.emissiveIntensity = (t * 8) % 1 < 0.5 ? 2.4 : 0.2;
      } else {
        mat.emissiveIntensity = t % 2.4 < 0.18 ? 1.8 : 0.1;
      }
    }

    [gsmWave1.current, gsmWave2.current].forEach((wave, idx) => {
      if (!wave) return;
      const show = enabled && (status === 'DANGER' || status === 'WARNING');
      wave.visible = show;
      if (!show) return;
      const phase = (t * (status === 'DANGER' ? 2.1 : 1.0) + idx * 0.5) % 1;
      wave.scale.setScalar(0.45 + phase * 1.6);
      wave.position.y = 0.5 + phase * 0.65;
      (wave.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.78;
    });
  });

  const waveColor = status === 'DANGER' ? '#ef4444' : '#d946ef';

  return (
    <SelectableWrapper {...props} id="gsm" dimmed={!enabled} labelOffset={[0, 0.85, 0.1]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.96, 0.06, 0.92]} />
        <meshStandardMaterial
          color={enabled ? '#b91c1c' : '#475569'}
          roughness={0.4}
          metalness={0.22}
          emissive={highlight ? '#38bdf8' : status === 'DANGER' && enabled ? '#dc2626' : '#000000'}
          emissiveIntensity={highlight ? 0.28 : status === 'DANGER' && enabled ? 0.25 : 0}
        />
      </mesh>

      <mesh position={[0.04, 0.09, 0.06]}>
        <boxGeometry args={[0.62, 0.11, 0.62]} />
        <meshStandardMaterial map={chipTex} metalness={0.85} roughness={0.25} />
      </mesh>

      <group position={[-0.36, 0.26, -0.32]}>
        <mesh>
          <cylinderGeometry args={[0.045, 0.045, 0.42, 12, 6, true]} />
          <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} wireframe />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.028, 0.028, 0.06, 12]} />
          <meshStandardMaterial color="#facc15" metalness={0.9} />
        </mesh>
      </group>

      <mesh ref={netLedRef} position={[0.32, 0.055, -0.32]}>
        <sphereGeometry args={[0.032, 12, 12]} />
        <meshStandardMaterial
          color={enabled ? '#f43f5e' : '#334155'}
          emissive={enabled ? '#f43f5e' : '#000000'}
          emissiveIntensity={1.2}
        />
      </mesh>

      {[-0.24, -0.12, 0, 0.12, 0.24].map((x, idx) => (
        <mesh key={idx} position={[x, 0.05, -0.47]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.15, 8]} />
          <meshStandardMaterial color="#facc15" metalness={0.9} />
        </mesh>
      ))}

      <mesh ref={gsmWave1} position={[-0.36, 0.52, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.015, 8, 32]} />
        <meshBasicMaterial color={waveColor} transparent opacity={0.75} />
      </mesh>
      <mesh ref={gsmWave2} position={[-0.36, 0.72, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.015, 8, 32]} />
        <meshBasicMaterial color={waveColor} transparent opacity={0.55} />
      </mesh>
    </SelectableWrapper>
  );
}

/* 9. Dedicated 4.0V 2A GSM Power Supply */
export function GsmPowerModel(props: CommonProps & { enabled: boolean }) {
  const { selectedId, hoveredId, enabled } = props;
  const highlight = selectedId === 'gsmPower' || hoveredId === 'gsmPower';

  return (
    <SelectableWrapper {...props} id="gsmPower" dimmed={!enabled} labelOffset={[0, 0.62, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.08, 0.14, 0.74]} />
        <meshStandardMaterial
          color={enabled ? '#0f766e' : '#334155'}
          roughness={0.42}
          metalness={0.3}
          emissive={highlight ? '#38bdf8' : '#000000'}
          emissiveIntensity={highlight ? 0.25 : 0}
        />
      </mesh>
      <mesh position={[-0.18, 0.14, 0.1]}>
        <boxGeometry args={[0.3, 0.16, 0.3]} />
        <meshStandardMaterial color="#1e293b" metalness={0.4} />
      </mesh>
      <mesh position={[0.26, 0.2, 0.12]}>
        <cylinderGeometry args={[0.11, 0.11, 0.28, 20]} />
        <meshStandardMaterial color="#0284c7" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0.26, 0.345, 0.12]}>
        <cylinderGeometry args={[0.1, 0.1, 0.01, 20]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
      </mesh>
      <mesh position={[-0.4, 0.12, -0.2]}>
        <boxGeometry args={[0.18, 0.14, 0.24]} />
        <meshStandardMaterial color="#16a34a" />
      </mesh>
      <mesh position={[0.36, 0.09, -0.22]}>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshStandardMaterial
          color={enabled ? '#22c55e' : '#475569'}
          emissive={enabled ? '#22c55e' : '#000000'}
          emissiveIntensity={1.5}
        />
      </mesh>
    </SelectableWrapper>
  );
}

interface WireSpec {
  id: string;
  label: string;
  color: string;
  from: [CircuitComponentId, [number, number, number]];
  to: [CircuitComponentId, [number, number, number]];
  arcHeight: number;
  flowActive?: boolean;
  flowSpeed?: number;
  flowColor?: string;
  enabled?: boolean;
}

function JumperWire({
  spec,
  exploded,
  showLabels,
}: {
  spec: WireSpec;
  exploded: boolean;
  showLabels: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const pulseRef = useRef<THREE.Mesh>(null);

  const curve = useMemo(() => {
    const start = getWorldAnchor(spec.from[0], spec.from[1], exploded);
    const end = getWorldAnchor(spec.to[0], spec.to[1], exploded);
    const mid1 = new THREE.Vector3().lerpVectors(start, end, 0.25);
    const mid2 = new THREE.Vector3().lerpVectors(start, end, 0.75);
    mid1.y += spec.arcHeight;
    mid2.y += spec.arcHeight;
    return new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
  }, [spec, exploded]);

  const tubeGeo = useMemo(
    () => new THREE.TubeGeometry(curve, 28, hovered ? 0.022 : 0.016, 8, false),
    [curve, hovered]
  );
  const midPoint = useMemo(() => curve.getPoint(0.5), [curve]);

  useFrame(({ clock }) => {
    if (!pulseRef.current || !spec.flowActive) return;
    const t = (clock.getElapsedTime() * (spec.flowSpeed || 0.7)) % 1;
    pulseRef.current.position.copy(curve.getPointAt(t));
  });

  if (spec.enabled === false) return null;

  return (
    <group>
      <mesh
        geometry={tubeGeo}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <meshStandardMaterial
          color={spec.color}
          roughness={0.35}
          emissive={hovered ? spec.color : '#000000'}
          emissiveIntensity={hovered ? 0.65 : 0}
        />
      </mesh>

      {spec.flowActive && (
        <mesh ref={pulseRef}>
          <sphereGeometry args={[0.044, 12, 12]} />
          <meshBasicMaterial color={spec.flowColor || '#fef08a'} />
        </mesh>
      )}

      {(hovered || showLabels) && (
        <Html position={[midPoint.x, midPoint.y + 0.12, midPoint.z]} center distanceFactor={10} zIndexRange={[10, 0]}>
          <div className="px-2 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[10px] font-mono text-slate-200 whitespace-nowrap pointer-events-none">
            {spec.label}
          </div>
        </Html>
      )}
    </group>
  );
}

export function CircuitWires({
  visible,
  showWireLabels,
  exploded,
  pinConfig,
  status,
  buzzerMode,
  gsmEnabled,
  buzzerEnabled,
  lcdEnabled,
}: {
  visible: boolean;
  showWireLabels: boolean;
  exploded: boolean;
  pinConfig: PinConfig;
  status: SafetyStatus;
  buzzerMode: BuzzerMode;
  gsmEnabled: boolean;
  buzzerEnabled: boolean;
  lcdEnabled: boolean;
}) {
  if (!visible) return null;

  const isDanger = status === 'DANGER';
  const alarmFlow = buzzerEnabled && buzzerMode !== 'OFF';
  const analogSpeed = isDanger ? 1.65 : status === 'WARNING' ? 1.0 : 0.55;

  const wires: WireSpec[] = [
    {
      id: 'vcc-psu-bb',
      label: 'VCC +5V (Red)',
      color: '#ef4444',
      from: ['power', [0.46, 0.12, -0.18]],
      to: ['breadboard', [-0.6, 0.08, 0.5]],
      arcHeight: 0.25,
    },
    {
      id: 'vcc-bb-mcu',
      label: 'VCC -> VIN (Red)',
      color: '#ef4444',
      from: ['breadboard', [0.85, 0.08, 0.5]],
      to: ['nodemcu', [0.77, 0.06, 0.44]],
      arcHeight: 0.28,
    },
    {
      id: 'vcc-bb-mq6',
      label: 'VCC +5V -> MQ-6 (Red)',
      color: '#ef4444',
      from: ['breadboard', [0.4, 0.08, 0.5]],
      to: ['mq6', [-0.21, 0.06, -0.58]],
      arcHeight: 0.22,
    },
    {
      id: 'vcc-mcu-lcd',
      label: 'VCC +5V -> LCD (Red)',
      color: '#ef4444',
      from: ['nodemcu', [0.77, 0.06, -0.44]],
      to: ['lcd', [-1.25, 0.08, -0.02]],
      arcHeight: 0.36,
      enabled: lcdEnabled,
    },
    {
      id: 'gnd-psu-bb',
      label: 'GND (Black)',
      color: '#1e293b',
      from: ['power', [0.46, 0.12, -0.04]],
      to: ['breadboard', [-0.4, 0.08, 0.42]],
      arcHeight: 0.2,
    },
    {
      id: 'gnd-bb-mcu',
      label: 'GND -> NodeMCU (Black)',
      color: '#1e293b',
      from: ['breadboard', [0.95, 0.08, 0.42]],
      to: ['nodemcu', [0.55, 0.06, 0.44]],
      arcHeight: 0.22,
    },
    {
      id: 'gnd-bb-mq6',
      label: 'GND -> MQ-6 (Black)',
      color: '#1e293b',
      from: ['breadboard', [0.6, 0.08, 0.42]],
      to: ['mq6', [-0.07, 0.06, -0.58]],
      arcHeight: 0.18,
    },
    {
      id: 'gnd-bb-buzzer',
      label: 'GND -> Buzzer - (Black)',
      color: '#1e293b',
      from: ['breadboard', [-1.05, 0.08, -0.42]],
      to: ['buzzer', [0.08, 0.02, 0]],
      arcHeight: 0.22,
      enabled: buzzerEnabled,
    },
    {
      id: 'gnd-bb-led',
      label: 'GND -> LED - (Black)',
      color: '#1e293b',
      from: ['breadboard', [-0.1, 0.08, -0.42]],
      to: ['led', [0.025, -0.02, 0]],
      arcHeight: 0.1,
    },
    {
      id: 'gnd-mcu-lcd',
      label: 'GND -> LCD (Black)',
      color: '#1e293b',
      from: ['nodemcu', [0.55, 0.06, -0.44]],
      to: ['lcd', [-1.25, 0.19, -0.05]],
      arcHeight: 0.3,
      enabled: lcdEnabled,
    },
    {
      id: 'analog-mq6-a0',
      label: 'AOUT -> A0 (Yellow Analog)',
      color: '#eab308',
      from: ['mq6', [0.21, 0.06, -0.58]],
      to: ['nodemcu', [-0.77, 0.06, 0.44]],
      arcHeight: 0.34,
      flowActive: true,
      flowSpeed: analogSpeed,
      flowColor: isDanger ? '#ef4444' : '#fde047',
    },
    {
      id: 'i2c-sda',
      label: `${pinConfig.lcdSda} -> LCD SDA (Green I2C)`,
      color: '#22c55e',
      from: ['nodemcu', [-0.44, 0.06, -0.44]],
      to: ['lcd', [-1.25, -0.04, 0.02]],
      arcHeight: 0.42,
      flowActive: lcdEnabled,
      flowSpeed: isDanger ? 1.5 : 0.85,
      flowColor: isDanger ? '#ef4444' : '#4ade80',
      enabled: lcdEnabled,
    },
    {
      id: 'i2c-scl',
      label: `${pinConfig.lcdScl} -> LCD SCL (Blue I2C)`,
      color: '#0ea5e9',
      from: ['nodemcu', [-0.55, 0.06, -0.44]],
      to: ['lcd', [-1.25, -0.15, 0.05]],
      arcHeight: 0.48,
      flowActive: lcdEnabled,
      flowSpeed: isDanger ? 1.5 : 0.85,
      flowColor: isDanger ? '#ef4444' : '#38bdf8',
      enabled: lcdEnabled,
    },
    {
      id: 'dig-buzzer',
      label: `${pinConfig.buzzerPin} -> Buzzer + (Blue Digital)`,
      color: '#3b82f6',
      from: ['nodemcu', [0.05, 0.06, -0.44]],
      to: ['buzzer', [-0.08, 0.02, 0]],
      arcHeight: 0.44,
      flowActive: alarmFlow,
      flowSpeed: buzzerMode === 'CONTINUOUS' ? 1.7 : 0.9,
      flowColor: '#ef4444',
      enabled: buzzerEnabled,
    },
    {
      id: 'dig-led',
      label: `${pinConfig.statusLedPin} -> Status LED + (Green)`,
      color: '#10b981',
      from: ['nodemcu', [0.18, 0.06, -0.44]],
      to: ['led', [-0.025, -0.02, 0]],
      arcHeight: 0.32,
      flowActive: status !== 'SAFE',
      flowSpeed: 1.2,
      flowColor: isDanger ? '#ef4444' : '#fbbf24',
    },
    {
      id: 'gsm-uart-tx',
      label: `${pinConfig.gsmTx} -> SIM800L RXD (Magenta UART)`,
      color: '#d946ef',
      from: ['nodemcu', [0.32, 0.06, 0.44]],
      to: ['gsm', [0.0, 0.05, -0.47]],
      arcHeight: 0.38,
      flowActive: gsmEnabled && isDanger,
      flowSpeed: 1.65,
      flowColor: '#ef4444',
      enabled: gsmEnabled,
    },
    {
      id: 'gsm-uart-rx',
      label: `${pinConfig.gsmRx} <- SIM800L TXD (Purple UART)`,
      color: '#a855f7',
      from: ['nodemcu', [0.43, 0.06, 0.44]],
      to: ['gsm', [0.12, 0.05, -0.47]],
      arcHeight: 0.44,
      flowActive: gsmEnabled && status !== 'SAFE',
      flowSpeed: 1.15,
      flowColor: isDanger ? '#ef4444' : '#e879f9',
      enabled: gsmEnabled,
    },
    {
      id: 'gsm-vcc-4v',
      label: 'Dedicated 4.0V 2A -> SIM800L VCC (Red)',
      color: '#dc2626',
      from: ['gsmPower', [-0.4, 0.14, -0.24]],
      to: ['gsm', [-0.24, 0.05, -0.47]],
      arcHeight: 0.28,
      flowActive: gsmEnabled && isDanger,
      flowSpeed: 1.4,
      flowColor: '#fca5a5',
      enabled: gsmEnabled,
    },
    {
      id: 'gsm-gnd',
      label: 'GSM Common GND (Black)',
      color: '#1e293b',
      from: ['gsmPower', [-0.4, 0.14, -0.14]],
      to: ['gsm', [-0.12, 0.05, -0.47]],
      arcHeight: 0.22,
      enabled: gsmEnabled,
    },
    {
      id: 'gsm-common-gnd-mcu',
      label: 'Shared GND -> NodeMCU (Black)',
      color: '#1e293b',
      from: ['gsm', [-0.12, 0.05, -0.47]],
      to: ['nodemcu', [0.55, 0.06, 0.44]],
      arcHeight: 0.2,
      enabled: gsmEnabled,
    },
  ];

  return (
    <group>
      {wires.map((w) => (
        <JumperWire key={w.id} spec={w} exploded={exploded} showLabels={showWireLabels} />
      ))}
    </group>
  );
}

export function ExplodedGuides({ exploded }: { exploded: boolean }) {
  if (!exploded) return null;
  const ids = Object.keys(BASE_POS) as CircuitComponentId[];

  return (
    <group>
      {ids.map((id) => {
        const b = BASE_POS[id];
        const o = EXPLODED_OFFSET[id];
        return (
          <Line
            key={id}
            points={[
              [b[0], b[1], b[2]],
              [b[0] + o[0], b[1] + o[1], b[2] + o[2]],
            ]}
            color="#38bdf8"
            lineWidth={1.2}
            dashed
            dashSize={0.12}
            gapSize={0.08}
            transparent
            opacity={0.5}
          />
        );
      })}
    </group>
  );
}

export function TelemetryCloudLink({
  exploded,
  status,
  ppm,
  wifiEnabled,
  gsmEnabled,
}: {
  exploded: boolean;
  status: SafetyStatus;
  ppm: number;
  wifiEnabled: boolean;
  gsmEnabled: boolean;
}) {
  const wifiPacketRef = useRef<THREE.Mesh>(null);
  const gsmPacketRef = useRef<THREE.Mesh>(null);

  const wifiStart = useMemo(() => getWorldAnchor('nodemcu', [-0.65, 0.25, 0], exploded), [exploded]);
  const wifiEnd = useMemo(() => new THREE.Vector3(-0.3, 2.35, -0.75), []);
  const wifiCurve = useMemo(() => {
    const mid = new THREE.Vector3().lerpVectors(wifiStart, wifiEnd, 0.5);
    mid.x -= 0.35;
    return new THREE.CatmullRomCurve3([wifiStart, mid, wifiEnd]);
  }, [wifiStart, wifiEnd]);

  const gsmStart = useMemo(() => getWorldAnchor('gsm', [-0.36, 0.45, -0.32], exploded), [exploded]);
  const gsmEnd = useMemo(() => new THREE.Vector3(2.8, 2.25, 0.9), []);
  const gsmCurve = useMemo(() => {
    const mid = new THREE.Vector3().lerpVectors(gsmStart, gsmEnd, 0.5);
    mid.y += 0.35;
    return new THREE.CatmullRomCurve3([gsmStart, mid, gsmEnd]);
  }, [gsmStart, gsmEnd]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (wifiPacketRef.current && wifiEnabled) {
      const p = (t * (status === 'DANGER' ? 1.5 : 0.75)) % 1;
      wifiPacketRef.current.position.copy(wifiCurve.getPointAt(p));
    }
    if (gsmPacketRef.current && gsmEnabled) {
      const p = (t * (status === 'DANGER' ? 1.35 : 0.55)) % 1;
      gsmPacketRef.current.position.copy(gsmCurve.getPointAt(p));
    }
  });

  const isDanger = status === 'DANGER';
  const wifiColor = isDanger ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : '#38bdf8';
  const gsmColor = isDanger ? '#ef4444' : '#d946ef';

  return (
    <group>
      {wifiEnabled && (
        <group>
          <Line
            points={wifiCurve.getPoints(24)}
            color={wifiColor}
            lineWidth={1.6}
            dashed
            dashSize={0.14}
            gapSize={0.08}
            transparent
            opacity={0.65}
          />
          <mesh ref={wifiPacketRef}>
            <sphereGeometry args={[0.058, 14, 14]} />
            <meshBasicMaterial color={wifiColor} />
          </mesh>
          <Html position={[wifiEnd.x, wifiEnd.y + 0.18, wifiEnd.z]} center distanceFactor={10.5} zIndexRange={[10, 0]}>
            <div
              className={`px-2.5 py-1 rounded-full border text-[10px] font-mono whitespace-nowrap shadow-lg ${
                isDanger
                  ? 'bg-red-950/90 border-red-400 text-red-200 animate-pulse'
                  : 'bg-slate-950/90 border-sky-400/50 text-sky-200'
              }`}
            >
              Wi-Fi → Backend / Push / SOS ({ppm} PPM)
            </div>
          </Html>
        </group>
      )}

      {gsmEnabled && (
        <group>
          <Line
            points={gsmCurve.getPoints(24)}
            color={gsmColor}
            lineWidth={1.6}
            dashed
            dashSize={0.14}
            gapSize={0.08}
            transparent
            opacity={isDanger ? 0.85 : 0.5}
          />
          <mesh ref={gsmPacketRef}>
            <sphereGeometry args={[0.058, 14, 14]} />
            <meshBasicMaterial color={gsmColor} />
          </mesh>
          <Html position={[gsmEnd.x, gsmEnd.y + 0.18, gsmEnd.z]} center distanceFactor={10.5} zIndexRange={[10, 0]}>
            <div
              className={`px-2.5 py-1 rounded-full border text-[10px] font-mono whitespace-nowrap shadow-lg ${
                isDanger
                  ? 'bg-red-950/90 border-red-400 text-red-200 animate-pulse'
                  : 'bg-slate-950/90 border-fuchsia-400/50 text-fuchsia-200'
              }`}
            >
              GSM SIM800L → {isDanger ? 'SMS & Voice Call ACTIVE' : 'Cellular Standby'}
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}
