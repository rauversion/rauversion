import React from "react"
import { CalendarDays, ShoppingBag } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import useCartStore from "@/stores/cartStore"
import I18n from "@/stores/locales"
import BookingProposalModal from "../products/service/BookingProposalModal"
import { unavailable } from "./ProductCards"
import { t } from "./TrackGallery"
import * as styles from "./styles"

function BuyButton({ product, service }) {
  const addToCart = useCartStore(state => state.addToCart)
  const busy = useCartStore(state => state.loading)
  const status = unavailable(product)
  const proposal = service && (product.service_kind === "performance" ||
    ["request_quote", "deposit_then_balance"].includes(product.booking_mode))
  const button = cn(styles.pill, "h-12 w-full text-base")
  if (status) return <Button disabled className={button}>{status}</Button>
  if (proposal) return <BookingProposalModal product={product} triggerClassName={button} />
  return (
    <Button className={button} onClick={() => addToCart(product.id)} disabled={busy}>
      {service ? <CalendarDays /> : <ShoppingBag />}
      {I18n.t(service ? "products.service.show.book_now" : "products.add_to_cart")}
    </Button>
  )
}

function Shipping({ product }) {
  if (!product.shipping_options?.length && !product.allow_pickup) return null
  const regions = new Intl.DisplayNames([I18n.locale], { type: "region" })
  return (
    <AccordionItem value="shipping">
      <AccordionTrigger>{I18n.t("products.cart.delivery_method")}</AccordionTrigger>
      <AccordionContent className="space-y-3">
        {product.allow_pickup && <p>{I18n.t("products.cart.local_pickup")}</p>}
        {product.shipping_options.map(option => (
          <div key={option.id} className="flex justify-between gap-4">
            <span>{/^[a-z]{2}$/i.test(option.country) ? regions.of(option.country.toUpperCase()) : option.country}</span>
            <div className="text-right tabular-nums">
              <p>{option.base_cost_formatted}</p>
              {option.additional_cost_formatted && <p className="text-xs text-muted-foreground">
                {t("store.additional", { price: option.additional_cost_formatted })}
              </p>}
            </div>
          </div>
        ))}
        {product.shipping_days > 0 && <p>{t("store.shipping_days", { count: product.shipping_days })}</p>}
      </AccordionContent>
    </AccordionItem>
  )
}

function Specifications({ product, service }) {
  const fields = service
    ? ["max_participants", "performance_format", "available_countries"]
    : ["brand", "model", "year", "condition"]
  const details = fields.filter(field => product[field]?.toString().trim()).map(field => {
    const key = field === "max_participants" ? "products.service.show." :
      service ? "products.service.form.show_details." : "products.gear.show."
    const value = field === "condition" ? I18n.t("products.conditions." + product.condition) : product[field]
    return [I18n.t(key + field), Array.isArray(value) ? value.join(", ") : value]
  })
  if (service) {
    details.push([I18n.t("products.service.form.service_type"), I18n.t("products.service.service_kinds." + product.service_kind + ".label")])
    if (product.booking_mode && !(product.service_kind === "performance" && product.booking_mode === "instant_checkout")) {
      details.push([I18n.t("products.service.form.booking_mode"), I18n.t("products.service.booking_modes." + product.booking_mode)])
    }
  }
  if (product.include_digital_album) details.push([t("store.digital"), t("store.included")])
  if (product.limited_edition) details.push([I18n.t("products.music.show.limited_edition"), product.limited_edition_count])
  if (product.accept_barter) details.push([I18n.t("products.shared.product_card.accepts_barter"), product.barter_description])
  if (!details.length) return null
  return (
    <AccordionItem value="details">
      <AccordionTrigger>{I18n.t("products.gear.show.details")}</AccordionTrigger>
      <AccordionContent>
        <dl className="space-y-2">
          {details.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
      </AccordionContent>
    </AccordionItem>
  )
}

function PriceRules({ rules }) {
  if (!rules?.length) return null
  return (
    <AccordionItem value="rates">
      <AccordionTrigger>{I18n.t("products.service.show.price_rules.title")}</AccordionTrigger>
      <AccordionContent className="space-y-3">
        {rules.map(rule => (
          <div key={rule.id} className="flex justify-between gap-4">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p>{rule.name}</p>
              <p className="text-muted-foreground">
                {[I18n.t("products.service.price_rule_types." + rule.rule_type), rule.location_scope,
                  rule.duration_minutes && rule.duration_minutes + " min",
                  rule.min_notice_days && t("store.notice", { count: rule.min_notice_days })].filter(Boolean).join(" · ")}
              </p>
            </div>
            <span className="shrink-0 tabular-nums">{rule.formatted_price}</span>
          </div>
        ))}
      </AccordionContent>
    </AccordionItem>
  )
}

export default function ProductInfo({ product }) {
  const service = product.type === "Products::ServiceProduct"
  const summary = service ? [
    product.duration_minutes && product.duration_minutes + " min",
    product.delivery_method && I18n.t("products.service.delivery_methods." + (product.delivery_method === "both" ? "hybrid" : product.delivery_method), { defaultValue: product.delivery_method }),
    [product.home_city, product.home_country].filter(Boolean).join(", "),
  ] : [product.condition && I18n.t("products.conditions." + product.condition),
    product.stock_quantity > 0 && t("store.stock", { count: product.stock_quantity })]
  const copy = [
    ["description", I18n.t("products.gear.show.description")],
    ["what_to_expect", I18n.t("products.service.show.what_to_expect")],
    ["prerequisites", I18n.t("products.service.show.prerequisites")],
    ["price_notes", t("store.price_notes")],
    ["technical_rider", I18n.t("products.service.form.show_details.technical_rider")],
    ["hospitality_rider", I18n.t("products.service.form.show_details.hospitality_rider")],
    ["cancellation_policy", I18n.t("products.service.show.cancellation_policy")],
  ]
  return (
    <>
      <div className="my-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t pt-3 md:my-6 md:pt-5">
        <span className="text-2xl font-semibold leading-none tracking-[-.045em] tabular-nums md:text-3xl">{product.formatted_price}</span>
        <span className="text-sm text-muted-foreground">{summary.filter(Boolean).join(" · ")}</span>
      </div>
      <BuyButton product={product} service={service} />
      <Accordion type="multiple" defaultValue={["description"]} className="mt-4 [&_h3>button]:text-base [&_h3>button]:font-semibold">
        {copy.map(([key, label]) => product[key] && (
          <AccordionItem key={key} value={key}>
            <AccordionTrigger>{label}</AccordionTrigger>
            <AccordionContent>
              <div className={cn(styles.description, "prose-sm md:text-base")} dangerouslySetInnerHTML={{ __html: product[key] }} />
            </AccordionContent>
          </AccordionItem>
        ))}
        <Specifications product={product} service={service} />
        {service ? <PriceRules rules={product.service_price_rules} /> : <Shipping product={product} />}
      </Accordion>
    </>
  )
}
