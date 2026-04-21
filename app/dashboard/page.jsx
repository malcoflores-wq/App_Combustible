'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Navbar from '@/components/Navbar'

const LUGARES = ['PLOT F', 'PLOT B', 'HANGAR 1', 'ZONA RAMPA', 'ALMACÉN CENTRAL', 'ÁREA TÉCNICA']

const EMPTY_FORM = {
  familia: '',
  supervisor: '',
  operador: '',
  equipo_codigo: '',
  tipo_combustible: '',
  capacidad_max: '',
  lugar: '',
  horometro: '',
  comentarios: ''
}

function Badge({ tipo }) {
  const colors = {
    GLP: 'bg-blue-900/40 text-blue-300 border-blue-700/40',
    DIESEL: 'bg-amber-900/40 text-amber-300 border-amber-700/40',
    GASOLINA: 'bg-red-900/40 text-red-300 border-red-700/40',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${colors[tipo] || 'bg-slate-700 text-slate-300 border-slate-600'}`}>
      {tipo}
    </span>
  )
}

// ─── Modal glass reutilizable ──────────────────────────────────────────────
function Modal({ open, onClose, title, subtitle, children, footer }) {
  // Cerrar con Escape
  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Bloquear scroll del body
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">

      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
      />

      {/* Panel glass */}
      <div
        className="
          relative z-10 w-full sm:max-w-lg
          bg-slate-900/80 backdrop-blur-xl
          border border-slate-700/50
          rounded-t-2xl sm:rounded-2xl
          shadow-[0_32px_80px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.05)]
          flex flex-col
          max-h-[92vh] sm:max-h-[85vh]
          animate-modal
        "
        style={{
          background: 'linear-gradient(160deg, rgba(30,32,50,0.95) 0%, rgba(15,17,30,0.98) 100%)',
        }}
      >
        {/* Línea decorativa superior */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-px
                        bg-gradient-to-r from-transparent via-fuel-400/50 to-transparent
                        rounded-full" />

        {/* Drag handle — solo mobile */}
        <div className="sm:hidden flex justify-center pt-3 pb-0 flex-shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-5 pb-4 flex-shrink-0
                        border-b border-slate-700/50">
          <div>
            <h2 className="text-sm font-bold text-white">{title}</h2>
            {subtitle && (
              <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700/60
                       text-slate-500 hover:text-white hover:border-slate-500
                       flex items-center justify-center text-xs transition-all ml-4 flex-shrink-0"
          >✕</button>
        </div>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-slate-700/50 flex-shrink-0">
            {footer}
          </div>
        )}
      </div>

      <style>{`
        @keyframes modal-in {
          from { opacity: 0; transform: translateY(16px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0)    scale(1); }
        }
        .animate-modal {
          animation: modal-in 0.22s cubic-bezier(0.4, 0, 0.2, 1) both;
        }
        @media (max-width: 640px) {
          @keyframes modal-in {
            from { opacity: 0; transform: translateY(100%); }
            to   { opacity: 1; transform: translateY(0); }
          }
        }
      `}</style>
    </div>
  )
}

export default function DashboardPage() {
  const router = useRouter()
  const [usuario, setUsuario] = useState(null)
  const [recargas, setRecargas] = useState([])
  const [equipos, setEquipos] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [selectedRecarga, setSelectedRecarga] = useState(null)

  const familiasUnicas = [...new Set(equipos.map(eq => eq.familia))].sort()
  const [ultimoHorometro, setUltimoHorometro] = useState(0)
  const [autonomiaEquipo, setAutonomiaEquipo] = useState(0)
  const equiposFiltrados = form.familia
    ? equipos.filter(eq => eq.familia === form.familia)
    : []

  // Auth
  useEffect(() => {
    const u = sessionStorage.getItem('usuario')
    if (!u) { router.push('/login'); return }
    setUsuario(JSON.parse(u))
  }, [router])

  const fetchRecargas = useCallback(async () => {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
    const { data } = await supabase
      .from('recargas')
      .select(`*, equipos (familia)`)
      .gte('fecha_hora', hoy.toISOString())
      .order('fecha_hora', { ascending: false })
    setRecargas(data || [])
  }, [])

  useEffect(() => {
    if (!usuario) return
    async function init() {
      setLoading(true)
      await fetchRecargas()
      const { data: eq } = await supabase.from('equipos').select('*').order('codigo')
      const { data: us } = await supabase.from('usuarios').select('*').order('nombre')
      setEquipos(eq || []); setUsuarios(us || [])
      setLoading(false)
    }
    init()
  }, [usuario, fetchRecargas])

  async function handleEquipoChange(codigo) {
    const eq = equipos.find(e => e.codigo === codigo)
    setAutonomiaEquipo(eq?.horas_autonomia || 0)
    const { data } = await supabase
      .from('recargas').select('horometro')
      .eq('equipo_codigo', codigo)
      .order('fecha_hora', { ascending: false }).limit(1)
    setUltimoHorometro(data?.length ? data[0].horometro : 0)
    setForm(f => ({
      ...f, equipo_codigo: codigo,
      tipo_combustible: eq?.tipo_combustible || '',
      capacidad_max: eq?.capacidad_max?.toString() || '',
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!usuario) return
    setSaving(true)
    const payload = {
      responsable_dni: usuario.dni,
      supervisor: form.supervisor,
      operador: form.operador,
      equipo_codigo: form.equipo_codigo,
      tipo_combustible: form.tipo_combustible,
      capacidad_max: parseFloat(form.capacidad_max),
      lugar: form.lugar,
      horometro: parseFloat(form.horometro),
      comentarios: form.comentarios || null,
    }
    const { error } = await supabase.from('recargas').insert([payload])
    if (!error) {
      setForm(EMPTY_FORM)
      setShowForm(false)
      await fetchRecargas()
    }
    setSaving(false)
  }

  async function handleDelete(id) {
    setDeletingId(id)
    await supabase.from('recargas').delete().eq('id', id)
    setRecargas(r => r.filter(x => x.id !== id))
    if (selectedRecarga?.id === id) setSelectedRecarga(null)
    setDeletingId(null)
  }

  function formatHora(ts) {
    return new Date(ts).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
  }

  if (!usuario) return null

  const diferenciaHorometro = form.horometro ? (parseFloat(form.horometro) - ultimoHorometro) : 0
  const esMenorAlAnterior = form.horometro && ultimoHorometro > 0 && diferenciaHorometro < 0
  const superaAutonomia = autonomiaEquipo > 0 && diferenciaHorometro > autonomiaEquipo
  const bloqueoPorAutonomia = superaAutonomia && !form.comentarios

  const inputCls = `w-full bg-slate-800/60 border border-slate-700/60 text-white
    px-3 py-2 rounded-lg text-sm outline-none transition-all duration-200
    placeholder:text-slate-600
    focus:border-fuel-500/60 focus:bg-slate-800/80 focus:ring-2 focus:ring-fuel-500/10`

  const labelCls = `block text-[11px] uppercase tracking-[.08em] text-slate-500 mb-1.5 font-medium`

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar usuario={usuario} />

      <main className="max-w-6xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6 fade-up">
          <div>
            <h1 className="font-display text-xl font-bold text-white">
              Registro de Combustible
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          <button
            onClick={() => { setShowForm(true); setForm(EMPTY_FORM); setUltimoHorometro(0); setAutonomiaEquipo(0) }}
            className="btn-primary flex items-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Nueva recarga
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-3 mb-6 fade-up fade-up-1">
          {[
            { label: 'Recargas hoy', value: recargas.length, color: 'text-fuel-400' },
            { label: 'GLP', value: recargas.filter(r => r.tipo_combustible === 'GLP').length, color: 'text-blue-400' },
            { label: 'Diesel / Gasolina', value: recargas.filter(r => ['DIESEL', 'GASOLINA'].includes(r.tipo_combustible)).length, color: 'text-amber-400' },
          ].map(s => (
            <div key={s.label} className="card px-4 py-3">
              <p className="text-xs text-slate-500 mb-1">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Tabla */}
        <div className="card overflow-hidden fade-up fade-up-2">
          <div className="px-5 py-3 border-b border-slate-700/60 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-300">Registros del día</p>
            <span className="text-xs text-slate-500">{recargas.length} registros</span>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-500 text-sm">Cargando...</div>
          ) : recargas.length === 0 ? (
            <div className="py-16 text-center text-slate-600 text-sm">
              No hay recargas registradas hoy
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 uppercase tracking-wider">
                    <th className="px-5 py-3 text-left font-medium">Hora</th>
                    <th className="px-5 py-3 text-left font-medium">Equipo</th>
                    <th className="px-5 py-3 text-left font-medium">Tipo</th>
                    <th className="px-5 py-3 text-left font-medium hidden sm:table-cell">Lugar</th>
                    <th className="px-5 py-3 text-left font-medium hidden md:table-cell">Horóm.</th>
                    <th className="px-5 py-3 text-left font-medium hidden lg:table-cell">Supervisor</th>
                    <th className="px-5 py-3 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/40">
                  {recargas.map(r => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedRecarga(r)}
                      className="hover:bg-slate-700/20 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3.5 text-slate-400 font-mono text-xs">
                        {formatHora(r.fecha_hora)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-white font-medium">{r.equipo_codigo}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tipo={r.tipo_combustible} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-400 hidden sm:table-cell text-xs">{r.lugar}</td>
                      <td className="px-5 py-3.5 text-slate-400 hidden md:table-cell font-mono text-xs">
                        {r.horometro}
                      </td>
                      <td className="px-5 py-3.5 text-slate-400 hidden lg:table-cell text-xs">
                        {r.supervisor}
                      </td>
                      <td className="px-5 py-3.5 text-right" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => handleDelete(r.id)}
                          disabled={deletingId === r.id}
                          className="text-slate-600 hover:text-red-400 transition-colors p-1.5
                                     rounded-lg hover:bg-red-900/20"
                          title="Eliminar"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14H6L5 6" />
                            <path d="M10 11v6M14 11v6M9 6V4h6v2" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* ═══ MODAL — Nueva recarga ═══ */}
      <Modal
        open={showForm}
        onClose={() => { setShowForm(false); setForm(EMPTY_FORM) }}
        title="Nueva recarga"
        subtitle={`Responsable: ${usuario?.nombre}`}
        footer={
          <div className="flex gap-2.5">
            <button
              onClick={handleSubmit}
              disabled={saving || esMenorAlAnterior || bloqueoPorAutonomia || !form.equipo_codigo}
              className="flex-1 btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saving ? 'Guardando...' : 'Guardar recarga'}
            </button>
            <button
              onClick={() => { setShowForm(false); setForm(EMPTY_FORM) }}
              className="btn-secondary"
            >
              Cancelar
            </button>
          </div>
        }
      >
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-4">

            <div>
              <label className={labelCls}>Supervisor *</label>
              <input className={inputCls} required placeholder="Nombre del supervisor"
                value={form.supervisor}
                onChange={e => setForm(f => ({ ...f, supervisor: e.target.value }))} />
            </div>

            <div>
              <label className={labelCls}>Operador *</label>
              <select className={inputCls} required
                value={form.operador}
                onChange={e => setForm(f => ({ ...f, operador: e.target.value }))}>
                <option value="">Seleccionar...</option>
                {usuarios.map(u => <option key={u.id} value={u.nombre}>{u.nombre}</option>)}
              </select>
            </div>

            <div>
              <label className={labelCls}>Familia de equipo *</label>
              <select className={inputCls} required
                value={form.familia}
                onChange={e => setForm(f => ({ ...f, familia: e.target.value, equipo_codigo: '' }))}>
                <option value="">Seleccionar familia...</option>
                {familiasUnicas.map(fam => <option key={fam} value={fam}>{fam}</option>)}
              </select>
            </div>

            <div>
              <label className={labelCls}>Código de equipo *</label>
              <select className={inputCls} required
                disabled={!form.familia}
                value={form.equipo_codigo}
                onChange={e => handleEquipoChange(e.target.value)}>
                <option value="">{form.familia ? 'Seleccionar...' : 'Primero: familia'}</option>
                {equiposFiltrados.map(eq => <option key={eq.id} value={eq.codigo}>{eq.codigo}</option>)}
              </select>
            </div>

            <div>
              <label className={labelCls}>Tipo de combustible</label>
              <input
                className={`${inputCls} cursor-not-allowed`}
                readOnly
                value={form.tipo_combustible || '— autocompleta —'}
                style={form.tipo_combustible
                  ? { color: form.tipo_combustible === 'GLP' ? '#93c5fd' : '#fcd34d' }
                  : {}}
              />
            </div>

            <div>
              <label className={labelCls}>Capacidad máx. (gal)</label>
              <input
                className={`${inputCls} cursor-not-allowed`}
                readOnly
                value={form.capacidad_max ? `${form.capacidad_max} gal` : '— autocompleta —'}
              />
            </div>

            <div>
              <label className={labelCls}>Lugar *</label>
              <select className={inputCls} required
                value={form.lugar}
                onChange={e => setForm(f => ({ ...f, lugar: e.target.value }))}>
                <option value="">Seleccionar...</option>
                {LUGARES.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            <div>
              <label className={labelCls}>Horómetro *</label>
              <input
                className={`${inputCls}
                  ${esMenorAlAnterior ? '!border-red-500/70 !ring-red-500/10' : ''}
                  ${superaAutonomia ? '!border-amber-500/70 !ring-amber-500/10' : ''}
                `}
                required type="number" step="0.1"
                value={form.horometro}
                onChange={e => setForm(f => ({ ...f, horometro: e.target.value }))}
              />
              {ultimoHorometro > 0 && !esMenorAlAnterior && !superaAutonomia && (
                <p className="text-[10px] mt-1.5 text-slate-500">
                  Último: {ultimoHorometro} · Δ {form.horometro ? `+${(parseFloat(form.horometro) - ultimoHorometro).toFixed(1)}h` : '—'}
                </p>
              )}
              {esMenorAlAnterior && (
                <p className="text-[10px] mt-1.5 text-red-400 font-medium">⚠ No puede ser menor al anterior ({ultimoHorometro})</p>
              )}
              {superaAutonomia && (
                <p className="text-[10px] mt-1.5 text-amber-400 font-medium">
                  ⚠ Supera autonomía ({autonomiaEquipo}h). Justifique abajo.
                </p>
              )}
            </div>

            <div className="col-span-2">
              <label className={labelCls}>Observaciones / Comentarios</label>
              <textarea
                className={`${inputCls} h-20 py-2.5 resize-none`}
                placeholder="Ej: El equipo presenta un ruido extraño en el motor..."
                value={form.comentarios}
                onChange={e => setForm(f => ({ ...f, comentarios: e.target.value }))}
              />
            </div>

          </div>
        </form>
      </Modal>

      {/* ═══ MODAL — Detalle de recarga ═══ */}
      <Modal
        open={!!selectedRecarga}
        onClose={() => setSelectedRecarga(null)}
        title="Detalle del registro"
        subtitle={selectedRecarga ? new Date(selectedRecarga.fecha_hora).toLocaleString('es-PE') : ''}
      >
        {selectedRecarga && (
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            {[
              ['Equipo', selectedRecarga.equipo_codigo],
              ['Familia', selectedRecarga.equipos?.familia || '—'],
              ['Combustible', selectedRecarga.tipo_combustible],
              ['Capacidad', `${selectedRecarga.capacidad_max} gal`],
              ['Lugar', selectedRecarga.lugar],
              ['Horómetro', selectedRecarga.horometro],
              ['Supervisor', selectedRecarga.supervisor],
              ['Operador', selectedRecarga.operador],
              ['Responsable DNI', selectedRecarga.responsable_dni],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-[10px] uppercase tracking-[.08em] text-slate-500 font-medium">{k}</p>
                <p className="text-white text-sm font-medium mt-0.5">{v}</p>
              </div>
            ))}
            {selectedRecarga.comentarios && (
              <div className="col-span-2">
                <p className="text-[10px] uppercase tracking-[.08em] text-slate-500 font-medium">Observaciones</p>
                <p className="text-slate-300 text-sm mt-0.5">{selectedRecarga.comentarios}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

    </div>
  )
}