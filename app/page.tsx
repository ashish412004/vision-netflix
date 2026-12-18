import Link from "next/link"
import { ArrowRight, ArrowUpRight, CircleHelp, House, Mail, MessageCircle, Play, Tv } from "lucide-react"
import { getPublicSupportEmail } from "@/lib/vision-data"

export const dynamic = "force-dynamic"

const helpGuides = [
  {
    title: "Sign in on a TV",
    description: "Follow Netflix's sign-in instructions for your smart TV or streaming device.",
    href: "https://help.netflix.com/en/node/311830241325668",
    icon: Tv,
  },
  {
    title: "Update your household",
    description: "Find the steps to manage your Netflix Household from your TV at home.",
    href: "https://help.netflix.com/en/node/128339",
    icon: House,
  },
]

export default async function Home() {
  const supportEmail = await getPublicSupportEmail()
  const supportAddress = supportEmail ? encodeURIComponent(supportEmail).replace(/%40/g, "@") : ""
  return (
    <div className="vision-shell flex min-h-screen flex-col">
      <header className="border-b border-line/75">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link href="/" className="vision-brand">
            <span className="vision-mark" aria-hidden="true"><Play size={15} fill="currentColor" /></span>
            Vision Flix Netflix
          </Link>
          <Link href="/admin" className="vision-button vision-button-secondary text-sm">
            Admin <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-16 sm:px-8 sm:pt-24">
        <div className="max-w-3xl">
          <p className="mb-4 text-sm font-semibold text-lilac">Device support</p>
          <h1 className="text-5xl font-semibold leading-[1.03] tracking-[-0.065em] text-white sm:text-7xl">
            Get back to watching.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-soft sm:text-lg">
            Find official Netflix guides for signing in on your TV and managing your household.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {helpGuides.map(({ title, description, href, icon: Icon }) => (
            <a key={href} href={href} className="vision-panel group flex flex-col rounded-2xl p-6 transition-colors hover:border-lilac/60 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <span className="vision-mark size-11" aria-hidden="true"><Icon size={21} /></span>
                <ArrowUpRight size={20} aria-hidden="true" className="text-lilac transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <h2 className="mt-7 text-xl font-semibold text-white">{title}</h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-soft">{description}</p>
            </a>
          ))}
        </div>
      </main>

      <footer className="border-t border-line/75">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-3 px-5 py-5 sm:px-8">
          <a href="https://help.netflix.com/" className="inline-flex items-center gap-2 text-sm text-soft transition-colors hover:text-white">
            <CircleHelp size={17} aria-hidden="true" /> Netflix Help Center
          </a>
          <a href="https://wa.me/919783652131" className="inline-flex items-center gap-2 text-sm text-soft transition-colors hover:text-white">
            <MessageCircle size={17} aria-hidden="true" /> WhatsApp Vision Flix support
          </a>
          {supportEmail && (
            <a href={`mailto:${supportAddress}`} className="inline-flex items-center gap-2 text-sm text-soft transition-colors hover:text-white">
              <Mail size={17} aria-hidden="true" /> Email Vision Flix support
            </a>
          )}
        </div>
      </footer>
    </div>
  )
}
