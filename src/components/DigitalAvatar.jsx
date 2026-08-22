import React, { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, OrbitControls, PerspectiveCamera, RoundedBox, Sparkles } from "@react-three/drei";

function Character({ speaking, listening }) {
  const rootRef = useRef(null);
  const mouthRef = useRef(null);
  const leftEyeRef = useRef(null);
  const rightEyeRef = useRef(null);
  const pulseRef = useRef(null);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(time * 0.42) * 0.08;
      rootRef.current.position.y = Math.sin(time * 1.2) * 0.025;
    }

    if (mouthRef.current) {
      const mouthTarget = speaking
        ? 0.35 + Math.abs(Math.sin(time * 9.2)) * 0.82
        : 0.13;
      mouthRef.current.scale.y +=
        (mouthTarget - mouthRef.current.scale.y) * Math.min(1, delta * 15);
    }

    const blinkTarget = Math.sin(time * 0.72) > 0.993 ? 0.12 : 1;
    [leftEyeRef.current, rightEyeRef.current].forEach((eye) => {
      if (eye) eye.scale.y += (blinkTarget - eye.scale.y) * Math.min(1, delta * 24);
    });

    if (pulseRef.current) {
      const pulse = listening ? 1 + Math.sin(time * 4) * 0.08 : 1;
      pulseRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.18, 0]}>
      <Float speed={1.25} rotationIntensity={0.035} floatIntensity={0.2}>
        <RoundedBox args={[1.65, 1.72, 1.04]} radius={0.35} smoothness={6} position={[0, -1.72, 0]} castShadow>
          <meshStandardMaterial color="#1b3037" roughness={0.42} metalness={0.08} />
        </RoundedBox>
        <RoundedBox args={[1.28, 0.42, 1.08]} radius={0.15} smoothness={5} position={[0, -1.52, 0.55]} castShadow>
          <meshStandardMaterial color="#ef7058" roughness={0.44} />
        </RoundedBox>

        <mesh position={[-0.66, -1.92, 0]} rotation={[0, 0, -0.18]} castShadow>
          <capsuleGeometry args={[0.19, 0.72, 6, 12]} />
          <meshStandardMaterial color="#f1b69d" roughness={0.74} />
        </mesh>
        <mesh position={[0.66, -1.92, 0]} rotation={[0, 0, 0.18]} castShadow>
          <capsuleGeometry args={[0.19, 0.72, 6, 12]} />
          <meshStandardMaterial color="#f1b69d" roughness={0.74} />
        </mesh>

        <RoundedBox args={[2.18, 2.12, 1.7]} radius={0.7} smoothness={8} position={[0, 0.12, 0]} castShadow>
          <meshStandardMaterial color="#f1b69d" roughness={0.72} />
        </RoundedBox>
        <mesh position={[0, 1.04, -0.04]} rotation={[0, 0, 0.05]} castShadow>
          <capsuleGeometry args={[0.73, 0.63, 8, 18]} />
          <meshStandardMaterial color="#17282f" roughness={0.48} />
        </mesh>
        <mesh position={[-1.1, 0.23, 0]} rotation={[0, 0, 0.18]} castShadow>
          <capsuleGeometry args={[0.24, 0.48, 6, 12]} />
          <meshStandardMaterial color="#f1b69d" roughness={0.72} />
        </mesh>
        <mesh position={[1.1, 0.23, 0]} rotation={[0, 0, -0.18]} castShadow>
          <capsuleGeometry args={[0.24, 0.48, 6, 12]} />
          <meshStandardMaterial color="#f1b69d" roughness={0.72} />
        </mesh>

        <mesh ref={leftEyeRef} position={[-0.43, 0.2, 0.83]}>
          <sphereGeometry args={[0.145, 22, 22]} />
          <meshStandardMaterial color="#17282f" roughness={0.28} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.43, 0.2, 0.83]}>
          <sphereGeometry args={[0.145, 22, 22]} />
          <meshStandardMaterial color="#17282f" roughness={0.28} />
        </mesh>
        <mesh position={[-0.55, -0.1, 0.8]}>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial color="#df705f" transparent opacity={0.45} />
        </mesh>
        <mesh position={[0.55, -0.1, 0.8]}>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial color="#df705f" transparent opacity={0.45} />
        </mesh>
        <mesh ref={mouthRef} position={[0, -0.32, 0.85]} scale={[1, 0.13, 0.5]}>
          <sphereGeometry args={[0.22, 22, 14]} />
          <meshStandardMaterial color="#884451" roughness={0.5} />
        </mesh>

        <mesh position={[0.02, 0.81, 0.73]} rotation={[0, 0, -0.12]}>
          <torusGeometry args={[0.27, 0.043, 8, 24, Math.PI]} />
          <meshStandardMaterial color="#ef7058" roughness={0.4} />
        </mesh>
        <mesh position={[0.12, 0.73, 0.76]} rotation={[0.1, 0.1, 0.18]}>
          <torusGeometry args={[0.15, 0.033, 8, 18, Math.PI * 0.82]} />
          <meshStandardMaterial color="#f1c66c" roughness={0.4} />
        </mesh>
      </Float>

      <mesh ref={pulseRef} position={[0, -2.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.16, 1.22, 64]} />
        <meshBasicMaterial color={listening ? "#f1c66c" : "#65d2c1"} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

export function DigitalAvatar({ speaking = false, listening = false, interactive = true }) {
  return (
    <Canvas shadows dpr={[1, 1.6]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
      <PerspectiveCamera makeDefault position={[0, 0.1, 7.2]} fov={31} />
      <color attach="background" args={["#101c21"]} />
      <ambientLight intensity={1.1} color="#fff0e5" />
      <directionalLight position={[-4, 5, 5]} intensity={3.1} color="#ffd4aa" castShadow />
      <pointLight position={[3, 2, 3]} intensity={10} distance={8} color="#5bd2c5" />
      <pointLight position={[-3, -1, 2]} intensity={6} distance={7} color="#ef7058" />
      <Suspense fallback={null}>
        <Character speaking={speaking} listening={listening} />
        <Sparkles count={36} scale={[5.2, 5, 3]} size={2.1} speed={0.3} color="#bcece4" />
        <Environment preset="city" />
      </Suspense>
      {interactive && (
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={1.35}
          maxPolarAngle={1.72}
        />
      )}
    </Canvas>
  );
}
