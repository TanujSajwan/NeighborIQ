import Sidebar from './Sidebar'

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-surface">
      <Sidebar />
      <main className="flex-1 min-w-0 px-5 py-6 md:px-10 md:py-10">{children}</main>
    </div>
  )
}
