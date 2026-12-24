import { Canvas, useFrame } from '@react-three/fiber'
import React, { Component, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

function KineticCore({ intensity }: { intensity: number }) {
  const groupRef = useRef<THREE.Group>(null)
  const ring1Ref = useRef<THREE.Mesh>(null)
  const ring2Ref = useRef<THREE.Mesh>(null)

  useFrame((state, delta) => {
    const speed = 0.45 + intensity * 0.6
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * speed * 0.7
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.6) * 0.08
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x += delta * 0.55
      ring1Ref.current.rotation.z += delta * 0.35
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * 0.65
      ring2Ref.current.rotation.x -= delta * 0.25
    }
  })

  return (
    <group ref={groupRef}>
      {/* Central kinetic icosahedron */}
      <mesh>
        <icosahedronGeometry args={[0.78, 1]} />
        <meshStandardMaterial
          color="#a3e635"
          wireframe
          emissive="#84cc16"
          emissiveIntensity={0.65}
        />
      </mesh>

      {/* Inner core */}
      <mesh>
        <octahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial
          color="#10b981"
          metalness={0.6}
          roughness={0.25}
          emissive="#10b981"
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Orbiting energy rings */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.18, 0.025, 16, 64]} />
        <meshStandardMaterial
          color="#bef264"
          emissive="#a3e635"
          emissiveIntensity={0.8}
        />
      </mesh>

      <mesh ref={ring2Ref}>
        <torusGeometry args={[1.42, 0.018, 16, 64]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#06b6d4"
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
  )
}

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

function checkWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

export function FitnessScene3D({
  progressPct = 50,
}: {
  progressPct?: number
}) {
  const [hovered, setHovered] = useState(false)
  const webglReady = useMemo(() => checkWebGLAvailable(), [])

  const fallback = (
    <div className="w-full h-full flex items-center justify-center relative overflow-hidden rounded-2xl bg-black/30 border border-lime-400/20">
      <div className="w-24 h-24 rounded-full border-2 border-lime-400/60 animate-spin flex items-center justify-center shadow-[0_0_28px_rgba(163,230,53,0.35)]">
        <div className="w-12 h-12 rounded-xl bg-lime-400/25 border border-lime-400 rotate-45" />
      </div>
      <span className="absolute bottom-2 right-3 text-[10px] uppercase tracking-widest text-lime-400/80">
        Kinetic Core
      </span>
    </div>
  )

  if (!webglReady) {
    return <div className="w-full h-44">{fallback}</div>
  }

  return (
    <div
      className="w-full h-44 rounded-2xl overflow-hidden relative bg-black/30 border border-lime-400/20"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          camera={{ position: [0, 0, 3.6], fov: 45 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true }}
        >
          <ambientLight intensity={0.6} />
          <pointLight position={[3, 3, 3]} intensity={1.8} color="#a3e635" />
          <pointLight position={[-3, -2, 2]} intensity={1} color="#22d3ee" />
          <KineticCore
            intensity={(progressPct / 100) * 0.7 + (hovered ? 0.6 : 0)}
          />
        </Canvas>
      </WebGLErrorBoundary>
      <span className="pointer-events-none absolute bottom-2 right-3 text-[10px] uppercase tracking-widest text-lime-400/80 bg-black/50 px-2 py-0.5 rounded-full border border-lime-400/20">
        3D Kinetic Core
      </span>
    </div>
  )
}
