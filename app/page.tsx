import Link from "next/link"
import { ArrowRight, ExternalLink, Mail, Play } from "lucide-react"
import { getPublicSupportEmail } from "@/lib/vision-data"
import { DeviceSupport } from "./device-support"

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

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-12 sm:px-8 sm:pt-20">
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">Device support</h1>
        <p className="mb-9 mt-4 text-lg text-soft">Get help signing in to Netflix on your TV or updating your household.</p>
        <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2">
          <a href="https://help.netflix.com/en/node/128339" className="vision-button vision-button-primary">
            Update Household <ExternalLink size={16} aria-hidden="true" />
          </a>
          <p className="text-sm text-soft">Opens Netflix’s instructions. Start and confirm the update with Netflix.</p>
        </div>
        <DeviceSupport />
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
