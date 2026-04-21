'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [dni, setDni] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    if (!dni.trim()) return

    setLoading(true)
    setError('')

    const { data, error: err } = await supabase
      .from('usuarios')
      .select('*')
      .eq('dni', dni.trim())
      .single()

    if (err || !data) {
      setError('DNI no encontrado. Contacta al administrador.')
      setLoading(false)
      return
    }

    // Guardar sesión en sessionStorage (simple para MVP)
    sessionStorage.setItem('usuario', JSON.stringify(data))

    if (data.rol === 'ADMINISTRADOR') {
      router.push('/admin')
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
         style={{ background: 'radial-gradient(ellipse at 60% 0%, #052e16 0%, #0f172a 60%)' }}>

      {/* Logo / marca */}
      <div className="w-full max-w-sm fade-up">

        {/* Ícono de combustible */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-fuel-600/20 border border-fuel-600/30
                            flex items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
                   stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 22V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15"/>
                <path d="M13 11h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2 2 2 0 0 0 2-2V9l-3-3"/>
                <line x1="3" y1="22" x2="13" y2="22"/>
                <rect x="5" y="9" width="6" height="4" rx="1"/>
              </svg>
            </div>
            {/* Dot animado */}
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-fuel-500
                             animate-pulse" />
          </div>
        </div>

        <div className="text-center mb-8">
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            COMBUSTIBLE LIMA
          </h1>
          <p className="text-slate-400 text-sm mt-1">SAASA — Control de recargas GSE</p>
        </div>

        {/* Card de login */}
        <div className="card p-6">
          <p className="text-xs text-slate-500 uppercase tracking-widest mb-5 font-medium">
            Ingresa con tu DNI
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Número de DNI</label>
              <input
                className="input-base text-center text-lg tracking-[0.25em] font-medium"
                placeholder="00000000"
                maxLength={8}
                value={dni}
                onChange={e => setDni(e.target.value.replace(/\D/g, ''))}
                autoFocus
              />
            </div>

            {error && (
              <div className="bg-red-900/30 border border-red-700/50 rounded-xl px-4 py-2.5
                              text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || dni.length < 8}
              className="btn-primary w-full"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10"
                            stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                  Verificando...
                </span>
              ) : 'Ingresar'}
            </button>
          </form>
        </div>

        <p className="text-center text-slate-600 text-xs mt-6">
          ¿Sin acceso? Contacta al área de Innovación SAASA
        </p>
      </div>
    </div>
  )
}
