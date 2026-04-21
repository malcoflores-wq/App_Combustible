'use client'

import { useRouter, usePathname } from 'next/navigation'

export default function Navbar({ usuario }) {
  const router = useRouter()
  const pathname = usePathname()

  function logout() {
    sessionStorage.removeItem('usuario')
    router.push('/login')
  }

  const isAdmin = usuario?.rol === 'ADMINISTRADOR'

  const TABS = [
    {
      label: 'Registros',
      href: '/dashboard',
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
        </svg>
      ),
    },
    ...(isAdmin ? [{
      label: 'Admin',
      href: '/admin',
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      ),
    }] : []),
  ]

  return (
    <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-sm border-b border-slate-700/60">

      {/* Fila superior: logo + usuario + logout */}
      <div className="max-w-6xl mx-auto px-4 h-12 flex items-center justify-between">

        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-fuel-600/20 border border-fuel-600/30
                          flex items-center justify-center flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 22V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15" />
              <path d="M13 11h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9l-3-3" />
              <line x1="3" y1="22" x2="13" y2="22" />
              <rect x="5" y="9" width="6" height="4" rx="1" />
            </svg>
          </div>
          <span className="font-display font-bold text-white text-sm tracking-wide">
            COMBUSTIBLE LIMA
          </span>
        </div>

        {/* Usuario + logout */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <p className="text-xs text-white font-medium leading-none">{usuario?.nombre}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {isAdmin
                ? <span className="text-fuel-400">Administrador</span>
                : 'Usuario'}
            </p>
          </div>
          <button
            onClick={logout}
            className="text-slate-500 hover:text-red-400 transition-colors p-1.5 rounded-lg
                       hover:bg-red-900/20"
            title="Cerrar sesión"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Fila de pestañas */}
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {TABS.map(tab => {
            const isActive = pathname === tab.href ||
              (tab.href !== '/' && pathname?.startsWith(tab.href))
            return (
              <button
                key={tab.href}
                onClick={() => router.push(tab.href)}
                className={`
                  flex items-center gap-1.5 px-4 py-2 text-xs font-semibold
                  whitespace-nowrap border-b-2 -mb-px transition-all duration-200
                  ${isActive
                    ? 'text-fuel-400 border-fuel-400'
                    : 'text-slate-500 border-transparent hover:text-slate-300 hover:border-slate-600'
                  }
                `}
              >
                <span className={`transition-opacity ${isActive ? 'opacity-100' : 'opacity-40'}`}>
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

    </header>
  )
}