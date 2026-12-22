// src/components/notifications/notificationMeta.ts
import { AlertCircle, ClipboardList, TrendingDown, XCircle } from 'lucide-react'
import type { ElementType } from 'react'
import type { NotificationKind } from '@/types/notifications'

export const NOTIFICATION_META: Record<NotificationKind, {
  icon:    ElementType
  tile:    string
  chip:    string
}> = {
  order_new: {
    icon: ClipboardList,
    tile: 'bg-accent/15 text-accent',
    chip: 'bg-accent/10 text-accent',
  },
  order_cancelled: {
    icon: XCircle,
    tile: 'bg-surface-2 text-muted',
    chip: 'bg-surface-2 text-muted',
  },
  stock_out: {
    icon: AlertCircle,
    tile: 'bg-danger/15 text-danger',
    chip: 'bg-danger/10 text-danger',
  },
  stock_low: {
    icon: TrendingDown,
    tile: 'bg-accent-2/15 text-accent-2-ink',
    chip: 'bg-accent-2/10 text-accent-2-ink',
  },
}
