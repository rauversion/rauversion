import React from "react"
import { Link, useNavigate } from "react-router-dom"
import { post } from "@rails/request.js"

export default function KmaArtistApplicationForm() {
  const navigate = useNavigate()
  const [form, setForm] = React.useState({
    artist_name: "",
    contact_name: "",
    email: "",
    country: "",
    biography: "",
    rights_declaration: "",
    music_links_text: ""
  })
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState("")
  const [success, setSuccess] = React.useState("")

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError("")
    setSuccess("")
    try {
      const musicLinks = form.music_links_text.split(/\s+/).map((link) => link.trim()).filter(Boolean)
      const response = await post("/artist-applications", {
        responseKind: "json",
        body: JSON.stringify({
          artist_application: {
            artist_name: form.artist_name,
            contact_name: form.contact_name,
            email: form.email,
            country: form.country,
            biography: form.biography,
            rights_declaration: form.rights_declaration,
            music_links: musicLinks
          }
        })
      })
      const result = await response.json
      if (!response.ok) throw new Error(result.error || Object.values(result.errors || {}).flat().join(", ") || "Your application could not be submitted.")
      setSuccess(result.message || "Your application has been received for editorial review.")
      setForm({ artist_name: "", contact_name: "", email: "", country: "", biography: "", rights_declaration: "", music_links_text: "" })
    } catch (err) {
      setError(err.message || "Your application could not be submitted.")
    } finally {
      setSubmitting(false)
    }
  }

  const fields = [
    ["artist_name", "Artist or project name", "text"],
    ["contact_name", "Your name", "text"],
    ["email", "Contact email", "email"],
    ["country", "Country", "text"]
  ]

  return (
    <main className="min-h-screen bg-[#faf8f3] text-[#0a0a08]">
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 lg:py-16">
        <Link to="/artists" className="text-xs uppercase tracking-[0.2em] text-[#9a7938]">← KMA Artist Catalogue</Link>
        <div className="mt-10 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#9a7938]">Artist submissions</p>
            <h1 className="mt-4 font-serif text-5xl leading-tight">Apply to be part of the catalogue.</h1>
            <p className="mt-6 text-sm leading-7 text-[#625d53]">KMA reviews every submission. Applying does not automatically create a public profile, approve a release, or transfer any rights. We will contact you after editorial review.</p>
            <p className="mt-6 border-l border-[#c9b88f] pl-4 text-sm leading-6 text-[#777064]">There is no payment to apply and no guarantee of acceptance. We are building a considered East African music record, not an open upload directory.</p>
          </div>
          <form onSubmit={submit} className="space-y-5 border border-[#d9d3c6] p-6 sm:p-8">
            {fields.map(([key, label, type]) => (
              <label key={key} className="block text-xs uppercase tracking-wider text-[#6a655a]">
                {label}
                <input required type={type} value={form[key]} onChange={(event) => update(key, event.target.value)} className="mt-2 w-full border border-[#d9d3c6] bg-transparent px-4 py-3 text-sm normal-case tracking-normal text-[#0a0a08] outline-none focus:border-[#9a7938]" />
              </label>
            ))}
            <label className="block text-xs uppercase tracking-wider text-[#6a655a]">
              Artist biography
              <textarea required rows={5} value={form.biography} onChange={(event) => update("biography", event.target.value)} className="mt-2 w-full border border-[#d9d3c6] bg-transparent px-4 py-3 text-sm normal-case tracking-normal text-[#0a0a08] outline-none focus:border-[#9a7938]" />
            </label>
            <label className="block text-xs uppercase tracking-wider text-[#6a655a]">
              Music links (paste one or more URLs)
              <textarea required rows={3} value={form.music_links_text} onChange={(event) => update("music_links_text", event.target.value)} placeholder="https://…" className="mt-2 w-full border border-[#d9d3c6] bg-transparent px-4 py-3 text-sm normal-case tracking-normal text-[#0a0a08] outline-none focus:border-[#9a7938]" />
            </label>
            <label className="block text-xs uppercase tracking-wider text-[#6a655a]">
              Rights declaration
              <textarea required rows={4} value={form.rights_declaration} onChange={(event) => update("rights_declaration", event.target.value)} placeholder="Explain your relationship to the recordings and the rights you control or are authorised to submit." className="mt-2 w-full border border-[#d9d3c6] bg-transparent px-4 py-3 text-sm normal-case tracking-normal text-[#0a0a08] outline-none focus:border-[#9a7938]" />
            </label>
            {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
            {success && <p role="status" className="border border-[#c9b88f] p-4 text-sm text-[#5e5a50]">{success}</p>}
            <button disabled={submitting} className="bg-[#0a0a08] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#faf8f3] disabled:opacity-50">{submitting ? "Submitting…" : "Submit for editorial review"}</button>
          </form>
        </div>
      </div>
    </main>
  )
}
