import { Suspense, lazy, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { isAuthenticated, isAdminAuthenticated } from '@/lib/auth'
import AdminLayout from '@/components/layout/AdminLayout'
import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const EventList = lazy(() => import('@/pages/EventList'))
const EventCreate = lazy(() => import('@/pages/EventCreate'))
const EventDetail = lazy(() => import('@/pages/EventDetail'))
const Register = lazy(() => import('@/pages/Register'))
const RegisterSuccess = lazy(() => import('@/pages/RegisterSuccess'))
const ScannerLogin = lazy(() => import('@/pages/ScannerLogin'))
const Scanner = lazy(() => import('@/pages/Scanner'))
const Volunteers = lazy(() => import('@/pages/Volunteers'))
const Profile = lazy(() => import('@/pages/Profile'))
const SheetImport = lazy(() => import('@/pages/SheetImport'))
const NotFound = lazy(() => import('@/pages/NotFound'))
const Settings = lazy(() => import('@/pages/Settings'))
const Pricing = lazy(() => import('@/pages/Pricing'))
const Signup = lazy(() => import('@/pages/Signup'))
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'))
const CreateClub = lazy(() => import('@/pages/admin/CreateClub'))
const AdminLogin = lazy(() => import('@/pages/admin/AdminLogin'))
export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title =
      (pathname
        .split('/')
        .filter(Boolean)[0]
        ?.replace(/^./, (s) => s.toUpperCase()) || 'Campus events') + ' · QLess'
  }, [pathname])
  return (
    <>
      <Toaster position="top-center" closeButton />
      <Suspense
        fallback={
          <div className="empty" role="status">
            Loading…
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/register/:slug" element={<Register />} />
          <Route path="/register/:slug/success" element={<RegisterSuccess />} />
          <Route path="/scanner/login" element={<ScannerLogin />} />
          <Route
            path="/scanner/ready"
            element={
              <Navigate
                replace
                to={
                  localStorage.getItem('scanner_event_id')
                    ? '/scanner/' + localStorage.getItem('scanner_event_id')
                    : '/scanner/login'
                }
              />
            }
          />
          <Route path="/scanner/:eventId" element={<Scanner />} />
          <Route
            element={
              isAdminAuthenticated() ? <AdminLayout admin /> : <Navigate to="/admin/login" replace />
            }
          >
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/create-club" element={<CreateClub />} />
          </Route>
          <Route element={isAuthenticated() ? <AdminLayout /> : <Navigate to="/login" replace />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/events" element={<EventList />} />
            <Route path="/events/new" element={<EventCreate />} />
            <Route path="/events/:id" element={<EventDetail />} />
            <Route path="/volunteers" element={<Volunteers />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/import" element={<SheetImport />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
