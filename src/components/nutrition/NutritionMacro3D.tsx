import { Canvas, useFrame } from '@react-three/fiber'
import React, { Component, useMemo, useRef } from 'react'
import * as THREE from 'three'

interface NutritionMacro3DProps {
  proteinG: number
  carbsG: number
  fatG: number
}

function MacroRingsMesh({ proteinG, carbsG, fatG }: NutritionMacro3DProps) {
  const groupRef = useRef<THREE.Group>(null)
  const total = Math.max(1, proteinG + carbsG + fatG)
  const pScale = 0.75 + (proteinG / total) * 0.45
  const cScale = 0.75 + (carbsG / total) * 0.45
  const fScale = 0.75 + (fatG / total) * 0.45

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.45
      groupRef.current.rotation.x = Math.sin(Date.now() * 0.0006) * 0.2
    }
  })

  return (
    <group ref={groupRef}>
      {/* Protein Ring (Lime) */}
      <mesh rotation={[Math.PI / 4, 0, 0]} scale={pScale}>
        <torusGeometry args={[1.05, 0.055, 16, 64]} />
        <meshStandardMaterial
          color="#a3e635"
          emissive="#84cc16"
          emissiveIntensity={0.65}
        />
      </mesh>
      {/* Carbs Ring (Cyan) */}
      <mesh rotation={[-Math.PI / 4, Math.PI / 3, 0]} scale={cScale}>
        <torusGeometry args={[0.92, 0.045, 16, 64]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#06b6d4"
          emissiveIntensity={0.5}
        />
      </mesh>
      {/* Fat Ring (Amber) */}
      <mesh rotation={[Math.PI / 2, Math.PI / 6, 0]} scale={fScale}>
        <torusGeometry args={[0.78, 0.04, 16, 64]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={0.45}
        />
      </mesh>
      {/* Center Nucleus */}
      <mesh>
        <icosahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial
          color="#10b981"
          wireframe
          emissive="#34d399"
          emissiveIntensity={0.6}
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

function isWebGLAvailable(): boolean {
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

export function NutritionMacro3D({
  proteinG,
  carbsG,
  fatG,
}: NutritionMacro3DProps) {
  const webglOk = useMemo(() => isWebGLAvailable(), [])

  const fallback = (
    <div className="w-full h-44 rounded-2xl bg-black/35 border border-lime-400/20 flex flex-col items-center justify-center gap-2">
      <div className="w-16 h-16 rounded-full border-2 border-lime-400/70 flex items-center justify-center animate-spin">
        <div className="w-9 h-9 rounded-full border-2 border-cyan-400/70" />
      </div>
      <span className="text-[11px] uppercase tracking-widest text-lime-400">
        3D Macro Core
      </span>
    </div>
  )

  if (!webglOk) return fallback

  return (
    <div className="relative w-full h-44 rounded-2xl overflow-hidden bg-black/35 border border-lime-400/20">
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas camera={{ position: [0, 0, 3.2], fov: 45 }}>
          <ambientLight intensity={0.65} />
          <pointLight position={[3, 3, 3]} intensity={1.5} color="#a3e635" />
          <pointLight position={[-3, -2, 2]} intensity={1} color="#22d3ee" />
          <MacroRingsMesh proteinG={proteinG} carbsG={carbsG} fatG={fatG} />
        </Canvas>
      </WebGLErrorBoundary>
      <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] font-semibold">
        <span className="text-lime-400">Protein {Math.round(proteinG)}g</span>
        <span className="text-cyan-400">Carbs {Math.round(carbsG)}g</span>
        <span className="text-amber-300">Fat {Math.round(fatG)}g</span>
      </div>
    </div>
  )
}
