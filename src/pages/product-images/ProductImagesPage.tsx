// src/pages/product-images/ProductImagesPage.tsx
import { useMemo, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useProductImages, useSetProductImage } from '@/hooks/useProductImages'
import { ImageField } from '@/components/shared/ImageField'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export function ProductImagesPage() {
  const { data = [], isLoading, isError, refetch } = useProductImages()
  const setImage = useSetProductImage()
  const [onlyMissing, setOnlyMissing] = useState(true)

  const withImage = data.filter(p => p.imageUrl).length
  const visible   = useMemo(
    () => (onlyMissing ? data.filter(p => !p.imageUrl) : data),
    [data, onlyMissing],
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-fg">صور المنتجات</h1>
          <p className="text-sm text-muted mt-0.5">
            الصورة بتظهر في الكتالوج — {withImage} من {data.length} منتج ليه صورة
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={onlyMissing ? 'primary' : 'secondary'} onClick={() => setOnlyMissing(true)}>
            ناقص صور
          </Button>
          <Button size="sm" variant={!onlyMissing ? 'primary' : 'secondary'} onClick={() => setOnlyMissing(false)}>
            الكل
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
            <div key={i} className="h-32 rounded-xl bg-surface-2 animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <Card>
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <AlertCircle size={28} className="text-danger" />
            <p className="text-sm text-muted">تعذّر تحميل المنتجات</p>
            <Button size="sm" variant="secondary" onClick={() => void refetch()}>إعادة المحاولة</Button>
          </div>
        </Card>
      )}

      {!isLoading && !isError && visible.length === 0 && (
        <Card>
          <p className="text-sm text-center text-muted py-6">
            {data.length === 0 ? 'مفيش منتجات' : 'كل المنتجات ليها صور'}
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {visible.map(p => (
          <Card key={p.id} className="flex flex-col gap-3">
            <div className="min-w-0">
              <p className="text-xs text-muted">{p.category}</p>
              <p className="text-base font-bold text-fg truncate" dir="auto">{p.name}</p>
              <p className="text-xs text-success mt-0.5">{p.stockQty} {p.unit} في المخزون</p>
            </div>
            <ImageField
              value={p.imageUrl}
              folder="products"
              label="صورة المنتج"
              onChange={url => setImage.mutate({ productId: p.id, imageUrl: url })}
            />
          </Card>
        ))}
      </div>
    </div>
  )
}
