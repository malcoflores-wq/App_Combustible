import './globals.css'

export const metadata = {
  title: 'Combustible Lima — SAASA',
  description: 'Control de recargas de combustible GSE',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}
