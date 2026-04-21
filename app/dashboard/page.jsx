'use client'

import { useState, useEffect, useCallback } from 'react'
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
  const familiasUnicas = [...new Set(equipos.map(eq => eq.familia))].sort();
  const [ultimoHorometro, setUltimoHorometro] = useState(0)
  const [autonomiaEquipo, setAutonomiaEquipo] = useState(0)



  const equiposFiltrados = form.familia
    ? equipos.filter(eq => eq.familia === form.familia)
    : [];
  // Auth check
  useEffect(() => {
    const u = sessionStorage.getItem('usuario')
    if (!u) { router.push('/login'); return }
    setUsuario(JSON.parse(u))
  }, [router])

  const fetchRecargas = useCallback(async () => {
    const hoy = new Date()
    hoy.setHours(0, 0, 0, 0)
    const { data } = await supabase
      .from('recargas')
      .select(`*,equipos (familia)`)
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
      setEquipos(eq || [])
      setUsuarios(us || [])
      setLoading(false)
    }
    init()
  }, [usuario, fetchRecargas])

  // Auto-fill tipo y capacidad al seleccionar equipo
  async function handleEquipoChange(codigo) {
    const eq = equipos.find(e => e.codigo === codigo)
    // 1. Guardamos la autonomía del equipo seleccionado
    setAutonomiaEquipo(eq?.horas_autonomia || 0)

    // 2. Buscamos el último horómetro registrado para este equipo
    const { data, error } = await supabase
      .from('recargas')
      .select('horometro')
      .eq('equipo_codigo', codigo)
      .order('fecha_hora', { ascending: false })
      .limit(1)

    if (data && data.length > 0) {
      setUltimoHorometro(data[0].horometro)
    } else {
      setUltimoHorometro(0) // Si es la primera recarga
    }
    setForm(f => ({
      ...f,
      equipo_codigo: codigo,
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
  function formatFecha(ts) {
    return new Date(ts).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })
  }

  if (!usuario) return null

  const diferenciaHorometro = form.horometro ? (parseFloat(form.horometro) - ultimoHorometro) : 0;
  const esMenorAlAnterior = form.horometro && ultimoHorometro > 0 && diferenciaHorometro < 0;
  const superaAutonomia = autonomiaEquipo > 0 && diferenciaHorometro > autonomiaEquipo;
  const bloqueoPorAutonomia = superaAutonomia && !form.comentarios; // Bloquea si supera autonomía Y no hay comentario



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
            onClick={() => { setShowForm(s => !s); setForm(EMPTY_FORM) }}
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

        {/* Formulario nueva recarga */}
        {showForm && (
          <div className="card p-5 mb-6 fade-up">
            <h2 className="text-sm font-medium text-slate-300 mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-fuel-500 inline-block" />
              Nueva recarga — {usuario.nombre}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Supervisor a cargo *</label>
                  <input className="input-base" required placeholder="Nombre del supervisor"
                    value={form.supervisor}
                    onChange={e => setForm(f => ({ ...f, supervisor: e.target.value }))} />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Operador *</label>
                  <select className="select-base" required
                    value={form.operador}
                    onChange={e => setForm(f => ({ ...f, operador: e.target.value }))}>
                    <option value="">Seleccionar...</option>
                    {usuarios.map(u => (
                      <option key={u.id} value={u.nombre}>{u.nombre}</option>
                    ))}
                  </select>
                </div>

                {/* NUEVO CAMPO: FAMILIA */}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Familia de Equipo *</label>
                  <select
                    className="select-base"
                    required
                    value={form.familia}
                    onChange={e => setForm(f => ({ ...f, familia: e.target.value, equipo_codigo: '' }))} // Limpiamos el código si cambia la familia
                  >
                    <option value="">Seleccionar familia...</option>
                    {familiasUnicas.map(fam => (
                      <option key={fam} value={fam}>{fam}</option>
                    ))}
                  </select>
                </div>

                {/* CAMPO CÓDIGO: Ahora usa equiposFiltrados */}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Código de equipo *</label>
                  <select
                    className="select-base"
                    required
                    disabled={!form.familia} // Deshabilitado hasta que elija familia
                    value={form.equipo_codigo}
                    onChange={e => handleEquipoChange(e.target.value)}
                  >
                    <option value="">
                      {form.familia ? 'Seleccionar código...' : 'Primero elija familia'}
                    </option>
                    {equiposFiltrados.map(eq => (
                      <option key={eq.id} value={eq.codigo}>{eq.codigo}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tipo de combustible</label>
                  <input className="input-base bg-slate-900/60" readOnly
                    value={form.tipo_combustible || '— se autocompleta —'} />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Capacidad máx. (gal)</label>
                  <input className="input-base bg-slate-900/60" readOnly
                    value={form.capacidad_max || '— se autocompleta —'} />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Lugar de abastecimiento *</label>
                  <select className="select-base" required
                    value={form.lugar}
                    onChange={e => setForm(f => ({ ...f, lugar: e.target.value }))}>
                    <option value="">Seleccionar...</option>
                    {LUGARES.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Horómetro *</label>
                  <input
                    className={`input-base ${esMenorAlAnterior ? 'border-red-500 text-red-400' : superaAutonomia ? 'border-amber-500 text-amber-400' : ''}`}
                    required type="number" step="0.1"
                    value={form.horometro}
                    onChange={e => setForm(f => ({ ...f, horometro: e.target.value }))}
                  />

                  {/* Mensajes de validación */}
                  {ultimoHorometro > 0 && (
                    <p className="text-[10px] mt-1 text-slate-500">Último: {ultimoHorometro}</p>
                  )}
                  {esMenorAlAnterior && (
                    <p className="text-[10px] mt-1 text-red-400 font-medium">⚠️ No puede ser menor al anterior</p>
                  )}
                  {superaAutonomia && (
                    <p className="text-[10px] mt-1 text-amber-400 font-medium">
                      ⚠️ Supera autonomía ({autonomiaEquipo}h). Justifique en comentarios.
                    </p>
                  )}
                </div>

                {/* SECCIÓN DE COMENTARIOS */}
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs text-slate-400 mb-1">Observaciones / Comentarios</label>
                  <textarea
                    className="input-base w-full h-20 py-2 resize-none"
                    placeholder="Ej: El equipo presenta un ruido extraño en el motor..."
                    value={form.comentarios}
                    onChange={e => setForm(f => ({ ...f, comentarios: e.target.value }))}
                  />
                </div>

              </div>

              <div className="flex gap-3 pt-2 border-t border-slate-700/50">
                <button type="submit" disabled={saving || esMenorAlAnterior || bloqueoPorAutonomia || !form.equipo_codigo} className="btn-primary">
                  {saving ? 'Guardando...' : 'Guardar recarga'}
                </button>
                <button type="button" className="btn-secondary"
                  onClick={() => { setShowForm(false); setForm(EMPTY_FORM) }}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Detalle de recarga seleccionada */}
        {selectedRecarga && (
          <div className="card p-5 mb-6 border-fuel-700/40 fade-up">
            <div className="flex justify-between items-start mb-3">
              <h2 className="text-sm font-medium text-fuel-400 flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                Detalle del registro
              </h2>
              <button onClick={() => setSelectedRecarga(null)}
                className="text-slate-500 hover:text-white text-xs">✕ cerrar</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-sm">
              {[
                ['Equipo', selectedRecarga.equipo_codigo],
                /*Usamos el objeto 'equipos' que viene de la consulta relacionada*/
                ['Familia', selectedRecarga.equipos?.familia || '—'],
                ['Combustible', selectedRecarga.tipo_combustible],
                ['Capacidad', `${selectedRecarga.capacidad_max} gal`],
                ['Lugar', selectedRecarga.lugar],
                ['Horómetro', selectedRecarga.horometro],
                ['Responsable DNI', selectedRecarga.responsable_dni],
                ['Supervisor', selectedRecarga.supervisor],
                ['Operador', selectedRecarga.operador],
                ['Fecha/hora', new Date(selectedRecarga.fecha_hora).toLocaleString('es-PE')],
                ['Comentarios', selectedRecarga.comentarios || 'Sin observaciones'],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-xs text-slate-500">{k}</p>
                  <p className="text-white font-medium">{v}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabla de registros */}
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
                    <tr key={r.id}
                      className="hover:bg-slate-700/20 transition-colors cursor-pointer"
                      onClick={() => setSelectedRecarga(r)}>
                      <td className="px-5 py-3.5 text-slate-400 font-mono text-xs">
                        {formatHora(r.fecha_hora)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-white font-medium">{r.equipo_codigo}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tipo={r.tipo_combustible} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-400 hidden sm:table-cell">{r.lugar}</td>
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
                            <path d="M10 11v6M14 11v6" />
                            <path d="M9 6V4h6v2" />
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
    </div>
  )
}
