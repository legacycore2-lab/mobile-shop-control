// src/pages/stock-count/constants.ts
import type { StockCountItemType } from '@/types/stockCount'

export const ITEM_TYPE_LABEL: Record<StockCountItemType, string> = {
  product: 'منتج',
  model:   'موبايل',
}

export const ITEM_UNIT: Record<StockCountItemType, string> = {
  product: 'قطعة',
  model:   'جهاز',
}

export const FIELD_CLASS =
  'h-9 w-full px-3 text-sm rounded-lg border border-line bg-surface text-fg focus:outline-none focus:ring-2 focus:ring-accent'
