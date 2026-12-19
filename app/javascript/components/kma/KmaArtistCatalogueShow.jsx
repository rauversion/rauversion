import React from "react"
import { Link, useParams } from "react-router-dom"
import { get, post } from "@rails/request.js"

export default function KmaArtistCatalogueShow() {
  const { slug } = useParams()
  const [data, setData] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")
  const [claim, setClaim] = React.useState({ claimant_name: "", email: "", relationship: "", authority_statement: "" })
  const [submitting, setSubmitting] = React.useState(false)
  const [claimMessage, setClaimMessage] = React.useState("")

  React.useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const response = await get(`/catalogue/artists/${encodeURIComponent(slug)}.json`, { responseKind: "json" })
        if (!response.ok) throw new Error("This artist profile could not be found.")
        const result = await response.json
        if (!cancelled) setData(result)
      } catch (err) {
        if (!cancelled) setError(err.message || "Something went wrong.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [slug])

  const submitClaim = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setClaimMessage("")
    try {
      const response = await post("/legacy-artist-claims", {
        responseKind: "json",
        body: JSON.stringify({ artist_slug: slug, claim })
      })
      const result = await response.json
      if (!response.ok) throw new Error(result.error || Object.values(result.errors || {}).flat().join(", ") || "The claim could not be submitted.")
      setClaimMessage(result.message || "Your claim has been received.")
      setClaim({ claimant_name: "", email: "", relationship: "", authority_statement: "" })
    } catch (err) {
      setClaimMessage(err.message || "The claim could not be submitted.")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <main className="min-h-screen bg-[#faf8f3] px-6 py-16 text-[#0a0a08]">Loading artist record…</main>
  if (error || !data) return <main className="min-h-screen bg-[#faf8f3] px-6 py-16 text-[#0a0a08]"><p>{error || "Artist not found."}</p><Link className="mt-6 inline-block text-[#9a7938]" to="/catalogue/artists">← Back to catalogue</Link></main>

  const artist = data.artist
  return (
    <main className="min-h-screen bg-[#faf8f3] text-[#0a0a08]">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
        <Link to="/catalogue/artists" className="text-xs uppercase tracking-[0.2em] text-[#9a7938]">← KMA Artist Catalogue</Link>
        <header className="mt-10 grid gap-10 border-b border-[#d9d3c6] pb-12 lg:grid-cols-[1fr_280px]">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[#9a7938]">{artist.catalogue_tier} · {artist.life_status}</p>
            <h1 className="mt-4 max-w-4xl font-serif text-5xl leading-[1.05] sm:text-7xl">{artist.display_name}</h1>
            <p className="mt-5 text-sm uppercase tracking-wider text-[#6a655a]">{[artist.region, artist.country].filter(Boolean).join(" · ")}</p>
            {artist.biography && <div className="mt-9 max-w-3xl whitespace-pre-line text-base leading-8 text-[#4f4b43]">{artist.biography}</div>}
          </div>
          <aside className="border-l border-[#c9b88f] pl-6 text-sm leading-6 text-[#6a655a]">
            <p className="font-semibold uppercase tracking-[0.18em] text-[#9a7938]">KMA Editorial Record</p>
            <p className="mt-4">This profile documents an artist's place in East African music history. A profile claim does not automatically transfer ownership of recordings, compositions, photographs, or other rights.</p>
          </aside>
        </header>

        <section className="py-12">
          <div className="flex items-end justify-between border-b border-[#d9d3c6] pb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#9a7938]">Documented catalogue</p>
              <h2 className="mt-2 font-serif text-3xl">Recordings</h2>
            </div>
            <span className="text-xs text-[#777064]">{data.tracks.length} available</span>
          </div>
          {data.tracks.length === 0 ? (
            <p className="py-8 text-sm leading-6 text-[#6a655a]">No recordings are currently available on this profile. KMA publishes audio only when the necessary rights and permissions have been established.</p>
          ) : (
            <div className="mt-6 divide-y divide-[#d9d3c6]">
              {data.tracks.map((track) => (
                <Link key={track.id} to={`/tracks/${track.slug}`} className="group flex items-center gap-4 py-4">
                  {track.cover_url ? <img src={track.cover_url} alt="" className="h-16 w-16 object-cover" /> : <div className="h-16 w-16 bg-[#e8e2d6]" />}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif text-xl">{track.title}</h3>
                    <p className="mt-1 text-xs text-[#777064]">{track.genre || "Recording"}{track.role ? ` · ${track.role.replaceAll("_", " ")}` : ""}</p>
                  </div>
                  <span className="text-sm text-[#9a7938] transition group-hover:translate-x-1">Listen ↗</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {artist.claimable && (
          <section className="border-t border-[#d9d3c6] py-12">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#9a7938]">Family & estate representatives</p>
                <h2 className="mt-3 font-serif text-3xl">Claim this artist profile</h2>
                <p className="mt-4 text-sm leading-6 text-[#6a655a]">If you are authorised to represent this artist or their estate, submit a claim. KMA will verify your identity and authority before granting profile access.</p>
              </div>
              <form onSubmit={submitClaim} className="space-y-4">
                {[
                  ["claimant_name", "Your full name", "text"],
                  ["email", "Email address", "email"],
                  ["relationship", "Your relationship to the artist", "text"]
                ].map(([key, label, type]) => (
                  <label key={key} className="block text-xs uppercase tracking-wider text-[#6a655a]">
                    {label}
                    <input required type={type} value={claim[key]} onChange={(event) => setClaim((current) => ({ ...current, [key]: event.target.value }))} className="mt-2 w-full border border-[#d9d3c6] bg-transparent px-4 py-3 text-sm normal-case tracking-normal text-[#0a0a08] outline-none focus:border-[#9a7938]" />
                  </label>
                ))}
                <label className="block text-xs uppercase tracking-wider text-[#6a655a]">
                  Explain your authority to represent the artist or estate
                  <textarea required rows={5} value={claim.authority_statement} onChange={(event) => setClaim((current) => ({ ...current, authority_statement: event.target.value }))} className="mt-2 w-full border border-[#d9d3c6] bg-transparent px-4 py-3 text-sm normal-case tracking-normal text-[#0a0a08] outline-none focus:border-[#9a7938]" />
                </label>
                <button disabled={submitting} className="bg-[#0a0a08] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#faf8f3] disabled:opacity-50">{submitting ? "Submitting…" : "Submit profile claim"}</button>
                {claimMessage && <p role="status" className="text-sm text-[#6a655a]">{claimMessage}</p>}
              </form>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
