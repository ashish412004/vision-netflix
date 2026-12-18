import Link from "next/link"
import { ArrowRight, Mail, MessageCircle, Play, Tv } from "lucide-react"
import { getPublicSupportEmail } from "@/lib/vision-data"

export const dynamic = "force-dynamic"

const supportWhatsApp = "https://wa.me/919783652131"

export default async function Home() {
  const supportEmail = await getPublicSupportEmail()
  const supportAddress = supportEmail ? encodeURIComponent(supportEmail).replace(/%40/g, "@") : ""

  return (
    <div className="vision-shell flex min-h-screen flex-col">
      <header className="border-b border-line/75">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link href="/" className="vision-brand">
            <span className="vision-mark" aria-hidden="true"><Play size={15} fill="currentColor" /></span>
            VisionFlix
          </Link>
          <Link href="/admin" className="vision-button vision-button-secondary">
            Admin <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-16 sm:px-8 sm:pt-24">
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_360px]">
          <section>
            <h1 className="text-5xl font-semibold tracking-tight text-white sm:text-7xl">VisionFlix support</h1>
            <p className="mt-5 max-w-lg text-lg leading-7 text-soft">
              Get help with your subscription, TV setup, or a household message on your screen.
            </p>
            <a href={supportWhatsApp} className="vision-button vision-button-primary mt-8">
              <MessageCircle size={18} aria-hidden="true" /> Contact us on WhatsApp
            </a>
            <p className="mt-3 text-sm text-soft">+91 97836 52131</p>
          </section>

          <section className="vision-panel rounded-2xl p-6">
            <span className="vision-mark size-11" aria-hidden="true"><Tv size={21} /></span>
            <h2 className="mt-5 text-xl font-semibold text-white">Need help on your TV?</h2>
            <p className="mt-2 text-sm leading-6 text-soft">
              Send us the message you see on your screen and tell us which device you use. Keep passwords and verification codes private.
            </p>
          </section>
        </div>
      </main>

      {supportEmail && (
        <footer className="border-t border-line/75">
          <div className="mx-auto max-w-6xl px-5 py-5 sm:px-8">
            <a href={`mailto:${supportAddress}`} className="inline-flex items-center gap-2 text-sm text-soft hover:text-white">
              <Mail size={17} aria-hidden="true" /> Email VisionFlix support
            </a>
          </div>
        </footer>
      )}
    </div>
  )
}
