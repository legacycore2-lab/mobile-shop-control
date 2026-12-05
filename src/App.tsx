// src/App.tsx
import { createWedgeReader } from '@/components/shared/BarcodeScanner'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, useCallback, lazy, Suspense } from 'react'
import { startRealtime, stopRealtime } from '@/lib/realtime'
import { AuthProvider, useAuth } from '@/lib/auth'
import { ThemeProvider } from '@/lib/theme'
import { AppShell } from '@/components/layout/AppShell'
import { usePermissions } from '@/hooks/usePermissions'
import { canUseDebts } from '@/constants/debtRoles'
import type { Resource } from '@/lib/permissions'
import { ShieldOff } from 'lucide-react'

// ── Lazy-loaded pages — each page gets its own chunk ─────────────────────────
const LoginPage          = lazy(() => import('@/pages/auth/LoginPage').then(m => ({ default: m.LoginPage })))
const DashboardPage      = lazy(() => import('@/pages/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })))
const QuickScanModal     = lazy(() => import('@/pages/dashboard/QuickScanModal').then(m => ({ default: m.QuickScanModal })))
const DevicesPage        = lazy(() => import('@/pages/devices/DevicesPage').then(m => ({ default: m.DevicesPage })))
const PosPage            = lazy(() => import('@/pages/pos/PosPage').then(m => ({ default: m.PosPage })))
const PurchasesPage      = lazy(() => import('@/pages/purchases/PurchasesPage').then(m => ({ default: m.PurchasesPage })))
const SuppliersPage      = lazy(() => import('@/pages/suppliers/SuppliersPage').then(m => ({ default: m.SuppliersPage })))
const CustomersPage      = lazy(() => import('@/pages/customers/CustomersPage').then(m => ({ default: m.CustomersPage })))
const ProductsPage       = lazy(() => import('@/pages/products/ProductsPage').then(m => ({ default: m.ProductsPage })))
const ReportsPage        = lazy(() => import('@/pages/reports/ReportsPage').then(m => ({ default: m.ReportsPage })))
const DailyClosePage     = lazy(() => import('@/pages/daily-close/DailyClosePage').then(m => ({ default: m.DailyClosePage })))
const ProductImagesPage  = lazy(() => import('@/pages/product-images/ProductImagesPage').then(m => ({ default: m.ProductImagesPage })))
const ModelImagesPage    = lazy(() => import('@/pages/model-images/ModelImagesPage').then(m => ({ default: m.ModelImagesPage })))
const SettingsPage       = lazy(() => import('@/pages/settings/SettingsPage').then(m => ({ default: m.SettingsPage })))
const AuditLogsPage      = lazy(() => import('@/pages/audit/AuditLogsPage').then(m => ({ default: m.AuditLogsPage })))
const LedgerPage         = lazy(() => import('@/pages/payments/LedgerPage').then(m => ({ default: m.LedgerPage })))
const PartyStatementPage = lazy(() => import('@/pages/payments/PartyStatementPage').then(m => ({ default: m.PartyStatementPage })))
const DebtsPage          = lazy(() => import('@/pages/debts/DebtsPage').then(m => ({ default: m.DebtsPage })))
const DebtStatementPage  = lazy(() => import('@/pages/debts/DebtStatementPage').then(m => ({ default: m.DebtStatementPage })))
const ImportPage         = lazy(() => import('@/pages/import/ImportPage').then(m => ({ default: m.ImportPage })))
const ExpensesPage       = lazy(() => import('@/pages/expenses/ExpensesPage').then(m => ({ default: m.ExpensesPage })))
const AttendancePage     = lazy(() => import('@/pages/attendance/AttendancePage').then(m => ({ default: m.AttendancePage })))
const OrdersPage         = lazy(() => import('@/pages/orders/OrdersPage').then(m => ({ default: m.OrdersPage })))
const CatalogPage        = lazy(() => import('@/pages/catalog/CatalogPage').then(m => ({ default: m.CatalogPage })))
const PermissionsPage    = lazy(() => import('@/pages/permissions/PermissionsPage').then(m => ({ default: m.PermissionsPage })))
const StockCountPage      = lazy(() => import('@/pages/stock-count/StockCountPage').then(m => ({ default: m.StockCountPage })))
const DeviceSignPage      = lazy(() => import('@/pages/device-sign/DeviceSignPage').then(m => ({ default: m.DeviceSignPage })))
const StockReconcilePage  = lazy(() => import('@/pages/stock-reconcile/StockReconcilePage').then(m => ({ default: m.StockReconcilePage })))
const PublicStockCountPage = lazy(() => import('@/pages/stock-count/PublicStockCountPage').then(m => ({ default: m.PublicStockCountPage })))

import { ScanFlashCard } from '@/components/shared/ScanFlashCard'
import { AppErrorBoundary, PageErrorBoundary } from '@/components/shared/ErrorBoundary'

const qc = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
})

// ── Suspense fallback مشترك ───────────────────────────────────────────────────
const PageLoader = (
  <div className="flex items-center justify-center h-64">
    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
  </div>
)

// ── Realtime ──────────────────────────────────────────────────────────────────
function RealtimeStarter() {
  const qc = useQueryClient()
  useEffect(() => {
    startRealtime(qc)
    return () => stopRealtime()
  }, [qc])
  return null
}

// ── Global USB Scanner — يشتغل في كل الصفحات دايماً ─────────────────────────
function GlobalUsbScanner({ onScan }: { onScan: (code: string) => void }) {
  useEffect(() => {
    const reader = createWedgeReader(onScan, 8)
    window.addEventListener('keydown', reader.onKey)
    return () => {
      window.removeEventListener('keydown', reader.onKey)
      reader.dispose()
    }
  }, [onScan])

  return null
}

// ── Permission-aware Route Guard ──────────────────────────────────────────────
function ProtectedRoute({
  resource,
  children,
}: {
  resource: Resource
  children: React.ReactNode
}) {
  const perm = usePermissions()

  if (!perm.isReady) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!perm.canView(resource)) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3 text-gray-400 dark:text-gray-600">
      <ShieldOff size={40} className="opacity-40" />
      <p className="text-sm font-semibold">ليس لديك صلاحية الوصول لهذه الصفحة</p>
    </div>
  )

  return <>{children}</>
}

// ── Debts Route Guard (owner + manager) ────────────────────────────────────────────────────
function DebtsRoute({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth()
  return canUseDebts(profile?.role) ? <>{children}</> : <Navigate to="/" replace />
}

// ── Guard ─────────────────────────────────────────────────────────────────────
function Guard() {
  const { session, profile, loading } = useAuth()
  const [scanModal, setScanModal] = useState(false)
  const [scanCode,  setScanCode]  = useState('')

  const handleGlobalScan = useCallback((code: string) => {
    setScanCode(code)
    setScanModal(true)
  }, [])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!session && !profile) return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <LoginPage />
    </Suspense>
  )

  return (
    <AppErrorBoundary>
      <>
        <RealtimeStarter />
        {!scanModal && <GlobalUsbScanner onScan={handleGlobalScan} />}

        <Suspense fallback={PageLoader}>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/"            element={<PageErrorBoundary><ProtectedRoute resource="dashboard"><DashboardPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/devices"     element={<PageErrorBoundary><ProtectedRoute resource="devices"><DevicesPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/pos"         element={<PageErrorBoundary><ProtectedRoute resource="pos"><PosPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/purchases"   element={<PageErrorBoundary><ProtectedRoute resource="purchases"><PurchasesPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/suppliers"   element={<PageErrorBoundary><ProtectedRoute resource="suppliers"><SuppliersPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/customers"   element={<PageErrorBoundary><ProtectedRoute resource="customers"><CustomersPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/products"    element={<PageErrorBoundary><ProtectedRoute resource="products"><ProductsPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/reports"     element={<PageErrorBoundary><ProtectedRoute resource="reports"><ReportsPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/daily-close" element={<PageErrorBoundary><ProtectedRoute resource="reports"><DailyClosePage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/product-images" element={<PageErrorBoundary><ProtectedRoute resource="products"><ProductImagesPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/model-images" element={<PageErrorBoundary><ProtectedRoute resource="devices"><ModelImagesPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/audit"       element={<PageErrorBoundary><ProtectedRoute resource="audit"><AuditLogsPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/ledger"      element={<PageErrorBoundary><ProtectedRoute resource="ledger"><LedgerPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/ledger/:type/:id" element={<PageErrorBoundary><ProtectedRoute resource="ledger"><PartyStatementPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/debts"       element={<PageErrorBoundary><DebtsRoute><DebtsPage /></DebtsRoute></PageErrorBoundary>} />
              <Route path="/debts/:id"   element={<PageErrorBoundary><DebtsRoute><DebtStatementPage /></DebtsRoute></PageErrorBoundary>} />
              <Route path="/expenses"    element={<PageErrorBoundary><ProtectedRoute resource="expenses"><ExpensesPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/attendance"  element={<PageErrorBoundary><ProtectedRoute resource="attendance"><AttendancePage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/permissions" element={<PageErrorBoundary><ProtectedRoute resource="permissions"><PermissionsPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/orders"      element={<PageErrorBoundary><ProtectedRoute resource="orders"><OrdersPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/stock-count" element={<PageErrorBoundary><ProtectedRoute resource="products"><StockCountPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/stock-reconcile" element={<PageErrorBoundary><ProtectedRoute resource="devices"><StockReconcilePage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/device-sign" element={<PageErrorBoundary><ProtectedRoute resource="devices"><DeviceSignPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/import"      element={<PageErrorBoundary><ProtectedRoute resource="import"><ImportPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="/settings"    element={<PageErrorBoundary><ProtectedRoute resource="settings"><SettingsPage /></ProtectedRoute></PageErrorBoundary>} />
              <Route path="*"            element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>

        {scanModal && (
          <ScanFlashCard
            code={scanCode}
            onClose={() => { setScanModal(false); setScanCode('') }}
          />
        )}
      </>
    </AppErrorBoundary>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <BrowserRouter basename="/mobile-shop-control">
            <Routes>
              <Route path="/catalog" element={<Suspense fallback={PageLoader}><CatalogPage /></Suspense>} />
              <Route path="/stock-count/:token" element={<Suspense fallback={PageLoader}><PublicStockCountPage /></Suspense>} />
              <Route path="/*"       element={<Guard />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
