// src/constants/debtRoles.ts
// مين يشوف "ليا و عليا" — نفس الأدوار في سياسات قاعدة البيانات ودالة voice-debts
import type { UserRole } from '@/types/database'

export const canUseDebts = (role: UserRole | undefined): boolean =>
  role === 'owner' || role === 'manager'
