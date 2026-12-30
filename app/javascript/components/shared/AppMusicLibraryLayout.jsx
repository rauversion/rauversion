import React, { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { PanelRightOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { cn } from "@/lib/utils"
import useAudioStore from "@/stores/audioStore"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import useTrackVideoSidebarStore from "@/stores/trackVideoSidebarStore"
import { MusicLibrarySidebar, MusicLibraryTrigger } from "./MusicLibrary"
import TrackVideoSidebar, { TrackVideoDrawer } from "./TrackVideoSidebar"

const dock = "sticky top-4 h-[calc(100svh-12rem)] min-h-64"
const handle = "mx-2 bg-transparent hover:bg-primary focus-visible:bg-primary data-[resize-handle-active]:bg-primary"
const defaultVideoSize = 29
// Leave room for the catalogue alongside the rail and a resizable track panel.
const desktop = window.matchMedia("(min-width: 1200px)")
function subscribeToDesktop(callback) {
  desktop.addEventListener("change", callback)
  return () => desktop.removeEventListener("change", callback)
}

// The resizable panels normally hide overflow. Clip instead so their sidebars
// can stick to the page while the main column scrolls.
function ResizableLibrary({ children }) {
  const panel = useRef(null)
  const [rail, setRail] = useState(true)

  return (
    <ResizablePanelGroup id="app-music-library-layout-group" direction="horizontal"
      autoSaveId="app-music-library-layout" className="h-auto! overflow-clip!">
      <ResizablePanel id="music-library-sidebar-panel" order={1} ref={panel}
        defaultSize={8} minSize={8} maxSize={40} onResize={size => setRail(size < 19)} className="overflow-clip!">
        <aside className={dock}>
          <MusicLibrarySidebar rail={rail} onExpand={() => panel.current?.resize(34)} onCollapse={() => panel.current?.resize(8)} />
        </aside>
      </ResizablePanel>
      <ResizableHandle id="music-library-main-handle" className={handle} />
      <ResizablePanel id="music-library-content-panel" order={2} defaultSize={92} minSize={60}>
        <div className="min-w-0 pb-28">{children}</div>
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}

export default function AppMusicLibraryLayout({ children, gallery = false, compact = false, mobile }) {
  const signedIn = useAuthStore(state => Boolean(state.currentUser))
  const wide = useSyncExternalStore(subscribeToDesktop, () => desktop.matches)
  const drawer = gallery ? !wide : mobile
  const trackId = useAudioStore(state => state.currentTrackMeta?.id)
  const playing = useAudioStore(state => state.isPlaying)
  const { isOpen, isExpanded, open, close } = useTrackVideoSidebarStore()
  const visible = Boolean(trackId && isOpen && !drawer)
  const expanded = visible && isExpanded
  const videoPanel = useRef(null)
  const lastSize = useRef(defaultVideoSize)

  useEffect(() => {
    if (!gallery && !mobile && playing && trackId) open()
  }, [gallery, mobile, playing, trackId, open])

  useEffect(() => {
    if (visible) videoPanel.current?.resize(lastSize.current)
    else videoPanel.current?.collapse()
  }, [visible])

  return (
    <div className="flex w-full items-stretch">
      {signedIn && gallery && !mobile && (
        <aside aria-label={I18n.t("music_library_layout.library_label")}
          className={cn(dock, "mt-4 hidden w-[68px] shrink-0 md:block lg:w-[76px]")}>
          <MusicLibrarySidebar rail />
        </aside>
      )}
      {trackId && !isOpen && !mobile && (
        <Button type="button" variant="ghost" size="icon" onClick={open}
          aria-label={I18n.t("music_library_layout.open_panel")} title={I18n.t("music_library_layout.open_panel")}
          aria-expanded={false}
          className="fixed right-0 top-1/2 z-30 h-12 w-8 -translate-y-1/2 rounded-l-full rounded-r-none bg-muted text-muted-foreground hover:bg-primary hover:text-primary-foreground">
          <PanelRightOpen />
        </Button>
      )}
      <ResizablePanelGroup id="app-track-shell-layout" direction="horizontal"
        className="relative h-auto! min-h-[calc(100svh-11rem)] min-w-0 flex-1 overflow-clip!">
        <ResizablePanel id="app-track-shell-main-panel" order={1} defaultSize={100} minSize={58} className="overflow-clip!">
          <div inert={expanded ? "" : undefined} className={cn("min-w-0", expanded && "invisible", !compact && !mobile && "pb-28")}>
            {!gallery && signedIn && mobile && <MusicLibraryTrigger showLabel />}
            {!gallery && signedIn && !mobile ? <ResizableLibrary>{children}</ResizableLibrary> : children}
          </div>
        </ResizablePanel>
        <ResizableHandle id="track-video-sidebar-handle" disabled={!visible || expanded}
          className={visible && !expanded ? handle : "hidden"} />
        <ResizablePanel id="track-video-sidebar-panel" ref={videoPanel} order={2}
          className={cn("overflow-clip!", expanded && "absolute inset-0")}
          defaultSize={0} minSize={24} maxSize={42} collapsible collapsedSize={0}
          onResize={(size, previous) => {
            if (size > 0) lastSize.current = size
            else if (previous > 0 && visible) close()
          }}>
          {visible && <aside className={cn(dock, gallery && "mt-4", !expanded && "pr-4 lg:pr-6")}>
            <TrackVideoSidebar />
          </aside>}
        </ResizablePanel>
      </ResizablePanelGroup>
      {gallery && drawer && <TrackVideoDrawer />}
    </div>
  )
}
