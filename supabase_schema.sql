-- ============================================
-- COMBUSTIBLE LIMA — SAASA
-- Ejecutar en Supabase SQL Editor
-- ============================================

-- 1. USUARIOS
create table if not exists usuarios (
  id uuid primary key default gen_random_uuid(),
  dni text not null unique,
  nombre text not null,
  rol text not null check (rol in ('ADMINISTRADOR', 'USUARIO')),
  created_at timestamptz default now()
);

-- 2. EQUIPOS
create table if not exists equipos (
  id uuid primary key default gen_random_uuid(),
  familia text not null,
  codigo text not null unique,
  identificador_sap text,
  tipo_combustible text not null check (tipo_combustible in ('GLP', 'DIESEL', 'GASOLINA')),
  unidad text not null default 'GALONES',
  capacidad_max numeric not null,
  horas_autonomia numeric not null,
  created_at timestamptz default now()
);

-- 3. RECARGAS
create table if not exists recargas (
  id uuid primary key default gen_random_uuid(),
  fecha_hora timestamptz default now(),
  responsable_dni text not null references usuarios(dni),
  supervisor text not null,
  operador text not null,
  equipo_codigo text not null references equipos(codigo),
  tipo_combustible text not null,
  capacidad_max numeric not null,
  lugar text not null,
  horometro numeric not null,
  evidencia_url text,
  created_at timestamptz default now()
);

-- ============================================
-- DATOS DE EJEMPLO
-- ============================================

-- Admin por defecto (DNI: 00000000)
insert into usuarios (dni, nombre, rol) values
  ('00000000', 'Admin SAASA', 'ADMINISTRADOR'),
  ('12345678', 'Carlos Mendoza', 'USUARIO'),
  ('87654321', 'Ana Torres', 'USUARIO')
on conflict (dni) do nothing;

-- Equipos de ejemplo
insert into equipos (familia, codigo, tipo_combustible, capacidad_max, horas_autonomia) values
  ('AIRE ACONDICIONADO', 'SAA-AC-01', 'DIESEL', 50, 8),
  ('AIRE ACONDICIONADO', 'SAA-AC-02', 'DIESEL', 50, 8),
  ('ELEVADOR DE SILLAS', 'SAA-ES-01', 'DIESEL', 30, 6),
  ('PLANTA NEUMATICA',  'SAA-PN-01', 'GLP',    20, 10),
  ('ESCALERA MOTORIZADA','SAA-EM-01', 'GASOLINA', 15, 5)
on conflict (codigo) do nothing;

-- ============================================
-- RLS — Row Level Security (básico para MVP)
-- Desactivado para simplificar el MVP.
-- Para producción, habilitar y configurar policies.
-- ============================================
alter table usuarios  disable row level security;
alter table equipos   disable row level security;
alter table recargas  disable row level security;
