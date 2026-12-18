"use client"

import Link from "next/link"
import { useEffect, useState, type FormEvent } from "react"
import { ArrowLeft, LockKeyhole, LogOut, Play, Plus, Search, Users } from "lucide-react"

interface Subscriber {
  id: string
  mobile: string
  service: string
  subscriptionDate: string
  validity: string
  expiryDate: string
  isBlocked: boolean
}

interface AdminData {
  customers: Subscriber[]
  settings: { companyName: string; supportEmail?: string }
}

interface Activity {
  id: string
  occurred_at: string
  entity: "subscriber" | "settings"
  action: "insert" | "update" | "delete"
}

const activityLabels = { insert: "Added", update: "Updated", delete: "Deleted" }

interface ApiResponse {
  activity?: Activity[]
  ok: boolean
  message?: string
  data?: AdminData
}

async function request(path: string, method = "GET", body?: unknown, signal?: AbortSignal) {
  const response = await fetch(`/api/admin/${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal,
  })
  const result: ApiResponse = await response.json()
  return { response, result }
}

const statusStyle = {
  Active: "bg-emerald-400/10 text-emerald-300",
  Expired: "bg-amber-400/10 text-amber-200",
  Blocked: "bg-rose-400/10 text-rose-300",
}

function subscriberStatus(customer: Subscriber) {
  if (customer.isBlocked) return "Blocked"
  const today = new Date().toISOString().slice(0, 10)
  return customer.expiryDate && customer.expiryDate < today ? "Expired" : "Active"
}

function formatExpiry(date: string | null) {
  if (!date) return "—"
  const timestamp = Date.parse(date)
  if (Number.isNaN(timestamp)) return date
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(timestamp)
}

export default function AdminPage() {
  const [session, setSession] = useState<"checking" | "signed-out" | "signed-in">("checking")
  const [data, setData] = useState<AdminData | null>(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [importFeedback, setImportFeedback] = useState(false)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState("")
  const [editor, setEditor] = useState<Subscriber | "new" | null>(null)
  const [tab, setTab] = useState<"subscribers" | "settings" | "activity">("subscribers")
  const [activity, setActivity] = useState<Activity[] | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Subscriber | null>(null)

  async function refresh(signal?: AbortSignal) {
    const { response, result } = await request("data", "GET", undefined, signal)
    if (response.status === 401) {
      setSession("signed-out")
      setData(null)
      setEditor(null)
      setDeleteTarget(null)
      return
    }
    setSession("signed-in")
    if (!response.ok || !result.data) throw new Error(result.message || "Could not load subscriber data.")
    setData(result.data)
  }

  useEffect(() => {
    const controller = new AbortController()
    refresh(controller.signal).catch((failure: unknown) => {
      if (!controller.signal.aborted) {
        setSession((current) => current === "checking" ? "signed-out" : current)
        setError(failure instanceof Error ? failure.message : "Could not connect to the admin API.")
      }
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const heading = editor ? "subscriber-editor" : deleteTarget ? "delete-subscriber" : undefined
    if (heading) document.getElementById(heading)?.focus()
  }, [editor, deleteTarget])

  async function perform(action: () => Promise<void>, fromImport = false) {
    setImportFeedback(fromImport)
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await action()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The request could not be completed.")
    } finally {
      setBusy(false)
    }
  }

  function openActivity() {
    setTab("activity")
    setActivity(null)
    void perform(async () => {
      const { response, result } = await request("activity")
      if (response.status === 401) {
        await refresh()
        return
      }
      if (!response.ok || !result.activity) throw new Error(result.message || "Could not load activity.")
      setActivity(result.activity)
    })
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    void perform(async () => {
      const { response, result } = await request("login", "POST", { password: fields.get("password") })
      if (!response.ok || !result.ok) throw new Error(result.message || "Could not sign in.")
      await refresh()
    })
  }

  function signOut() {
    void perform(async () => {
      const { response, result } = await request("logout", "POST")
      if (!response.ok || !result.ok) throw new Error(result.message || "Could not sign out.")
      setSession("signed-out")
      setData(null)
      setEditor(null)
      setDeleteTarget(null)
      setSearch("")
      setTab("subscribers")
    })
  }

  function saveSubscriber(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const id = editor && editor !== "new" ? editor.id : undefined
    const subscriber = {
      id,
      mobile: fields.get("mobile"),
      service: fields.get("service"),
      subscriptionDate: fields.get("subscriptionDate"),
      validity: fields.get("validity"),
      expiryDate: fields.get("expiryDate"),
      isBlocked: fields.has("isBlocked"),
    }
    void perform(async () => {
      const { response, result } = await request("customer", "POST", subscriber)
      if (!response.ok || !result.ok) throw new Error(result.message || "Could not save the subscriber.")
      setEditor(null)
      setNotice("Subscriber saved.")
      await refresh()
    })
  }

  function deleteSubscriber() {
    if (!deleteTarget) return
    void perform(async () => {
      const { response, result } = await request(`customer?id=${encodeURIComponent(deleteTarget.id)}`, "DELETE")
      if (!response.ok || !result.ok) throw new Error(result.message || "Could not delete the subscriber.")
      setDeleteTarget(null)
      if (editor && editor !== "new" && editor.id === deleteTarget.id) setEditor(null)
      setNotice("Subscriber deleted.")
      await refresh()
    })
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const settings = { companyName: fields.get("companyName"), supportEmail: fields.get("supportEmail") }
    void perform(async () => {
      const { response, result } = await request("settings", "POST", settings)
      if (!response.ok || !result.ok) throw new Error(result.message || "Could not save settings.")
      setNotice("Settings saved.")
      await refresh()
    })
  }

  function importSubscribers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const file = new FormData(form).get("subscriberFile")
    if (!(file instanceof File) || !file.size) return
    void perform(async () => {
      let rows: unknown
      try {
        rows = JSON.parse(await file.text())
      } catch {
        throw new Error("Upload a valid JSON file.")
      }
      if (!Array.isArray(rows) || !rows.length) throw new Error("The JSON file must contain a subscriber list.")
      if (rows.length > 500) throw new Error("The JSON file can contain up to 500 subscriber records.")
      const { response, result } = await request("bulk-import", "POST", { rows })
      if (!response.ok || !result.ok) throw new Error(result.message || "Could not import subscribers.")
      form.reset()
      setNotice(result.message || "Subscribers imported.")
      await refresh()
    }, true)
  }

  function exportSubscribers() {
    if (!data) return
    const rows = data.customers.map(({ mobile, service, subscriptionDate, validity, expiryDate, isBlocked }) => ({
      mobile, service, subscriptionDate, validity, expiryDate, isBlocked,
    }))
    const file = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(file)
    const link = document.createElement("a")
    link.href = url
    link.download = `vision-flix-subscribers-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const customers = data?.customers ?? []
  const filter = search.trim().toLowerCase()
  const matchingCustomers = customers.filter((customer) =>
    customer.mobile.includes(filter) || customer.service.toLowerCase().includes(filter)
  )
  const selected = editor === "new" ? null : editor
  const counts = Object.keys(statusStyle) as Array<keyof typeof statusStyle>

  return (
    <div className="vision-shell min-h-screen">
      <header className="border-b border-line/75">
        <nav aria-label="Admin navigation" className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
          <Link href="/" className="vision-brand">
            <span className="vision-mark" aria-hidden="true"><Play size={15} fill="currentColor" /></span>
            {data?.settings.companyName || "VisionFlix"}
          </Link>
          {session === "signed-in" && (
            <button type="button" className="vision-button vision-button-secondary" disabled={busy} onClick={signOut}>
              <LogOut size={16} aria-hidden="true" /> Sign out
            </button>
          )}
        </nav>
      </header>

      {session === "checking" && <p className="mx-auto max-w-6xl px-5 py-12 text-soft sm:px-8" role="status">Checking your session…</p>}

      {session === "signed-out" && (
        <main className="mx-auto max-w-md px-5 py-16 sm:py-24">
          <Link href="/" className="mb-5 inline-flex items-center gap-2 text-sm text-soft hover:text-white">
            <ArrowLeft size={16} aria-hidden="true" /> Back to device support
          </Link>
          <section className="vision-panel rounded-2xl p-6 sm:p-8">
            <span className="vision-mark size-11" aria-hidden="true"><LockKeyhole size={21} /></span>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white">Admin sign-in</h1>
            <form className="mt-6 grid gap-4" onSubmit={signIn}>
              <label className="vision-field">
                Admin password
                <input className="vision-input" type="password" name="password" autoComplete="current-password" required />
              </label>
              {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
              <button className="vision-button vision-button-primary" type="submit" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </section>
        </main>
      )}

      {session === "signed-in" && (
        <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <h1 className="text-4xl font-semibold tracking-tight text-white">Admin console</h1>
          <div className="mt-6 flex gap-2">
            <button type="button" className="vision-button vision-button-secondary" aria-pressed={tab === "subscribers"} onClick={() => setTab("subscribers")}>Subscribers</button>
            <button type="button" className="vision-button vision-button-secondary" aria-pressed={tab === "activity"} disabled={busy} onClick={openActivity}>Activity log</button>
            <button type="button" className="vision-button vision-button-secondary" aria-pressed={tab === "settings"} onClick={() => setTab("settings")}>Settings</button>
          </div>

          {error && !importFeedback && <p role="alert" className="mt-5 rounded-lg border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</p>}
          {notice && !importFeedback && <p role="status" className="mt-5 text-sm text-emerald-300">{notice}</p>}
          {!data && (
            <button className="vision-button vision-button-secondary mt-5" type="button" disabled={busy} onClick={() => void perform(() => refresh())}>
              Retry loading data
            </button>
          )}

          {data && tab === "subscribers" && (
            <>
              <dl className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="vision-panel rounded-xl p-4">
                  <dt className="text-sm text-soft">Total</dt>
                  <dd className="mt-1 text-2xl font-semibold text-white">{customers.length}</dd>
                </div>
                {counts.map((status) => (
                  <div key={status} className="vision-panel rounded-xl p-4">
                    <dt className="text-sm text-soft">{status}</dt>
                    <dd className="mt-1 text-2xl font-semibold text-white">{customers.filter((customer) => subscriberStatus(customer) === status).length}</dd>
                  </div>
                ))}
              </dl>

              {editor && (
                <section className="vision-panel mt-5 rounded-xl p-5" aria-labelledby="subscriber-editor">
                  <h2 id="subscriber-editor" tabIndex={-1} className="text-lg font-semibold text-white">{selected ? "Edit subscriber" : "Add subscriber"}</h2>
                  <form key={selected?.id || "new"} className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={saveSubscriber}>
                    <label className="vision-field">
                      Mobile
                      <input className="vision-input" name="mobile" type="tel" inputMode="numeric" defaultValue={selected?.mobile} pattern="[+]?[0-9]{7,15}" title="Enter 7 to 15 digits with an optional leading plus sign" required />
                    </label>
                    <label className="vision-field">
                      Service
                      <input className="vision-input" name="service" defaultValue={selected?.service ?? "Netflix"} maxLength={80} required />
                    </label>
                    <label className="vision-field">
                      Subscription date
                      <input className="vision-input" name="subscriptionDate" type="date" defaultValue={selected?.subscriptionDate || new Date().toISOString().slice(0, 10)} required />
                    </label>
                    <label className="vision-field">
                      Validity label
                      <input className="vision-input" name="validity" defaultValue={selected?.validity ?? "Custom"} maxLength={40} required />
                    </label>
                    <label className="vision-field">
                      Expiry date
                      <input className="vision-input" name="expiryDate" type="date" defaultValue={selected?.expiryDate ?? ""} required />
                      <span className="text-xs font-normal">Use the subscription date or a later date.</span>
                    </label>
                    <label className="flex items-center gap-2 self-center text-sm font-medium text-soft">
                      <input className="vision-input" name="isBlocked" type="checkbox" defaultChecked={selected?.isBlocked} />
                      Blocked
                    </label>
                    <div className="flex flex-wrap gap-2 sm:col-span-2">
                      <button type="submit" className="vision-button vision-button-primary" disabled={busy}>Save subscriber</button>
                      <button type="button" className="vision-button vision-button-secondary" disabled={busy} onClick={() => setEditor(null)}>Cancel</button>
                    </div>
                  </form>
                </section>
              )}

              {deleteTarget && (
                <section className="vision-panel mt-5 rounded-xl p-5" aria-labelledby="delete-subscriber">
                  <h2 id="delete-subscriber" tabIndex={-1} className="font-semibold text-white">Delete {deleteTarget.mobile}?</h2>
                  <p className="mt-1 text-sm text-soft">This permanently removes the subscriber record.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" className="vision-button bg-destructive text-white" disabled={busy} onClick={deleteSubscriber}>Delete subscriber</button>
                    <button type="button" className="vision-button vision-button-secondary" disabled={busy} onClick={() => setDeleteTarget(null)}>Cancel</button>
                  </div>
                </section>
              )}

              <section className="vision-panel mt-5 rounded-xl" aria-labelledby="subscribers">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:p-5">
                  <h2 id="subscribers" className="inline-flex items-center gap-2 font-semibold text-white"><Users size={18} aria-hidden="true" /> Subscribers</h2>
                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-3.5 text-soft" size={16} aria-hidden="true" />
                      <input type="search" aria-label="Search subscribers" placeholder="Search mobile or service" value={search} onChange={(event) => setSearch(event.target.value)} className="vision-input min-w-42 pl-9" />
                    </div>
                    <button type="button" className="vision-button vision-button-primary" disabled={busy} onClick={() => { setDeleteTarget(null); setEditor("new") }}>
                      <Plus size={16} aria-hidden="true" /> Add subscriber
                    </button>
                  </div>
                </div>

                {matchingCustomers.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full whitespace-nowrap text-left text-sm">
                      <thead className="bg-night/45 text-soft">
                        <tr>
                          <th scope="col" className="px-5 py-3 font-medium">Mobile</th>
                          <th scope="col" className="px-5 py-3 font-medium">Service</th>
                          <th scope="col" className="px-5 py-3 font-medium">Expires</th>
                          <th scope="col" className="px-5 py-3 font-medium">Status</th>
                          <th scope="col" className="px-5 py-3 font-medium"><span className="sr-only">Actions</span></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {matchingCustomers.map((customer) => {
                          const status = subscriberStatus(customer)
                          return (
                            <tr key={customer.id}>
                              <th scope="row" className="px-5 py-3 font-medium tabular-nums text-white">{customer.mobile}</th>
                              <td className="px-5 py-3 text-soft">{customer.service}</td>
                              <td className="px-5 py-3 text-soft">{formatExpiry(customer.expiryDate)}</td>
                              <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle[status]}`}>{status}</span></td>
                              <td className="space-x-3 px-5 py-3 text-right">
                                <button type="button" aria-label={`Edit ${customer.mobile}`} className="cursor-pointer text-lilac hover:underline" disabled={busy} onClick={() => { setDeleteTarget(null); setEditor(customer) }}>Edit</button>
                                <button type="button" aria-label={`Delete ${customer.mobile}`} className="cursor-pointer text-rose-300 hover:underline" disabled={busy} onClick={() => { setEditor(null); setDeleteTarget(customer) }}>Delete</button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="px-5 py-9 text-sm text-soft">{customers.length ? "No subscribers match your search." : "Add a subscriber to get started."}</p>
                )}
              </section>

              <details className="vision-panel mt-5 rounded-xl p-5">
                <summary className="cursor-pointer font-semibold text-white">Import or export subscribers</summary>
                <p className="mb-4 mt-3 text-sm text-soft">Import up to 500 subscribers per JSON file. Matching mobile numbers are updated and new ones are added.</p>
                <form className="flex flex-wrap items-end gap-2" onSubmit={importSubscribers}>
                  <label className="vision-field">
                    Subscriber JSON file
                    <input className="vision-input" name="subscriberFile" type="file" accept=".json,application/json" required />
                  </label>
                  <button type="submit" className="vision-button vision-button-primary" disabled={busy}>Import</button>
                  <button type="button" className="vision-button vision-button-secondary" disabled={busy || !customers.length} onClick={exportSubscribers}>Download JSON</button>
                </form>
                {importFeedback && error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
                {importFeedback && notice && <p role="status" className="mt-3 text-sm text-emerald-300">{notice}</p>}
              </details>
            </>
          )}

          {data && tab === "activity" && (
            <section className="vision-panel mt-6 rounded-xl p-5" aria-labelledby="activity">
              <h2 id="activity" className="text-lg font-semibold text-white">Activity log</h2>
              {activity && activity.length > 0 ? (
                <ul className="mt-3 divide-y divide-line">
                  {activity.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <span className="text-white">{activityLabels[entry.action]} {entry.entity}</span>
                      <time className="text-soft" dateTime={entry.occurred_at}>{new Date(entry.occurred_at).toLocaleString()}</time>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-soft" role="status">
                  {busy ? "Loading activity…" : activity ? "No activity yet." : "Activity could not be loaded."}
                </p>
              )}
            </section>
          )}

          {data && tab === "settings" && (
            <section className="vision-panel mt-6 max-w-lg rounded-xl p-5" aria-labelledby="settings">
              <h2 className="text-lg font-semibold text-white" id="settings">Settings</h2>
              <form key={JSON.stringify(data.settings)} className="mt-4 grid gap-4" onSubmit={saveSettings}>
                <label className="vision-field">
                  Company name
                  <input className="vision-input" name="companyName" defaultValue={data.settings.companyName} maxLength={100} required />
                </label>
                <label className="vision-field">
                  Support email
                  <input className="vision-input" name="supportEmail" type="email" defaultValue={data.settings.supportEmail ?? ""} maxLength={254} />
                </label>
                <button type="submit" className="vision-button vision-button-primary justify-self-start" disabled={busy}>Save settings</button>
              </form>
            </section>
          )}
        </main>
      )}
    </div>
  )
}
