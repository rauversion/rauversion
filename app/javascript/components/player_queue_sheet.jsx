import React from "react"
import { ListMusic } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import usePlayerQueueSheetStore from "@/stores/playerQueueSheetStore"
import * as styles from "./gallery/styles"
import PlayerSidebar from "./player_sidebar"

export default function PlayerQueueSheet({ triggerClassName, contentClassName }) {
  const { isOpen, setOpen } = usePlayerQueueSheetStore()
  const label = I18n.t("player_queue.open")

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={label} title={label}
          className={cn(styles.icon, "data-[state=open]:text-primary dark:data-[state=open]:text-ring", triggerClassName)}>
          <ListMusic />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className={cn(
        "h-dvh w-[min(100vw,530px)] border-0 bg-background p-0 text-foreground shadow-none sm:max-w-none",
        "[&>button]:right-4 [&>button]:top-6 [&>button]:rounded-full [&>button]:p-2.5 sm:[&>button]:right-6 sm:[&>button]:top-9",
        contentClassName
      )}>
        <SheetTitle className="sr-only">{I18n.t("player_queue.title")}</SheetTitle>
        <SheetDescription className="sr-only">{I18n.t("player_queue.description")}</SheetDescription>
        <PlayerSidebar />
      </SheetContent>
    </Sheet>
  )
}
