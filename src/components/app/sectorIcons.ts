import { BedDouble, Coffee, Factory, FlaskConical, GraduationCap, Landmark, Recycle, Rocket, Sprout, Tractor, Users, type LucideIcon } from 'lucide-react'
import type { Sector } from '../../domain/types'

export const SECTOR_ICON: Record<Sector, LucideIcon> = {
  citizen: Users,
  cafe: Coffee,
  hotel: BedDouble,
  factory: Factory,
  school: GraduationCap,
  farm: Tractor,
  recycling: Recycle,
  entrepreneur: Rocket,
  municipality: Landmark,
  university: FlaskConical,
  producer: Sprout,
}
