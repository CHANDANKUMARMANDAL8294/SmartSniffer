import { useRef, useImperativeHandle, forwardRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, ContactShadows } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type {
  BuzzerMode,
  CircuitComponentId,
  PinConfig,
  SafetyStatus,
} from '../../types';
import {
  NodeMcuModel,
  Mq6SensorModel,
  ActiveBuzzerModel,
  I2cLcdModel,
  PowerSupplyModel,
  BreadboardModel,
  StatusLedModel,
  Sim800lModel,
  GsmPowerModel,
  CircuitWires,
  ExplodedGuides,
  TelemetryCloudLink,
} from './CircuitComponents3D';

export interface CircuitCanvasHandle {
  resetCamera: () => void;
  setPresetView: (preset: 'iso' | 'top' | 'lcd' | 'sensor' | 'gsm') => void;
}

interface Props {
  selectedId: CircuitComponentId | null;
  hoveredId: CircuitComponentId | null;
  onSelect: (id: CircuitComponentId | null) => void;
  onHover: (id: CircuitComponentId | null) => void;
  exploded: boolean;
  showWires: boolean;
  showLabels: boolean;
  showWireLabels: boolean;
  pinConfig: PinConfig;
  ppm: number;
  status: SafetyStatus;
  buzzerMode: BuzzerMode;
  wifiEnabled?: boolean;
  gsmEnabled?: boolean;
  buzzerEnabled?: boolean;
  lcdEnabled?: boolean;
}

const CameraController = forwardRef<CircuitCanvasHandle>((_, ref) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      camera.position.set(0.5, 4.7, 6.4);
      if (controlsRef.current) {
        controlsRef.current.target.set(0.25, 0.25, 0.45);
        controlsRef.current.update();
      }
    },
    setPresetView: (preset) => {
      if (!controlsRef.current) return;
      if (preset === 'iso') {
        camera.position.set(0.5, 4.7, 6.4);
        controlsRef.current.target.set(0.25, 0.25, 0.45);
      } else if (preset === 'top') {
        camera.position.set(0.2, 7.6, 0.9);
        controlsRef.current.target.set(0.2, 0.1, 0.45);
      } else if (preset === 'lcd') {
        camera.position.set(3.7, 1.8, 2.3);
        controlsRef.current.target.set(3.05, 0.55, -0.35);
      } else if (preset === 'sensor') {
        camera.position.set(0.6, 1.9, 3.6);
        controlsRef.current.target.set(0.15, 0.25, 1.25);
      } else if (preset === 'gsm') {
        camera.position.set(3.4, 2.0, 3.8);
        controlsRef.current.target.set(2.9, 0.25, 1.5);
      }
      controlsRef.current.update();
    },
  }));

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={1.8}
      maxDistance={14}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={[0.25, 0.25, 0.45]}
    />
  );
});

export const CircuitLabCanvas = forwardRef<CircuitCanvasHandle, Props>(
  (
    {
      selectedId,
      hoveredId,
      onSelect,
      onHover,
      exploded,
      showWires,
      showLabels,
      showWireLabels,
      pinConfig,
      ppm,
      status,
      buzzerMode,
      wifiEnabled = true,
      gsmEnabled = true,
      buzzerEnabled = true,
      lcdEnabled = true,
    },
    ref
  ) => {
    const shared = {
      selectedId,
      hoveredId,
      onSelect: (id: CircuitComponentId) => onSelect(id),
      onHover,
      exploded,
      showLabels,
    };

    const isDanger = status === 'DANGER';

    return (
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.5, 4.7, 6.4], fov: 44 }}
        onPointerMissed={() => onSelect(null)}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <color attach="background" args={[isDanger ? '#13060a' : '#060b17']} />
        <ambientLight intensity={0.65} />
        <directionalLight
          position={[5, 8, 5]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-4, 4, -2]} intensity={0.8} color="#38bdf8" />
        <pointLight
          position={[0.5, 2.5, 1.5]}
          intensity={isDanger ? 2.4 : status === 'WARNING' ? 1.1 : 0.45}
          color={isDanger ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : '#60a5fa'}
        />

        <mesh position={[0.2, -0.08, 0.45]} receiveShadow>
          <boxGeometry args={[13.2, 0.1, 6.4]} />
          <meshStandardMaterial
            color={isDanger ? '#1a0c10' : '#0b1220'}
            roughness={0.85}
            metalness={0.1}
          />
        </mesh>

        <Grid
          position={[0.2, -0.025, 0.45]}
          args={[13.1, 6.3]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor={isDanger ? '#450a0a' : '#1e293b'}
          sectionSize={2}
          sectionThickness={1}
          sectionColor={isDanger ? '#991b1b' : '#334155'}
          fadeDistance={18}
        />

        <ContactShadows position={[0.2, -0.02, 0.45]} opacity={0.4} scale={13} blur={1.8} />

        <NodeMcuModel {...shared} status={status} ppm={ppm} wifiEnabled={wifiEnabled} />
        <Mq6SensorModel {...shared} status={status} ppm={ppm} />
        <ActiveBuzzerModel {...shared} buzzerMode={buzzerMode} enabled={buzzerEnabled} />
        <I2cLcdModel {...shared} status={status} ppm={ppm} enabled={lcdEnabled} />
        <PowerSupplyModel {...shared} />
        <BreadboardModel {...shared} />
        <StatusLedModel {...shared} status={status} />
        <Sim800lModel {...shared} status={status} enabled={gsmEnabled} />
        <GsmPowerModel {...shared} enabled={gsmEnabled} />

        <CircuitWires
          visible={showWires}
          showWireLabels={showWireLabels}
          exploded={exploded}
          pinConfig={pinConfig}
          status={status}
          buzzerMode={buzzerMode}
          gsmEnabled={gsmEnabled}
          buzzerEnabled={buzzerEnabled}
          lcdEnabled={lcdEnabled}
        />

        <ExplodedGuides exploded={exploded} />
        <TelemetryCloudLink
          exploded={exploded}
          status={status}
          ppm={ppm}
          wifiEnabled={wifiEnabled}
          gsmEnabled={gsmEnabled}
        />

        <CameraController ref={ref} />
      </Canvas>
    );
  }
);
