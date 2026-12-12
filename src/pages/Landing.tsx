import { Hero } from '../components/landing/Hero'
import { HowItWorks } from '../components/landing/HowItWorks'
import { LoopJourney } from '../components/landing/LoopJourney'
import { Vision2053 } from '../components/landing/Vision2053'

/** Ana sayfa — dört bölüm: açılış, üç adım, etkileşimli döngü, 2053. */
export default function Landing() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <LoopJourney />
      <Vision2053 />
    </>
  )
}
