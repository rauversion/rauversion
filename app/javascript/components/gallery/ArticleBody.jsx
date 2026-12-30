import React, { useState } from "react"
import { get } from "@rails/request.js"
import { useQuery } from "@tanstack/react-query"
import { ArrowUpRight, ImageOff } from "lucide-react"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { Record } from "./RecordCollection"
import { GalleryError, TrackItems, t } from "./TrackGallery"

function webUrl(value) {
  if (typeof value !== "string" || !value.trim()) return
  try {
    const url = new URL(value, window.location.origin)
    if (["https:", "http:"].includes(url.protocol)) return url.href
  } catch {
    return
  }
}

function InlineText({ node }) {
  return (node.marks || []).reduce((text, { type, attrs }) => {
    switch (type) {
      case "strong": case "bold": return <strong>{text}</strong>
      case "italic": case "em": return <em>{text}</em>
      case "underline": return <u>{text}</u>
      case "strike": return <s>{text}</s>
      case "code": return <code>{text}</code>
      case "highlight": return <mark>{text}</mark>
      case "textStyle": return <span style={{ color: attrs?.color }}>{text}</span>
      case "link": {
        const href = /^mailto:|^tel:/.test(attrs?.href) ? attrs.href : webUrl(attrs?.href)
        return href ? <a href={href} className={node.text === "#" ? "ml-2 first:ml-0" : undefined}
          target={attrs.target} rel="noopener noreferrer">{text}</a> : text
      }
      default: return text
    }
  }, node.text)
}

function Photo({ src, alt, children, scrolling = false }) {
  const [failed, setFailed] = useState(false)
  const label = alt || t("magazine.zoom")
  if (scrolling && (failed || !src)) return null

  return (
    <figure className={cn("not-prose my-7", scrolling && "gallery-photo sticky top-0 m-0 overflow-hidden motion-reduce:static")}>
      {failed || !src ? (
        <div className="flex items-center gap-2 border-y py-3 text-sm text-muted-foreground">
          <ImageOff size={16} />{alt || t("magazine.missing_image")}
        </div>
      ) : (
        <Dialog>
          <DialogTrigger aria-label={label} className="block w-full cursor-zoom-in">
            <img src={src} alt={alt || ""} loading="lazy" onError={() => setFailed(true)}
              className={cn("mx-auto max-h-[85svh] object-contain", scrolling && "h-[80svh] w-full object-cover")} />
          </DialogTrigger>
          <DialogContent aria-describedby={undefined} className="max-w-[96vw] border-none bg-transparent p-0 shadow-none [&>button]:bg-background [&>button]:p-2">
            <DialogTitle className="sr-only">{label}</DialogTitle>
            <img src={src} alt={alt || ""} className="mx-auto max-h-[92svh] cursor-default object-contain" />
          </DialogContent>
        </Dialog>
      )}
      {children && <figcaption className="mt-2 text-sm text-muted-foreground">{children}</figcaption>}
    </figure>
  )
}

function ArticlePlaylist({ id }) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["article-playlist", window.ENV.TENANT_ID, id],
    queryFn: async ({ signal }) => {
      const response = await get("/playlists/" + encodeURIComponent(id) + ".json", { responseKind: "json", signal })
      if (!response.ok) throw new Error("Unable to load playlist")
      return (await response.json).playlist
    },
    retry: false,
    gcTime: 0,
  })
  if (isPending) return <Skeleton className="h-32" />
  if (isError) return <GalleryError retry={() => refetch()} />

  return (
    <section className="not-prose my-8 border-b" aria-label={data.title}>
      <Record item={data} list />
      <div className="max-h-96 overflow-y-auto">
        <TrackItems tracks={data.tracks} view="list" />
      </div>
    </section>
  )
}

function ArticleEmbed({ attrs }) {
  const data = attrs.embed_data || {}
  const url = webUrl(data.url || attrs.provisory_text || attrs.url)
  const title = data.title || url
  // Read only the frame URL from saved oEmbed markup. Never mount provider HTML.
  const template = document.createElement("template")
  template.innerHTML = data.media?.html || data.html || ""
  const frame = template.content.querySelector("iframe")
  const src = webUrl(frame?.getAttribute("src"))
  if (!src && !url) return null
  // These third-party players need access to storage on their own origins.
  const player = src && new URL(src)
  const audio = ["bandcamp.com", "w.soundcloud.com", "open.spotify.com"].includes(player?.hostname)
  const height = audio && Number(frame.getAttribute("height"))
  const externalPlayer = player && player.protocol === "https:" && player.origin !== window.location.origin &&
    ["bandcamp.com", "w.soundcloud.com", "open.spotify.com", "www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"].includes(player.hostname)
  return (
    <figure className="not-prose my-8">
      {src && <iframe src={src} title={title || t("magazine.embed")} loading="lazy" allowFullScreen
        sandbox={externalPlayer ? "allow-scripts allow-popups allow-presentation allow-same-origin" : "allow-scripts allow-popups allow-presentation"}
        height={height > 0 ? Math.min(height, 640) : undefined}
        className={cn("w-full border-0 bg-muted", !height && "aspect-video")} />}
      {url && <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 border-b py-4 font-medium tracking-tight hover:underline">
        {title}<ArrowUpRight className="size-5 shrink-0 text-primary dark:text-ring" />
      </a>}
      {data.description && <figcaption className="mt-2 text-base text-muted-foreground">{data.description}</figcaption>}
    </figure>
  )
}

// Render the saved Dante document directly so reading never mounts editor controls.
function Block({ node }) {
  const { type, content, attrs = {} } = node
  const children = content?.length ? content.map((child, index) => <Block key={index} node={child} />) : null
  switch (type) {
    case "text": return <InlineText node={node} />
    case "paragraph": return children && <p style={{ textAlign: attrs.textAlign }}>{children}</p>
    case "heading": {
      if (!children) return null
      const Heading = "h" + Math.max(2, Math.min(6, Number(attrs.level) || 2))
      return <Heading style={{ textAlign: attrs.textAlign }}>{children}</Heading>
    }
    case "hardBreak": return <br />
    case "horizontalRule": case "DividerBlock": return <hr />
    case "blockquote": return <blockquote>{children}</blockquote>
    case "bulletList": return <ul>{children}</ul>
    case "orderedList": return <ol start={attrs.start}>{children}</ol>
    case "listItem": return <li>{children}</li>
    case "CodeBlock": case "codeBlock": return <pre><code>{children || attrs.code}</code></pre>
    case "ImageBlock": case "GiphyBlock": case "image":
      return <Photo src={webUrl(attrs.url || attrs.src)} alt={attrs.alt}>{children || attrs.caption}</Photo>
    case "ScrollGalleryBlock":
      return <div className="not-prose my-8 empty:hidden">
        {[attrs.url1, attrs.url2].map((url, i) => <Photo key={i} src={webUrl(url)} scrolling />)}
      </div>
    case "playlist-block": case "PlaylistBlock": return attrs.playlistId ? <ArticlePlaylist id={attrs.playlistId} /> : null
    case "VideoBlock": case "EmbedBlock": return <ArticleEmbed attrs={attrs} />
    case "AudioRecorderBlock": return <audio controls preload="none" src={webUrl(attrs.url)} />
    case "VideoRecorderBlock": return <video controls preload="none" src={webUrl(attrs.url)} />
    case "FileBlock": return <a href={webUrl(attrs.url)}>{attrs.name || attrs.url}</a>
    default: return children
  }
}

export default function ArticleBody({ article }) {
  return (
    <div className="gallery-story border-t">
      <div aria-hidden className="gallery-reading-progress sticky top-0 z-20 h-1 origin-left bg-primary" />
      <div id={"article-" + article.id} className={cn(
        "prose prose-neutral mx-auto max-w-[46rem] px-5 py-8 text-[1.125rem] leading-[1.65] tracking-[-.01em] text-foreground [overflow-wrap:anywhere] sm:py-12 lg:text-xl dark:prose-invert",
        "prose-headings:font-semibold prose-headings:leading-tight prose-headings:tracking-[-.045em] prose-a:decoration-primary prose-a:underline-offset-4 prose-blockquote:border-primary prose-li:marker:text-primary",
      )}>
        <Block node={article.body} />
      </div>
    </div>
  )
}
