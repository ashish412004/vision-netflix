import type { Metadata } from "next"
import type { ReactNode } from "react"
import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Vision Flix Netflix",
    template: "%s | Vision Flix Netflix",
  },
  description: "Device support and subscriber administration for Vision Flix Netflix.",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
