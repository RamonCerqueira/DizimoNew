import type { Metadata } from 'next'
import { Cinzel, EB_Garamond } from 'next/font/google'
import './globals.css'

export const metadata: Metadata = {
  title: 'Pastoral do Dízimo - Igreja Nossa Senhora da Piedade',
  description: 'Sistema de gestão de dízimos',
}

const titleFont = Cinzel({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-title',
  display: 'swap',
})

const bodyFont = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body className={`${titleFont.variable} ${bodyFont.variable} catholic-body`}>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(()=>{try{const t=localStorage.getItem('theme');const d=document.documentElement;const s=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;d.dataset.theme=(t==='light'||t==='dark')?t:(s?'dark':'light');}catch{}})();",
          }}
        />
        {children}
      </body>
    </html>
  )
}
