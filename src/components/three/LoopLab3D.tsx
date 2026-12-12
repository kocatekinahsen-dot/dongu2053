import { Canvas, useFrame } from '@react-three/fiber'
import { Html, Line, OrbitControls } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Organization, ResourceFlow } from '../../domain/types'
import { CATEGORY_META } from '../../domain/categories'
import { materialById } from '../../data/cityGraph'

/**
 * 3D döngü görünümü: şehir bir "zemin" üzerinde durur; seçilen döngünün
 * düğümleri zeminden yükselerek havada parlayan bir halka oluşturur.
 */
interface Props {
  orgs: Organization[]
  flows: ResourceFlow[]
  loopNodes: string[] | null
  loopFlows: string[] | null
  revealStep: number
  completed: boolean
  onSelect?: (id: string) => void
}

const SCALE = 12

function basePos(o: Organization) {
  return new THREE.Vector3((o.layout.x - 0.5) * SCALE, 0, (o.layout.y - 0.5) * SCALE * 0.75)
}

function Node({ o, target, lifted, onSelect }: { o: Organization; target: THREE.Vector3; lifted: boolean; onSelect?: (id: string) => void }) {
  const ref = useRef<THREE.Group>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  useFrame((_, dt) => {
    if (!ref.current) return
    ref.current.position.lerp(target, 1 - Math.pow(0.02, dt))
    if (mat.current) mat.current.emissiveIntensity += ((lifted ? 2.2 : 0.15) - mat.current.emissiveIntensity) * 0.08
  })
  return (
    <group ref={ref} position={basePos(o)} onClick={(e) => { e.stopPropagation(); onSelect?.(o.id) }}>
      <mesh>
        <icosahedronGeometry args={[lifted ? 0.32 : 0.22, 1]} />
        <meshStandardMaterial ref={mat} color={lifted ? '#FF5A2A' : '#1d3a31'} emissive="#FF5A2A" emissiveIntensity={0.15} metalness={0.4} roughness={0.3} flatShading />
      </mesh>
      {/* zemine iz düşen ışık sütunu */}
      {lifted && (
        <mesh position={[0, -target.y / 2, 0]}>
          <cylinderGeometry args={[0.01, 0.01, target.y, 6]} />
          <meshBasicMaterial color="#FF5A2A" transparent opacity={0.35} toneMapped={false} />
        </mesh>
      )}
      <Html center position={[0, 0.6, 0]} distanceFactor={12} style={{ pointerEvents: 'none' }}>
        <div className={`whitespace-nowrap font-display text-[12px] px-2 py-0.5 rounded-full ${lifted ? 'bg-lime text-obsidian' : 'text-muted bg-obsidian/60'}`}>{o.shortName}</div>
      </Html>
    </group>
  )
}

function Packet({ points, color }: { points: THREE.Vector3[]; color: string }) {
  const ref = useRef<THREE.Mesh>(null)
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, true, 'centripetal'), [points])
  useFrame((st) => {
    if (!ref.current) return
    const t = (st.clock.elapsedTime * 0.12) % 1
    ref.current.position.copy(curve.getPointAt(t))
  })
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.12, 16, 16]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  )
}

function Scene({ orgs, flows, loopNodes, loopFlows, revealStep, completed, onSelect }: Props) {
  const lifted = new Set(loopNodes ?? [])
  // Döngü düğümlerinin havadaki halka konumu
  const targets = useMemo(() => {
    const m = new Map<string, THREE.Vector3>()
    const ln = loopNodes ?? []
    const center = new THREE.Vector3()
    ln.forEach((id) => center.add(basePos(orgs.find((o) => o.id === id)!)))
    if (ln.length) center.divideScalar(ln.length)
    for (const o of orgs) {
      const i = ln.indexOf(o.id)
      if (i >= 0) {
        const a = (i / ln.length) * Math.PI * 2
        const ring = new THREE.Vector3(center.x + Math.cos(a) * 3.2, 2.2, center.z + Math.sin(a) * 3.2)
        m.set(o.id, basePos(o).lerp(ring, 0.65).setY(2.2))
      } else m.set(o.id, basePos(o))
    }
    return m
  }, [orgs, loopNodes])

  const revealed = new Set((loopFlows ?? []).slice(0, revealStep))
  const ringPts = (loopNodes ?? []).map((id) => targets.get(id)!)

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 4]} intensity={1.4} />
      <gridHelper args={[16, 32, '#16302A', '#0d1f19']} position={[0, -0.25, 0]} />
      {flows.map((f) => {
        const a = targets.get(f.from)!
        const b = targets.get(f.to)!
        const inLoop = loopFlows?.includes(f.id)
        if (inLoop && !revealed.has(f.id)) return null
        const cat = materialById(f.materialId).category
        const mid = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, inLoop ? 0.6 : 0.4, 0))
        return (
          <Line
            key={f.id}
            points={[a, mid, b]}
            color={inLoop ? CATEGORY_META[cat].glow : CATEGORY_META[cat].color}
            lineWidth={inLoop ? 3 : 1}
            transparent
            opacity={loopNodes ? (inLoop ? 1 : 0.12) : 0.55}
            dashed={!!CATEGORY_META[cat].dash && !inLoop}
            dashSize={0.2}
            gapSize={0.12}
          />
        )
      })}
      {orgs.map((o) => <Node key={o.id} o={o} target={targets.get(o.id)!} lifted={lifted.has(o.id)} onSelect={onSelect} />)}
      {completed && ringPts.length > 1 && (
        <>
          <Packet points={ringPts} color="#FF5A2A" />
          <Packet points={[...ringPts.slice(Math.floor(ringPts.length / 2)), ...ringPts.slice(0, Math.floor(ringPts.length / 2))]} color="#E9A92E" />
        </>
      )}
      <OrbitControls enablePan={false} minDistance={7} maxDistance={22} maxPolarAngle={Math.PI / 2.1} autoRotate={!loopNodes} autoRotateSpeed={0.4} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.25} />
      </EffectComposer>
    </>
  )
}

export default function LoopLab3D(props: Props) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 10, 13.5], fov: 42 }} gl={{ antialias: true, alpha: true }}>
      <fog attach="fog" args={['#14120F', 14, 30]} />
      <Scene {...props} />
    </Canvas>
  )
}
