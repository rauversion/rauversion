import React from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Ban, Search, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useDebounce } from "@/hooks/use_debounce"
import { useToast } from "@/hooks/use-toast"
import i18n from "@/stores/locales"
import { adminDelete, adminGetJson, adminPostJson } from "./api"

type IpBlock = {
  id: number
  ip_address: string
  reason: string | null
  created_by: string | null
  created_at: string
}

type IpBlocksResponse = {
  current_ip: string | null
  ip_blocks: IpBlock[]
  total_count: number
  total_pages: number
}

const endpoint = "/api/admin/ip_blocks"
const t = (key: string, options = {}) => i18n.t(`admin_ip_blocks.${key}`, options)

export default function AdminIpBlocksPage() {
  const { toast } = useToast()
  const client = useQueryClient()
  const [address, setAddress] = React.useState("")
  const [reason, setReason] = React.useState("")
  const [search, setSearch] = React.useState("")
  const [page, setPage] = React.useState(1)
  const query = useDebounce(search.trim(), 300)
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: [endpoint, page, query],
    queryFn: () => adminGetJson<IpBlocksResponse>(`${endpoint}?${new URLSearchParams({ page: String(page), query })}`),
    placeholderData: keepPreviousData,
    gcTime: 0,
    retry: false,
  })

  const create = useMutation({
    mutationFn: () => adminPostJson<IpBlock>(endpoint, { ip_block: { ip_address: address, reason } }),
    onSuccess: (block) => {
      setAddress("")
      setReason("")
      setSearch("")
      setPage(1)
      toast({ title: t("blocked", { ip: block.ip_address }) })
      return client.invalidateQueries({ queryKey: [endpoint] })
    },
  })

  const remove = useMutation({
    mutationFn: (block: IpBlock) => adminDelete(`${endpoint}/${block.id}`),
    onSuccess: (_, block) => {
      if (data?.ip_blocks.length === 1 && page > 1) setPage(page - 1)
      toast({ title: t("unblocked", { ip: block.ip_address }) })
      return client.invalidateQueries({ queryKey: [endpoint] })
    },
    onError: (error) => toast({ title: error.message, variant: "destructive" }),
  })

  if (isError) {
    return (
      <Card className="flex items-center justify-between gap-4 p-6" role="alert">
        {t("load_error")}
        <Button variant="outline" onClick={() => refetch()}>{t("retry")}</Button>
      </Card>
    )
  }
  if (!data) return <p role="status">{t("loading")}</p>

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("description")}</p>
        </div>
        {data.current_ip && (
          <div className="flex min-w-0 items-center gap-2 rounded-xl border bg-card px-3 py-2 text-sm">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <span className="shrink-0 text-muted-foreground">{t("current_ip")}</span>
            <code className="break-all">{data.current_ip}</code>
          </div>
        )}
      </header>

      <Card className="rounded-3xl p-5 shadow-sm sm:p-6">
        <form
          className="grid items-end gap-4 md:grid-cols-[1fr_1.25fr_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            create.mutate()
          }}
          onChange={() => { if (create.isError) create.reset() }}
        >
          <label className="grid min-w-0 gap-2 text-sm font-medium">
            <span>{t("address")}</span>
            <Input
              className="font-mono"
              placeholder="203.0.113.42"
              required
              autoComplete="off"
              spellCheck={false}
              value={address}
              disabled={create.isPending}
              onChange={(event) => setAddress(event.target.value)}
            />
          </label>
          <label className="grid min-w-0 gap-2 text-sm font-medium">
            <span>{t("reason")}</span>
            <Input
              placeholder={t("reason_hint")}
              maxLength={250}
              value={reason}
              disabled={create.isPending}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <Button type="submit" disabled={!address.trim() || create.isPending}>
            <Ban /> {t("block")}
          </Button>
        </form>
        {create.error && <p className="mt-3 text-sm text-destructive" role="alert">{create.error.message}</p>}
      </Card>

      <Card className="divide-y overflow-hidden rounded-3xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            {t("active")} <Badge variant="secondary">{data.total_count}</Badge>
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              type="search"
              placeholder={t("search")}
              aria-label={t("search")}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </div>
        </div>

        {data.ip_blocks.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-muted-foreground" role="status">
            {t(query ? "no_results" : "empty")}
          </p>
        ) : (
          <ul className="divide-y" aria-busy={isFetching}>
            {data.ip_blocks.map((block) => (
              <li key={block.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <code className="break-all text-sm font-semibold">{block.ip_address}</code>
                  {block.reason && <p className="mt-1 wrap-anywhere text-sm">{block.reason}</p>}
                </div>
                <div className="col-start-1 text-xs leading-5 text-muted-foreground lg:col-start-auto">
                  {block.created_by && <p className="wrap-anywhere">{t("blocked_by", { name: block.created_by })}</p>}
                  <time dateTime={block.created_at}>{new Date(block.created_at).toLocaleString(i18n.locale)}</time>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" className="col-start-2 row-start-1 lg:col-start-auto lg:row-start-auto"
                      disabled={remove.isPending || isFetching}>{t("unblock")}</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="break-all">{t("confirm", { ip: block.ip_address })}</AlertDialogTitle>
                      <AlertDialogDescription>{t("confirm_hint")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                      <AlertDialogAction onClick={() => remove.mutate(block)}>{t("unblock")}</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </li>
            ))}
          </ul>
        )}
        {data.total_pages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm sm:px-6">
            <span>{t("page", { page, total: data.total_pages })}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1 || isFetching} onClick={() => setPage(page - 1)}>{t("previous")}</Button>
              <Button variant="outline" size="sm" disabled={page >= data.total_pages || isFetching} onClick={() => setPage(page + 1)}>{t("next")}</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
