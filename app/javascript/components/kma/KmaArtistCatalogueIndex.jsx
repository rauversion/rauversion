import React from "react"
import { Link } from "react-router-dom"
import { get } from "@rails/request.js"

export default function KmaArtistCatalogueIndex() {
  const [artists, setArtists] = React.useState([])
  const [query, setQuery] = React.useState("")
  const [tier, setTier] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")

  React.useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError("")
      try {
        const params = new URLSearchParams()
        if (query.trim()) params.set("q", query.trim())
        if (tier) params.set("tier", tier)
        const response = await get(`/catalogue/artists.json?${params.toString()}`, { responseKind: "json" })
        if (!response.ok) throw new Error("The KMA catalogue could not be loaded.")
        const data = await response.json
        if (!cancelled) setArtists(data.artists || [])
      } catch (err) {
        if (!cancelled) setError(err.message || "Something went wrong.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [query, tier])

  return (
    <main className="min-h-screen bg-[#faf8f3] text-[#0a0a08]">
      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#9a7938]">Kulture Media Africa · Artist Catalogue</p>
        <div className="mt-5 grid gap-8 border-b border-[#d9d3c6] pb-10 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
          <div>
            <h1 className="max-w-4xl font-serif text-5xl leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">Preserve the past. Curate the present. Shape the future.</h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-[#5e5a50] sm:text-lg">An evolving record of East African music and the artists who shape it. Every profile is researched and curated by KMA.</p>
          </div>
          <div className="border-l border-[#c9b88f] pl-5 text-sm leading-6 text-[#6a655a]">
            This catalogue is intentionally curated. Artist profiles are editorial records, not open publishing accounts. Recordings appear only when cleared for publication.
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search artists or biographies"
            className="w-full border border-[#d9d3c6] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#9a7938] sm:max-w-md"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/artists/apply" className="mr-2 border border-[#9a7938] px-4 py-2 text-xs uppercase tracking-wider text-[#765a25] hover:bg-[#f1ecdf]">Apply as an artist</Link>
            {[["", "All artists"], ["heritage", "Heritage"], ["established", "Established"], ["emerging", "Emerging"]].map(([value, label]) => (
              <button
                key={value || "all"}
                type="button"
                onClick={() => setTier(value)}
                className={`border px-4 py-2 text-xs uppercase tracking-wider transition ${tier === value ? "border-[#0a0a08] bg-[#0a0a08] text-[#faf8f3]" : "border-[#d9d3c6] text-[#5e5a50] hover:border-[#9a7938]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mt-8 border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {loading && <p className="mt-12 text-sm text-[#777064]">Loading the catalogue…</p>}
        {!loading && !error && artists.length === 0 && <p className="mt-12 border-y border-[#d9d3c6] py-10 text-[#6a655a]">No artist profiles match this search yet. The catalogue grows through research and verification, not automatic uploads.</p>}

        <div className="mt-10 grid gap-px border border-[#d9d3c6] bg-[#d9d3c6] sm:grid-cols-2 lg:grid-cols-3">
          {artists.map((artist, index) => (
            <Link key={artist.id} to={`/artists/${artist.slug}`} className="group flex min-h-64 flex-col justify-between bg-[#faf8f3] p-6 transition hover:bg-white sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-3 text-[10px] uppercase tracking-[0.2em] text-[#9a7938]">
                  <span>{artist.catalogue_tier}</span>
                  <span>{artist.life_status === "deceased" ? "Heritage record" : artist.life_status === "living" ? "Living artist" : "Artist record"}</span>
                </div>
                <h2 className="mt-8 font-serif text-3xl leading-tight">{artist.display_name}</h2>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#6a655a]">{artist.biography || "A KMA-curated artist profile."}</p>
              </div>
              <div className="mt-8 flex items-center justify-between border-t border-[#e4dfd5] pt-4 text-xs uppercase tracking-wider text-[#6a655a]">
                <span>{[artist.region, artist.country].filter(Boolean).join(", ") || "East Africa"}</span>
                <span className="transition group-hover:translate-x-1 group-hover:text-[#9a7938]">Explore ↗</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
