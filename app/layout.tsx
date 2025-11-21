import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Gmail AI Agent',
  description: 'Automatically reply to your Gmail emails with AI',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
