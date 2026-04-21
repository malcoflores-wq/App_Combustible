# Combustible Lima — SAASA
### MVP — Control de recargas de combustible GSE

Stack: **Next.js 14** + **Tailwind CSS** + **Supabase**
Deploy: **Vercel**

---

## 1. Configurar Supabase (5 min)

1. Ve a [supabase.com](https://supabase.com) → New project
2. Espera que inicialice (~2 min)
3. Ve a **SQL Editor** → pega el contenido de `supabase_schema.sql` → Run
4. Ve a **Settings → API** y copia:
   - `Project URL`
   - `anon / public` key

---

## 2. Instalar y correr local

```bash
# Clona / descarga el proyecto
cd combustible-saasa

# Instala dependencias
npm install

# Crea el archivo de variables de entorno
cp .env.example .env.local
# Edita .env.local con tus credenciales de Supabase

# Corre en desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

**Login inicial:** DNI `00000000` (Admin SAASA)

---

## 3. Deploy en Vercel (3 min)

1. Sube el proyecto a GitHub
2. Ve a [vercel.com](https://vercel.com) → New Project → importa el repo
3. En **Environment Variables** agrega:
   - `NEXT_PUBLIC_SUPABASE_URL` = tu project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = tu anon key
4. Deploy → listo

---

## Estructura del proyecto

```
combustible-saasa/
├── app/
│   ├── globals.css          ← estilos globales + Tailwind
│   ├── layout.jsx           ← root layout
│   ├── page.jsx             ← redirect a /login
│   ├── login/page.jsx       ← pantalla de login por DNI
│   ├── dashboard/page.jsx   ← registro de combustible
│   └── admin/page.jsx       ← gestión equipos + usuarios
├── components/
│   └── Navbar.jsx           ← barra de navegación compartida
├── lib/
│   └── supabase.js          ← cliente Supabase
├── supabase_schema.sql      ← SQL para crear tablas + datos iniciales
├── .env.example             ← template de variables de entorno
└── package.json
```

---

## Roles

| Rol | Acceso |
|-----|--------|
| USUARIO | Registrar y ver recargas del día |
| ADMINISTRADOR | Todo lo anterior + gestión de equipos y usuarios |

---

## Datos de prueba (incluidos en el SQL)

| DNI | Nombre | Rol |
|-----|--------|-----|
| 00000000 | Admin SAASA | ADMINISTRADOR |
| 12345678 | Carlos Mendoza | USUARIO |
| 87654321 | Ana Torres | USUARIO |
