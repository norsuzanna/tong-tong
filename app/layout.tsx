import './globals.css'
import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistSerif } from 'geist/font/serif/variable'

export const metadata: Metadata = {
  title: 'Tong-Tong | Split bills, Malaysian style',
  description: 'Split a meal bill with clear item assignments, Malaysian taxes, and delivery charges.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistSerif.variable}`}>
      <body>{children}</body>
    </html>
  )
}