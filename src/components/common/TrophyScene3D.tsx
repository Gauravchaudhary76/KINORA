import { Canvas, useFrame } from '@react-three/fiber'
import React, { Component, useMemo, useRef } from 'react'
import * as THREE from 'three'

function TrophyCrest({ unlockedRatio }: { unlockedRatio: number }) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (0.45 + unlockedRatio * 0.4)
    }
  })

  return (
    <group ref={groupRef}>
      {/* Cup / Crown geometric form */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.68, 0.34, 0.92, 8]} />
        <meshStandardMaterial
          color="#b8f135"
          metalness={0.7}
          roughness={0.22}
          emissive="#84cc16"
          emissiveIntensity={0.28 + unlockedRatio * 0.35}
        />
      </mesh>
      {/* Stem */}
      <mesh position={[0, -0.38, 0]}>
        <cylinderGeometry args={[0.14, 0.22, 0.45, 8]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Pedestal Base */}
      <mesh position={[0, -0.72, 0]}>
        <cylinderGeometry args={[0.52, 0.62, 0.24, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Orbiting prestige ring */}
      <mesh rotation={[Math.PI / 3, 0.2, 0]}>
        <torusGeometry args={[1.05, 0.025, 16, 48]} />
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

function isWebGLReady(): boolean {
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

export function TrophyScene3D({
  unlockedRatio = 0.3,
}: {
  unlockedRatio?: number
}) {
  const webglOk = useMemo(() => isWebGLReady(), [])

  const fallback = (
    <div className="w-full h-44 rounded-2xl bg-[var(--ff-surface-2)] border border-[var(--ff-border)] flex flex-col items-center justify-center gap-2">
      <div className="w-16 h-16 rounded-2xl bg-lime-400/15 border border-lime-400/40 flex items-center justify-center text-lime-400 font-extrabold text-xl">
        ★
      </div>
      <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--ff-muted)]">
        3D Achievement Crest
      </span>
    </div>
  )

  if (!webglOk) return fallback

  return (
    <div className="relative w-full h-44 rounded-2xl overflow-hidden bg-black/30 border border-[var(--ff-border)]">
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas camera={{ position: [0, 0.1, 3.2], fov: 44 }} dpr={[1, 1.5]}>
          <ambientLight intensity={0.7} />
          <pointLight position={[3, 4, 3]} intensity={1.8} color="#b8f135" />
          <pointLight position={[-3, -2, 2]} intensity={1} color="#22d3ee" />
          <TrophyCrest unlockedRatio={unlockedRatio} />
        </Canvas>
      </WebGLErrorBoundary>
      <span className="pointer-events-none absolute bottom-2 right-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-lime-400/80">
        3D Prestige Crest
      </span>
    </div>
  )
}
