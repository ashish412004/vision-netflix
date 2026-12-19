"use client"

import { useState } from "react"
import { ChevronRight, House, MessageCircle, Tv } from "lucide-react"

const topics = [
  {
    title: "TV sign-in",
    icon: Tv,
    heading: "Sign in on your TV",
    steps: [
      "Open Netflix on your TV and choose Sign In.",
      "Choose a sign-in option shown on your TV and follow the prompts on your own device.",
      "Select your profile once the TV signs in.",
    ],
    message: "Hi VisionFlix, I need help signing in on my TV.",
  },
  {
    title: "Household update",
    icon: House,
    heading: "Update your household",
    steps: [
      "On a TV connected to your home internet, open the Netflix menu.",
      "Open Get Help or Settings, then select Manage Netflix Household and Update Netflix Household.",
      "The account owner can confirm the change using the email or text sent by Netflix.",
    ],
    message: "Hi VisionFlix, I need help with a Netflix household message.",
  },
] as const

export function DeviceSupport() {
  const [selected, setSelected] = useState(0)
  const topic = topics[selected]
  const supportUrl = `https://wa.me/919783652131?text=${encodeURIComponent(topic.message)}`

  return (
    <div className="grid gap-5 lg:grid-cols-[275px_minmax(0,1fr)]">
      <fieldset className="grid content-start gap-2">
        <legend className="mb-3 text-sm font-semibold text-white">Choose a topic</legend>
        {topics.map(({ title, icon: Icon }, index) => (
          <button
            key={title}
            type="button"
            aria-pressed={selected === index}
            aria-controls="support-guide"
            onClick={() => setSelected(index)}
            className="vision-button vision-button-secondary w-full justify-start py-3"
          >
            <Icon size={18} aria-hidden="true" />
            <span className="flex-1 text-left">{title}</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        ))}
      </fieldset>

      <section id="support-guide" aria-labelledby="guide-title" className="vision-panel rounded-2xl p-6 sm:p-8">
        <div aria-live="polite">
          <h2 id="guide-title" className="text-2xl font-semibold text-white">{topic.heading}</h2>
          <ol className="mt-5 list-decimal space-y-3 pl-5 text-base leading-6 text-soft marker:font-semibold marker:text-lilac">
            {topic.steps.map((step) => <li key={step} className="pl-1">{step}</li>)}
          </ol>
        </div>
        <div className="mt-7 border-t border-line pt-5">
          <a href={supportUrl} className="vision-button vision-button-primary">
            <MessageCircle size={18} aria-hidden="true" /> Get help on WhatsApp
          </a>
          <p className="mt-3 text-sm leading-5 text-soft">+91 97836 52131 · Keep passwords and verification codes private.</p>
        </div>
      </section>
    </div>
  )
}
