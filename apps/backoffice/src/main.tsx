import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { Layout } from './components/Layout'
import { RequireRole } from './components/RequireRole'
import { AuthProvider } from './lib/auth'
import { AdminBookingsPage } from './pages/admin/BookingsPage'
import { AdminDashboardPage } from './pages/admin/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { PartnerBookingsPage } from './pages/partner/BookingsPage'
import { PartnerDashboardPage } from './pages/partner/DashboardPage'
import { RatesPage } from './pages/partner/RatesPage'
import './index.css'

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } })

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/extranet',
    element: (
      <RequireRole role="PARTNER">
        <Layout app="PARTNER" />
      </RequireRole>
    ),
    children: [
      { index: true, element: <PartnerDashboardPage />, handle: { title: 'Tổng quan' } },
      { path: 'rates', element: <RatesPage />, handle: { title: 'Lịch giá & phòng' } },
      { path: 'bookings', element: <PartnerBookingsPage />, handle: { title: 'Quản lý đặt phòng' } },
    ],
  },
  {
    path: '/admin',
    element: (
      <RequireRole role="ADMIN">
        <Layout app="ADMIN" />
      </RequireRole>
    ),
    children: [
      { index: true, element: <AdminDashboardPage />, handle: { title: 'Admin Dashboard' } },
      { path: 'bookings', element: <AdminBookingsPage />, handle: { title: 'Đơn đặt chỗ' } },
    ],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
