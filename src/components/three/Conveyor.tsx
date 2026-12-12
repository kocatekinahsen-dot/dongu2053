import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Html, RoundedBox } from '@react-three/drei'
import { useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { CHAINS, FORM_LABEL, type FormKind, type TransformEvent } from './conveyorStory'

/* ------------------------------------------------------------------ */
/*  Hat geometrisi: kapalı, hafif dalgalı bir askılı konveyör           */
/* ------------------------------------------------------------------ */
const RAIL_Y = 2.35
const CTRL: [number, number, number][] = [
  [-6.2, 0.1, -0.6], [-4.6, 0.25, -2.1], [-1.6, 0.0, -2.5], [1.8, 0.3, -2.0], [4.8, 0.05, -2.3],
  [6.6, 0.2, -0.7], [6.0, 0.0, 1.3], [3.4, 0.25, 2.3], [0.2, 0.05, 1.7], [-2.8, 0.3, 2.4], [-5.5, 0.1, 1.6],
]
const curve = new THREE.CatmullRomCurve3(CTRL.map(([x, y, z]) => new THREE.Vector3(x, RAIL_Y + y, z)), true, 'centripetal', 0.5)
curve.arcLengthDivisions = 600
const GATES = [0.04, 0.37, 0.69]
const SPEED = 0.017

const clay = (color: string, rough = 0.85) => ({ color, roughness: rough, metalness: 0 })
const steel = (color: string) => ({ color, roughness: 0.38, metalness: 0.65 })

/* ------------------------------------------------------------------ */
/*  Malzeme biçimleri — kil kıvamında, prosedürel                        */
/* ------------------------------------------------------------------ */
const cupProfile = [
  [0.0, 0], [0.16, 0], [0.18, 0.02], [0.2, 0.3], [0.21, 0.32], [0.19, 0.32], [0.18, 0.05], [0.0, 0.05],
].map(([x, y]) => new THREE.Vector2(x, y))

const beamShape = (() => {
  const s = new THREE.Shape()
  const w = 0.22, h = 0.26, t = 0.045, web = 0.04
  s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, -h + t); s.lineTo(web, -h + t); s.lineTo(web, h - t); s.lineTo(w, h - t)
  s.lineTo(w, h); s.lineTo(-w, h); s.lineTo(-w, h - t); s.lineTo(-web, h - t); s.lineTo(-web, -h + t); s.lineTo(-w, -h + t); s.closePath()
  return s
})()

function Form({ kind }: { kind: FormKind }) {
  switch (kind) {
    case 'telve':
      return (
        <group position={[0, -0.12, 0]}>
          <mesh scale={[1, 0.55, 1]}><sphereGeometry args={[0.28, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial {...clay('#5A3923')} /></mesh>
          {Array.from({ length: 16 }, (_, i) => {
            const a = i * 2.4
            const r = 0.06 + (i % 5) * 0.045
            return <mesh key={i} position={[Math.cos(a) * r, 0.1 + 0.05 * Math.sin(i), Math.sin(a) * r]}><sphereGeometry args={[0.035 + (i % 3) * 0.012, 8, 8]} /><meshStandardMaterial {...clay(i % 2 ? '#6E4A2E' : '#3F2717')} /></mesh>
          })}
        </group>
      )
    case 'mantar':
      return (
        <group position={[0, -0.2, 0]}>
          {[[0, 0, 0, 1], [0.17, 0, 0.06, 0.72], [-0.15, 0, -0.05, 0.6]].map(([x, y, z, s], i) => (
            <group key={i} position={[x, y, z]} scale={s}>
              <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[0.05, 0.065, 0.28, 12]} /><meshStandardMaterial {...clay('#E8DCC4')} /></mesh>
              <mesh position={[0, 0.27, 0]}><sphereGeometry args={[0.17, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial {...clay('#C7AB84')} /></mesh>
            </group>
          ))}
        </group>
      )
    case 'toprak':
      return (
        <group position={[0, -0.05, 0]}>
          <RoundedBox args={[0.5, 0.26, 0.38]} radius={0.06} smoothness={3}><meshStandardMaterial {...clay('#3B2A1F', 0.95)} /></RoundedBox>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[-0.18 + i * 0.06, 0.15, ((i * 37) % 10) / 40 - 0.12]}><sphereGeometry args={[0.03, 6, 6]} /><meshStandardMaterial {...clay('#4E3A2B', 0.95)} /></mesh>
          ))}
        </group>
      )
    case 'filiz':
      return (
        <group position={[0, -0.2, 0]}>
          <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.17, 0.12, 0.22, 20]} /><meshStandardMaterial {...clay('#B5532C')} /></mesh>
          <mesh position={[0, 0.215, 0]}><cylinderGeometry args={[0.155, 0.155, 0.02, 20]} /><meshStandardMaterial {...clay('#3B2A1F', 0.95)} /></mesh>
          <mesh position={[0, 0.33, 0]}><cylinderGeometry args={[0.01, 0.012, 0.24, 6]} /><meshStandardMaterial {...clay('#5E6B32')} /></mesh>
          <mesh position={[-0.08, 0.42, 0]} rotation={[0, 0, 0.7]} scale={[1, 0.35, 0.6]}><sphereGeometry args={[0.1, 14, 10]} /><meshStandardMaterial {...clay('#7A8A3C')} /></mesh>
          <mesh position={[0.08, 0.46, 0]} rotation={[0, 0, -0.6]} scale={[1, 0.35, 0.6]}><sphereGeometry args={[0.11, 14, 10]} /><meshStandardMaterial {...clay('#6C7C35')} /></mesh>
        </group>
      )
    case 'fincan':
      return (
        <group position={[0, -0.22, 0]}>
          <mesh><latheGeometry args={[cupProfile, 28]} /><meshStandardMaterial {...clay('#F2EDE4', 0.6)} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0.22, 0.17, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.07, 0.018, 8, 20, Math.PI]} /><meshStandardMaterial {...clay('#F2EDE4', 0.6)} /></mesh>
          <mesh position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.18, 24]} /><meshStandardMaterial {...clay('#4A2C18', 0.4)} /></mesh>
          <mesh position={[0, -0.005, 0]}><cylinderGeometry args={[0.3, 0.3, 0.02, 32]} /><meshStandardMaterial {...clay('#E6DFD3', 0.6)} /></mesh>
        </group>
      )
    case 'hurda':
      return (
        <group position={[0, -0.05, 0]} rotation={[0.4, 0.3, 0.2]}>
          <mesh><torusKnotGeometry args={[0.16, 0.035, 64, 8, 2, 5]} /><meshStandardMaterial {...steel('#7E8187')} /></mesh>
          <mesh position={[0.1, -0.08, 0.05]} rotation={[0.5, 0, 1]}><boxGeometry args={[0.32, 0.03, 0.08]} /><meshStandardMaterial {...steel('#6C6A66')} /></mesh>
        </group>
      )
    case 'kutuk':
      return (
        <RoundedBox args={[0.56, 0.2, 0.2]} radius={0.03} smoothness={3} position={[0, -0.05, 0]}>
          <meshStandardMaterial {...steel('#8C8F94')} />
        </RoundedBox>
      )
    case 'profil':
      return (
        <mesh position={[-0.3, -0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
          <extrudeGeometry args={[beamShape, { depth: 0.6, bevelEnabled: false }]} />
          <meshStandardMaterial {...steel('#5D6168')} />
        </mesh>
      )
    case 'kumas':
      return (
        <group position={[0, -0.1, 0]}>
          {['#2F3E6B', '#C9BFAE', '#4B3F69'].map((c, i) => (
            <RoundedBox key={i} args={[0.46, 0.07, 0.32]} radius={0.03} smoothness={3} position={[0, i * 0.075, 0]} rotation={[0, i * 0.12, 0]}>
              <meshStandardMaterial {...clay(c)} />
            </RoundedBox>
          ))}
        </group>
      )
    case 'iplik':
      return (
        <group position={[0, -0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh><cylinderGeometry args={[0.07, 0.07, 0.46, 16]} /><meshStandardMaterial {...clay('#CDBFA6')} /></mesh>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[0, -0.15 + i * 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.12, 0.035, 8, 24]} /><meshStandardMaterial {...clay(i % 2 ? '#2F3E6B' : '#3A4C80')} /></mesh>
          ))}
        </group>
      )
  }
}

/* ------------------------------------------------------------------ */
/*  Askı + malzeme: hat boyunca ilerler, kapılarda dönüşür               */
/* ------------------------------------------------------------------ */
const _p = new THREE.Vector3()
const _t = new THREE.Vector3()

function Carrier({ index, total, chain, start, onTransform, hovered, setHovered, gatePulse }: {
  index: number
  total: number
  chain: FormKind[]
  start: number
  onTransform: (from: FormKind, to: FormKind, gate: number) => void
  hovered: number | null
  setHovered: (i: number | null) => void
  gatePulse: MutableRefObject<number[]>
}) {
  const g = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const [step, setStep] = useState(start)
  const u = useRef(index / total)
  const morph = useRef(1)
  const kind = chain[step % chain.length]

  useFrame((st, dt) => {
    if (!g.current || !body.current) return
    const prev = u.current
    u.current = (u.current + dt * SPEED) % 1
    curve.getPointAt(u.current, _p)
    curve.getTangentAt(u.current, _t)
    g.current.position.copy(_p)
    g.current.rotation.y = Math.atan2(_t.x, _t.z)
    // Kapıdan geçiş: dönüşüm
    GATES.forEach((gu, gi) => {
      const now = u.current
      const wrapped = now < prev
      const crossed = wrapped ? gu > prev || gu <= now : prev < gu && now >= gu
      if (crossed) {
        const from = chain[step % chain.length]
        const to = chain[(step + 1) % chain.length]
        setStep((s) => s + 1)
        morph.current = 0
        gatePulse.current[gi] = 1
        onTransform(from, to, gi)
      }
    })
    morph.current = Math.min(1, morph.current + dt * 2.2)
    const m = morph.current
    // Kısa bir "sıkışma" ve aşırı salınımla yeni biçime geçiş
    const s = m < 0.5 ? 1 - m * 1.6 : 0.2 + (1 - Math.pow(1 - (m - 0.5) * 2, 3)) * 0.8 + Math.sin((m - 0.5) * Math.PI * 2) * 0.12 * (1 - m)
    body.current.scale.setScalar(Math.max(0.05, s) * (hovered === index ? 1.15 : 1))
    body.current.rotation.z = Math.sin(st.clock.elapsedTime * 1.3 + index) * 0.05
    body.current.rotation.y += dt * 0.25
  })

  return (
    <group ref={g}>
      {/* araba */}
      <mesh position={[0, 0.06, 0]}><boxGeometry args={[0.16, 0.1, 0.26]} /><meshStandardMaterial {...steel('#2A2622')} /></mesh>
      {/* askı çubuğu */}
      <mesh position={[0, -0.42, 0]}><cylinderGeometry args={[0.008, 0.008, 0.86, 5]} /><meshStandardMaterial {...steel('#3A352F')} /></mesh>
      <group position={[0, -0.95, 0]}>
        <group
          ref={body}
          onPointerOver={(e) => { e.stopPropagation(); setHovered(index); document.body.style.cursor = 'pointer' }}
          onPointerOut={() => { setHovered(null); document.body.style.cursor = '' }}
        >
          <mesh visible={false}><sphereGeometry args={[0.4, 8, 8]} /></mesh>
          <Form kind={kind} />
        </group>
        {hovered === index && (
          <Html position={[0, 0.55, 0]} center style={{ pointerEvents: 'none' }} zIndexRange={[20, 0]}>
            <div className="whitespace-nowrap bg-ink text-paper px-2.5 py-1.5 font-mono text-[11px] tracking-wide">
              {FORM_LABEL[kind]} <span className="text-[#FF8A5C]">→ {FORM_LABEL[chain[(step + 1) % chain.length]]}</span>
            </div>
          </Html>
        )}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Statik altyapı: ray, direkler, kapılar                               */
/* ------------------------------------------------------------------ */
function Rail() {
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 500, 0.045, 8, true), [])
  const posts = useMemo(() => Array.from({ length: 14 }, (_, i) => curve.getPointAt(i / 14 + 0.02)), [])
  return (
    <group>
      <mesh geometry={tube}><meshStandardMaterial {...steel('#2A2622')} /></mesh>
      {posts.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.y / 2 + 0.06, 0]}><cylinderGeometry args={[0.022, 0.03, p.y + 0.12, 6]} /><meshStandardMaterial {...steel('#3A352F')} /></mesh>
          <mesh position={[0, 0.01, 0]}><cylinderGeometry args={[0.12, 0.12, 0.02, 12]} /><meshStandardMaterial {...steel('#3A352F')} /></mesh>
        </group>
      ))}
    </group>
  )
}

function Gate({ u, i, pulse }: { u: number; i: number; pulse: MutableRefObject<number[]> }) {
  const g = useRef<THREE.Group>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const { pos, rot } = useMemo(() => {
    const p = curve.getPointAt(u)
    const t = curve.getTangentAt(u)
    return { pos: p, rot: Math.atan2(t.x, t.z) }
  }, [u])
  useFrame((_, dt) => {
    pulse.current[i] = Math.max(0, pulse.current[i] - dt * 1.6)
    const k = pulse.current[i]
    if (g.current) g.current.scale.setScalar(1 + k * 0.06)
    if (mat.current) mat.current.emissiveIntensity = k * 0.9
  })
  const W = 1.25
  const H = 1.55
  const T = 0.07
  return (
    <group position={[pos.x, pos.y - 0.95, pos.z]} rotation={[0, rot, 0]}>
      <group ref={g}>
        {[
          [0, H / 2, W, T], [0, -H / 2, W, T], [-W / 2, 0, T, H + T], [W / 2, 0, T, H + T],
        ].map(([x, y, w, h], k) => (
          <mesh key={k} position={[x, y, 0]}>
            <boxGeometry args={[w, h, 0.09]} />
            <meshStandardMaterial ref={k === 0 ? mat : undefined} color="#D63B16" emissive="#FF5A2A" emissiveIntensity={0} roughness={0.7} />
          </mesh>
        ))}
      </group>
      {/* kapı ayağı */}
      <mesh position={[W / 2, -(pos.y - 0.95) / 2 - H / 4, 0]}><boxGeometry args={[0.05, pos.y - 0.95 - H / 2 + 0.02, 0.05]} /><meshStandardMaterial color="#D63B16" roughness={0.7} /></mesh>
      <mesh position={[-W / 2, -(pos.y - 0.95) / 2 - H / 4, 0]}><boxGeometry args={[0.05, pos.y - 0.95 - H / 2 + 0.02, 0.05]} /><meshStandardMaterial color="#D63B16" roughness={0.7} /></mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Kamera koreografisi: yakın plandan şehrin bütün hattına              */
/* ------------------------------------------------------------------ */
function CameraRig({ progress }: { progress: MutableRefObject<number> }) {
  const look = useRef(new THREE.Vector3(3.2, 1.7, 0.4))
  const { near, far } = useMemo(() => ({
    // Açılış: hattın sağ yarısına üçte-dört bakış — sol sütun başlığa kalır
    near: { pos: new THREE.Vector3(6.4, 6.2, 13.5), at: new THREE.Vector3(1.6, 1.2, 0) },
    // Kaydırınca: tüm hattı kuşbakışı gösteren uzak plan
    far: { pos: new THREE.Vector3(0.8, 12.6, 14), at: new THREE.Vector3(0.4, 0.4, 0) },
  }), [])
  useFrame((st) => {
    const k = THREE.MathUtils.smoothstep(progress.current, 0, 1)
    const target = near.pos.clone().lerp(far.pos, k)
    target.x += st.pointer.x * 0.35 * (1 - k * 0.5)
    target.y += st.pointer.y * 0.2
    st.camera.position.lerp(target, 0.06)
    const at = near.at.clone().lerp(far.at, k)
    look.current.lerp(at, 0.08)
    st.camera.lookAt(look.current)
    // Geniş ekranda görüntüyü sağa kaydır (başlık solda okunur kalsın)
    const cam = st.camera as THREE.PerspectiveCamera
    const { width: w, height: h } = st.size
    const off = w > 1000 ? 0.27 * (1 - k) : 0
    cam.setViewOffset(w, h, -w * off, 0, w, h)
  })
  return null
}

const ASSIGN: (keyof typeof CHAINS)[] = ['organik', 'metal', 'organik', 'tekstil', 'organik', 'metal', 'organik', 'tekstil', 'metal', 'organik', 'tekstil', 'organik']

export default function Conveyor({ progress, active, onTransform }: {
  progress: MutableRefObject<number>
  active: boolean
  onTransform?: (e: TransformEvent) => void
}) {
  const [hovered, setHovered] = useState<number | null>(null)
  const serial = useRef(140)
  const gatePulse = useRef([0, 0, 0])
  const carriers = useMemo(() => ASSIGN.map((c, i) => ({ chain: CHAINS[c], start: (i * 3) % CHAINS[c].length })), [])
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ position: [3, 2, 6], fov: 34, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-label="Karabük Konveyörü: şehrin kaynaklarının dolaştığı ve AI kapılarında dönüştüğü üç boyutlu hat"
    >
      <fog attach="fog" args={['#ECE7DE', 14, 34]} />
      <hemisphereLight args={['#FFF8EC', '#B7AC99', 1.25]} />
      <directionalLight position={[-5, 9, 6]} intensity={1.9} color="#FFF3E2" />
      <directionalLight position={[6, 4, -5]} intensity={0.45} color="#C9D6E2" />
      <CameraRig progress={progress} />
      <Rail />
      {GATES.map((u, i) => <Gate key={i} u={u} i={i} pulse={gatePulse} />)}
      {carriers.map((c, i) => (
        <Carrier
          key={i}
          index={i}
          total={carriers.length}
          chain={c.chain}
          start={c.start}
          hovered={hovered}
          setHovered={setHovered}
          gatePulse={gatePulse}
          onTransform={(from, to, gate) => {
            if (gate === 0) onTransform?.({ serial: ++serial.current, from, to })
          }}
        />
      ))}
      <ContactShadows position={[0, 0.001, 0]} opacity={0.42} scale={22} blur={2.4} far={3.2} resolution={512} color="#3B3226" />
    </Canvas>
  )
}
