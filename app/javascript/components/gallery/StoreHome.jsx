import React from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { cn } from "@/lib/utils"
import ProductCards, { productSection, sectionLabel } from "./ProductCards"
import { t } from "./TrackGallery"
import * as styles from "./styles"

const slides = [
  ["synths", "gear", "35d0e2f0-4add-44ad-b6b4-936b6175b1ed", "bg-[#d3ff55]"],
  ["coaching", "services?subcategory=coaching", "5cac3029-1a9b-41a9-bbf0-4bbfa37df4ca", "bg-[#ffafd9]"],
  ["records", "music", "6330dcff-d58f-4d58-956e-e55626a5ded2", "bg-[#ffb955]"],
  ["merch", "merch", "8ec2d648-97c7-497c-8790-ec7964932ae5", "bg-[#9ceaff]"],
  ["classes", "services?subcategory=classes", "394bbc46-ea3c-4ea3-ac19-c6c1c5038c8a", "bg-[#ff9471]"],
  ["production", "services", "34874ebb-cd65-4cd6-91f6-351fe78cd991", "bg-[#c6acff]"],
]

const shelves = ["services", "music", "gear", "performers", "merch", "accessories", "all"]
const arrows = "static size-10 translate-y-0 border-none bg-white text-black shadow-none hover:bg-primary hover:text-primary-foreground"

function MarketHeader() {
  return (
    <header className="bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-[1600px] md:grid-cols-2">
        <div className="flex flex-col justify-center gap-4 px-[4.5%] py-7 sm:gap-6 md:px-[9%] md:py-[3.4vw] lg:px-[8%] 2xl:py-14 lg:[@media(max-height:760px)]:py-8">
          <h1 className="whitespace-pre-line text-[clamp(3rem,14vw,5rem)] font-bold leading-[.89] tracking-[-.065em] md:text-[min(8vw,8rem)]">
            {t("store.market")}
          </h1>
          <p className="max-w-[26em] text-balance text-base leading-snug tracking-[-.02em] lg:text-xl xl:text-2xl">
            {t("store.intro")}
          </p>
        </div>
        <Carousel opts={{ loop: true }} aria-label={t("store.category")}
          className="isolate h-[clamp(10.5rem,47vw,17rem)] min-w-0 md:h-auto [&>div:first-child]:absolute [&>div:first-child]:inset-0">
          <CarouselContent className="ml-0 h-full">
            {slides.map(([key, path, image, color], index) => (
              <CarouselItem key={key} className="pl-0">
                <Link to={"/store/" + path} className={cn("group relative isolate flex h-full items-end p-4 lg:p-7", color)}>
                  <img src={"/images/store/" + image + ".png"} alt="" loading={index === 0 ? "eager" : "lazy"}
                    className="absolute inset-0 -z-10 size-full object-cover mix-blend-multiply" />
                  <span className="flex min-h-10 max-w-[calc(100%-6rem)] items-center gap-2 bg-black px-3 py-1.5 text-sm font-semibold tracking-tight text-white group-hover:underline sm:text-base">
                    {t("store.slides." + key)} <ArrowUpRight className="size-4 shrink-0" />
                  </span>
                </Link>
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="absolute bottom-4 right-4 flex gap-1.5 lg:bottom-7 lg:right-7">
            <CarouselPrevious className={arrows} aria-label={t("previous")} />
            <CarouselNext className={arrows} aria-label={t("next")} />
          </div>
        </Carousel>
      </div>
    </header>
  )
}

function StoreShelf({ section, items, index }) {
  const href = section === "all" ? "/store?view=all" : "/store/" + section
  const title = t("store.shelves." + section + ".title")
  return (
    <section className={cn("grid items-start gap-5 border-b py-8 md:py-12 lg:gap-[5%] xl:py-14 lg:[@media(max-height:760px)]:py-9",
      items.length === 3 ? "lg:grid-cols-[36%_minmax(0,1fr)]" : "lg:grid-cols-[45%_minmax(0,1fr)]")}>
      <div>
        <div className={cn(styles.eyebrow, "mb-3 text-primary md:mb-4 dark:text-ring")}>
          {String(index + 1).padStart(2, "0")} / {sectionLabel(section)}
        </div>
        <h2 className="text-balance text-[clamp(2.2rem,8.5vw,3.5rem)] font-bold leading-[.98] tracking-[-.055em] lg:text-[min(4.25vw,4.4rem)]">
          <Link to={href} className="hover:underline">{title}</Link>
        </h2>
        <p className="mt-3 max-w-[36ch] text-pretty text-base leading-snug tracking-[-.015em] text-muted-foreground md:mt-4 md:text-xl">
          {t("store.shelves." + section + ".description")}
        </p>
        <Button asChild variant="link" className="mt-2 h-auto gap-1 p-0 text-base font-semibold md:mt-5 dark:text-ring">
          <Link to={href}>{t("store.shelves." + section + ".action")} <ArrowUpRight /></Link>
        </Button>
      </div>
      <ProductCards products={items} backTo="/store" shelf eager={index === 0} />
    </section>
  )
}

export default function StoreHome({ products }) {
  const groups = shelves.map(section => ({ section, items: products.filter(item => productSection(item) === section) }))
    .filter(group => group.items.length)
  return (
    <>
      <MarketHeader />
      <div className={styles.frame}>
        {groups.map((group, index) => <StoreShelf key={group.section} {...group} index={index} />)}
      </div>
    </>
  )
}
