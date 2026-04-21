'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Navbar from '@/components/Navbar'

const FAMILIAS = [
  'AIRE ACONDICIONADO', 'ELEVADOR DE SILLAS', 'PLANTA NEUMATICA',
  'ESCALERA MOTORIZADA', 'REMOLCADOR', 'CARRO ESCALERA', 'GPU', 'OTRO',
]

const EMPTY_EQ = {
  familia: '', codigo: '', identificador_sap: '',
  tipo_combustible: 'DIESEL', unidad: 'GALONES',
  capacidad_max: '', horas_autonomia: '',
}
const EMPTY_US = { dni: '', nombre: '', rol: 'USUARIO' }

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
         style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="card w-full max-w-lg p-6 fade-up">
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-display font-bold text-white text-base">{title}</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default function AdminPage() {
  const router = useRouter()
  const [usuario, setUsuario] = useState(null)
  const [tab, setTab] = useState('equipos')
  const [equipos, setEquipos] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)

  // Modal estados
  const [modalEq, setModalEq] = useState(null)    // null | 'new' | equipo objeto
  const [modalUs, setModalUs] = useState(null)
  const [formEq, setFormEq] = useState(EMPTY_EQ)
  const [formUs, setFormUs] = useState(EMPTY_US)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  // Auth — solo admin
  useEffect(() => {
    const u = sessionStorage.getItem('usuario')
    if (!u) { router.push('/login'); return }
    const parsed = JSON.parse(u)
    if (parsed.rol !== 'ADMINISTRADOR') { router.push('/dashboard'); return }
    setUsuario(parsed)
  }, [router])

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const [{ data: eq }, { data: us }] = await Promise.all([
      supabase.from('equipos').select('*').order('familia').order('codigo'),
      supabase.from('usuarios').select('*').order('rol').order('nombre'),
    ])
    setEquipos(eq || [])
    setUsuarios(us || [])
    setLoading(false)
  }, [])

  useEffect(() => { if (usuario) fetchAll() }, [usuario, fetchAll])

  // ─── EQUIPOS ───────────────────────────────────────────
  function openNewEq() { setFormEq(EMPTY_EQ); setModalEq('new') }
  function openEditEq(eq) {
    setFormEq({ ...eq, capacidad_max: eq.capacidad_max.toString(), horas_autonomia: eq.horas_autonomia.toString() })
    setModalEq(eq)
  }

  async function saveEq(e) {
    e.preventDefault()
    setSaving(true)
    const payload = {
      familia: formEq.familia, codigo: formEq.codigo.toUpperCase(),
      identificador_sap: formEq.identificador_sap || null,
      tipo_combustible: formEq.tipo_combustible, unidad: formEq.unidad,
      capacidad_max: parseFloat(formEq.capacidad_max),
      horas_autonomia: parseFloat(formEq.horas_autonomia),
    }
    if (modalEq === 'new') {
      await supabase.from('equipos').insert([payload])
    } else {
      await supabase.from('equipos').update(payload).eq('id', modalEq.id)
    }
    setModalEq(null)
    await fetchAll()
    setSaving(false)
  }

  async function deleteEq(id) {
    setDeletingId(id)
    await supabase.from('equipos').delete().eq('id', id)
    setEquipos(e => e.filter(x => x.id !== id))
    setDeletingId(null)
  }

  // ─── USUARIOS ──────────────────────────────────────────
  function openNewUs() { setFormUs(EMPTY_US); setModalUs('new') }
  function openEditUs(us) { setFormUs({ ...us }); setModalUs(us) }

  async function saveUs(e) {
    e.preventDefault()
    setSaving(true)
    const payload = { dni: formUs.dni, nombre: formUs.nombre, rol: formUs.rol }
    if (modalUs === 'new') {
      await supabase.from('usuarios').insert([payload])
    } else {
      await supabase.from('usuarios').update(payload).eq('id', modalUs.id)
    }
    setModalUs(null)
    await fetchAll()
    setSaving(false)
  }

  async function deleteUs(id) {
    setDeletingId(id)
    await supabase.from('usuarios').delete().eq('id', id)
    setUsuarios(u => u.filter(x => x.id !== id))
    setDeletingId(null)
  }

  if (!usuario) return null

  const tabClass = (t) =>
    `px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
      tab === t
        ? 'bg-slate-700 text-white'
        : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
    }`

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar usuario={usuario} />

      <main className="max-w-6xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6 fade-up">
          <div>
            <h1 className="font-display text-xl font-bold text-white">Panel de Administración</h1>
            <p className="text-slate-500 text-sm mt-0.5">Gestión de equipos y usuarios del sistema</p>
          </div>
          <div className="flex gap-1 p-1 bg-slate-800/60 rounded-xl border border-slate-700/50">
            <button className={tabClass('equipos')} onClick={() => setTab('equipos')}>
              Equipos
            </button>
            <button className={tabClass('usuarios')} onClick={() => setTab('usuarios')}>
              Usuarios
            </button>
          </div>
        </div>

        {/* ── TAB EQUIPOS ── */}
        {tab === 'equipos' && (
          <div className="fade-up">
            <div className="flex justify-between items-center mb-4">
              <p className="text-sm text-slate-500">{equipos.length} equipos registrados</p>
              <button onClick={openNewEq} className="btn-primary flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Nuevo equipo
              </button>
            </div>

            <div className="card overflow-hidden">
              {loading ? (
                <div className="py-16 text-center text-slate-500 text-sm">Cargando...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-slate-500 uppercase tracking-wider border-b border-slate-700/60">
                        <th className="px-5 py-3 text-left font-medium">Código</th>
                        <th className="px-5 py-3 text-left font-medium">Familia</th>
                        <th className="px-5 py-3 text-left font-medium">Combustible</th>
                        <th className="px-5 py-3 text-left font-medium hidden md:table-cell">Cap. máx.</th>
                        <th className="px-5 py-3 text-left font-medium hidden lg:table-cell">Autonomía</th>
                        <th className="px-5 py-3 text-right font-medium">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/40">
                      {equipos.map(eq => (
                        <tr key={eq.id} className="hover:bg-slate-700/20 transition-colors">
                          <td className="px-5 py-3.5">
                            <span className="font-mono text-fuel-400 text-xs font-medium">
                              {eq.codigo}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-300 text-xs">{eq.familia}</td>
                          <td className="px-5 py-3.5">
                            <span className={`text-xs px-2 py-0.5 rounded-md border font-medium
                              ${eq.tipo_combustible === 'GLP' ? 'bg-blue-900/40 text-blue-300 border-blue-700/40' :
                                eq.tipo_combustible === 'DIESEL' ? 'bg-amber-900/40 text-amber-300 border-amber-700/40' :
                                'bg-red-900/40 text-red-300 border-red-700/40'}`}>
                              {eq.tipo_combustible}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-400 hidden md:table-cell text-xs">
                            {eq.capacidad_max} gal
                          </td>
                          <td className="px-5 py-3.5 text-slate-400 hidden lg:table-cell text-xs">
                            {eq.horas_autonomia} h
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex justify-end gap-1">
                              <button onClick={() => openEditEq(eq)}
                                className="text-slate-500 hover:text-fuel-400 transition-colors
                                           p-1.5 rounded-lg hover:bg-fuel-900/20"
                                title="Editar">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                     stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                </svg>
                              </button>
                              <button onClick={() => deleteEq(eq.id)}
                                disabled={deletingId === eq.id}
                                className="text-slate-600 hover:text-red-400 transition-colors
                                           p-1.5 rounded-lg hover:bg-red-900/20"
                                title="Eliminar">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                     stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                  <polyline points="3 6 5 6 21 6"/>
                                  <path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>
                                  <path d="M9 6V4h6v2"/>
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB USUARIOS ── */}
        {tab === 'usuarios' && (
          <div className="fade-up">
            <div className="flex justify-between items-center mb-4">
              <p className="text-sm text-slate-500">{usuarios.length} usuarios registrados</p>
              <button onClick={openNewUs} className="btn-primary flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Nuevo usuario
              </button>
            </div>

            <div className="card overflow-hidden">
              {loading ? (
                <div className="py-16 text-center text-slate-500 text-sm">Cargando...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-slate-500 uppercase tracking-wider border-b border-slate-700/60">
                        <th className="px-5 py-3 text-left font-medium">DNI</th>
                        <th className="px-5 py-3 text-left font-medium">Nombre</th>
                        <th className="px-5 py-3 text-left font-medium">Rol</th>
                        <th className="px-5 py-3 text-right font-medium">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/40">
                      {usuarios.map(u => (
                        <tr key={u.id} className="hover:bg-slate-700/20 transition-colors">
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-400">{u.dni}</td>
                          <td className="px-5 py-3.5 text-white font-medium">{u.nombre}</td>
                          <td className="px-5 py-3.5">
                            <span className={`text-xs px-2 py-0.5 rounded-md border font-medium
                              ${u.rol === 'ADMINISTRADOR'
                                ? 'bg-fuel-900/40 text-fuel-300 border-fuel-700/40'
                                : 'bg-slate-700/60 text-slate-400 border-slate-600/40'}`}>
                              {u.rol}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex justify-end gap-1">
                              <button onClick={() => openEditUs(u)}
                                className="text-slate-500 hover:text-fuel-400 transition-colors
                                           p-1.5 rounded-lg hover:bg-fuel-900/20"
                                title="Editar">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                     stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                </svg>
                              </button>
                              <button onClick={() => deleteUs(u.id)}
                                disabled={deletingId === u.id || u.id === usuario.id}
                                title={u.id === usuario.id ? 'No puedes eliminarte a ti mismo' : 'Eliminar'}
                                className="text-slate-600 hover:text-red-400 transition-colors
                                           p-1.5 rounded-lg hover:bg-red-900/20
                                           disabled:opacity-30 disabled:cursor-not-allowed">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                     stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                  <polyline points="3 6 5 6 21 6"/>
                                  <path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>
                                  <path d="M9 6V4h6v2"/>
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ── MODAL EQUIPO ── */}
      {modalEq !== null && (
        <Modal
          title={modalEq === 'new' ? 'Nuevo equipo' : `Editar — ${modalEq.codigo}`}
          onClose={() => setModalEq(null)}
        >
          <form onSubmit={saveEq} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Familia *</label>
                <select className="select-base" required
                  value={formEq.familia}
                  onChange={e => setFormEq(f => ({ ...f, familia: e.target.value }))}>
                  <option value="">Seleccionar...</option>
                  {FAMILIAS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Código *</label>
                <input className="input-base uppercase" required placeholder="SAA-AC-01"
                  value={formEq.codigo}
                  onChange={e => setFormEq(f => ({ ...f, codigo: e.target.value.toUpperCase() }))} />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">ID SAP</label>
                <input className="input-base" placeholder="Opcional"
                  value={formEq.identificador_sap}
                  onChange={e => setFormEq(f => ({ ...f, identificador_sap: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Tipo combustible *</label>
                <select className="select-base" required
                  value={formEq.tipo_combustible}
                  onChange={e => setFormEq(f => ({ ...f, tipo_combustible: e.target.value }))}>
                  <option value="GLP">GLP</option>
                  <option value="DIESEL">Diesel</option>
                  <option value="GASOLINA">Gasolina</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Unidad *</label>
                <select className="select-base"
                  value={formEq.unidad}
                  onChange={e => setFormEq(f => ({ ...f, unidad: e.target.value }))}>
                  <option value="GALONES">GALONES</option>
                  <option value="LITROS">LITROS</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Capacidad máx. *</label>
                <input className="input-base" required type="number" min="0" step="0.1" placeholder="50"
                  value={formEq.capacidad_max}
                  onChange={e => setFormEq(f => ({ ...f, capacidad_max: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Horas autonomía *</label>
                <input className="input-base" required type="number" min="0" step="0.5" placeholder="8"
                  value={formEq.horas_autonomia}
                  onChange={e => setFormEq(f => ({ ...f, horas_autonomia: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-3 pt-3 border-t border-slate-700/50">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setModalEq(null)}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── MODAL USUARIO ── */}
      {modalUs !== null && (
        <Modal
          title={modalUs === 'new' ? 'Nuevo usuario' : `Editar — ${modalUs.nombre}`}
          onClose={() => setModalUs(null)}
        >
          <form onSubmit={saveUs} className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">DNI *</label>
              <input className="input-base font-mono tracking-widest" required
                maxLength={8} placeholder="12345678"
                value={formUs.dni}
                onChange={e => setFormUs(f => ({ ...f, dni: e.target.value.replace(/\D/g,'') }))} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nombre completo *</label>
              <input className="input-base" required placeholder="Nombre Apellido"
                value={formUs.nombre}
                onChange={e => setFormUs(f => ({ ...f, nombre: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Rol *</label>
              <select className="select-base" value={formUs.rol}
                onChange={e => setFormUs(f => ({ ...f, rol: e.target.value }))}>
                <option value="USUARIO">USUARIO</option>
                <option value="ADMINISTRADOR">ADMINISTRADOR</option>
              </select>
            </div>
            <div className="flex gap-3 pt-3 border-t border-slate-700/50">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setModalUs(null)}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
