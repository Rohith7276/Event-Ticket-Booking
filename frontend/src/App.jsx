import { useState } from 'react'

function App() {
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(false)

  const checkApi = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/health')
      const data = await res.json()
      setHealth({ ok: res.ok, data })
    } catch (err) {
      setHealth({ ok: false, data: { error: err.message } })
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-xl space-y-6">
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300 border border-indigo-500/30">
            Vite + React + Tailwind CSS
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Ticket Booking System
          </h1>
          <p className="text-sm text-slate-400">
            Frontend and Express + PostgreSQL backend boilerplate are initialized.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={checkApi}
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? 'Checking API...' : 'Check Backend & DB Health'}
          </button>

          {health && (
            <pre className="rounded-lg bg-slate-950 border border-slate-800 p-4 text-xs text-slate-300 overflow-x-auto">
              {JSON.stringify(health, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </main>
  )
}

export default App
