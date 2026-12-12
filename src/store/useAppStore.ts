import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ResourceCategory, UserRole } from '../domain/types'
import { CATEGORY_ORDER } from '../domain/categories'

export type MotionPref = 'auto' | 'full' | 'lite'

interface AppState {
  role: UserRole | null
  setRole: (r: UserRole) => void
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  motion: MotionPref
  setMotion: (m: MotionPref) => void
  /** Kontrol merkezi filtreleri */
  activeCategories: ResourceCategory[]
  toggleCategory: (c: ResourceCategory) => void
  resetCategories: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      role: null,
      setRole: (role) => set({ role }),
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      motion: 'auto',
      setMotion: (motion) => set({ motion }),
      activeCategories: [...CATEGORY_ORDER],
      toggleCategory: (c) =>
        set((s) => ({
          activeCategories: s.activeCategories.includes(c) ? s.activeCategories.filter((x) => x !== c) : [...s.activeCategories, c],
        })),
      resetCategories: () => set({ activeCategories: [...CATEGORY_ORDER] }),
    }),
    { name: 'dongu2053', partialize: (s) => ({ role: s.role, sidebarCollapsed: s.sidebarCollapsed, motion: s.motion }) },
  ),
)
