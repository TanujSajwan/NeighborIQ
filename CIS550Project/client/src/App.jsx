import { Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import LoadingState from './components/ui/LoadingState'

// Split per route. Recharts is by far the largest dependency and only the
// chart-bearing pages need it, so loading every page up front made the first
// paint wait on code the user may never visit.
const Dashboard = lazy(() => import('./pages/Dashboard'))
const SafeHavenSearch = lazy(() => import('./pages/SafeHavenSearch'))
const Neighborhood = lazy(() => import('./pages/Neighborhood'))
const Crime = lazy(() => import('./pages/Crime'))
const Trends = lazy(() => import('./pages/Trends'))

function RouteFallback() {
  return (
    <div className="max-w-7xl">
      <LoadingState rows={8} />
    </div>
  )
}

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/safe-haven-search" element={<SafeHavenSearch />} />
          <Route path="/neighborhood" element={<Neighborhood />} />
          <Route path="/crime" element={<Crime />} />
          <Route path="/trends" element={<Trends />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
