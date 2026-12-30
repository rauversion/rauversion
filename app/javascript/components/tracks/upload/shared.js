import I18n from "@/stores/locales"

export const t = (key, params) => I18n.t("tracks.new." + key, params)
export const label = "block text-sm font-medium tracking-tight"
export const field = "h-12 rounded-none border-0 border-b border-foreground/30 px-0 tracking-tight shadow-none focus-visible:border-ring focus-visible:ring-0 md:text-base"
