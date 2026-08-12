"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { cn } from "@/helpers/utils";
import { img, type TMDBMedia } from "@/helpers/tmdb";
import MediaCard from "./MediaCard";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface Provider {
  id: number;
  name: string;
  logo: string;
}

interface Props {
  initialItems: TMDBMedia[];
  initialProviderId: number;
  providers: Provider[];
  /** Lock the section to a single media type and hide the Movies/TV toggle (used on the Movies / TV Shows pages). */
  fixedMediaType?: "movie" | "tv";
  title?: string;
  subtitle?: string;
}

export default function StreamingProviders({
  initialItems,
  initialProviderId,
  providers,
  fixedMediaType,
  title = "Streaming Providers",
  subtitle = "Browse content from your favorite streaming services",
}: Props) {
  const [activeProvider, setActiveProvider] = useState(initialProviderId);
  const [mediaType, setMediaType] = useState<"movie" | "tv">(fixedMediaType ?? "movie");
  const [items, setItems] = useState<TMDBMedia[]>(initialItems);
  const [loading, setLoading] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const providerRowRef = useRef<HTMLDivElement>(null);
  const [providerCanScrollLeft, setProviderCanScrollLeft] = useState(false);
  const [providerCanScrollRight, setProviderCanScrollRight] = useState(false);

  function checkScroll() {
    const el = rowRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }

  function checkProviderScroll() {
    const el = providerRowRef.current;
    if (!el) return;
    setProviderCanScrollLeft(el.scrollLeft > 10);
    setProviderCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener("scroll", checkScroll, { passive: true });
    return () => el.removeEventListener("scroll", checkScroll);
  }, [items]);

  useEffect(() => {
    const el = providerRowRef.current;
    if (!el) return;
    checkProviderScroll();
    el.addEventListener("scroll", checkProviderScroll, { passive: true });
    window.addEventListener("resize", checkProviderScroll);
    return () => {
      el.removeEventListener("scroll", checkProviderScroll);
      window.removeEventListener("resize", checkProviderScroll);
    };
  }, [providers]);

  function scroll(direction: "left" | "right") {
    const el = rowRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.75;
    el.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  }

  useEffect(() => {
    if (activeProvider === initialProviderId && mediaType === (fixedMediaType ?? "movie")) {
      setItems(initialItems);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetch(`/api/discover?type=${mediaType}&provider=${activeProvider}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setItems(data.results?.slice(0, 20) ?? []);
          rowRef.current?.scrollTo({ left: 0 });
        }
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [activeProvider, mediaType, initialProviderId, initialItems, fixedMediaType]);

  const providerName = providers.find((p) => p.id === activeProvider)?.name ?? "";

  if (providers.length === 0) return null;

  return (
    <section className="mb-8 sm:mb-10 group/row relative">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-1 px-1">
        <div>
          <h2 className="text-base sm:text-lg md:text-2xl font-bold text-white tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-white/30 mt-0.5">{subtitle}</p>
        </div>
        {/* Movies / TV toggle */}
        {!fixedMediaType && (
          <div className="grid grid-cols-2 sm:inline-flex sm:items-center gap-1 glass-premium rounded-xl sm:rounded-lg p-1 w-full sm:w-auto">
            <button
              onClick={() => setMediaType("movie")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer text-center",
                mediaType === "movie"
                  ? "bg-white/[0.14] text-white shadow-inner"
                  : "text-white/40 hover:text-white/70"
              )}
            >
              Movies
            </button>
            <button
              onClick={() => setMediaType("tv")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer text-center",
                mediaType === "tv"
                  ? "bg-white/[0.14] text-white shadow-inner"
                  : "text-white/40 hover:text-white/70"
              )}
            >
              TV Shows
            </button>
          </div>
        )}
      </div>

      {/* Provider logos */}
      <div className="relative mt-4 mb-5">
        {providerCanScrollLeft && (
          <div className="absolute left-0 top-0 bottom-0 w-6 sm:w-10 z-10 bg-gradient-to-r from-[var(--background)] to-transparent pointer-events-none" />
        )}
        {providerCanScrollRight && (
          <div className="absolute right-0 top-0 bottom-0 w-6 sm:w-10 z-10 bg-gradient-to-l from-[var(--background)] to-transparent pointer-events-none" />
        )}
        <div
          ref={providerRowRef}
          className="flex items-center gap-2 sm:gap-3 px-1 pr-4 overflow-x-auto no-scrollbar snap-x touch-pan-x"
        >
          {providers.map((provider) => (
            <button
              key={provider.id}
              onClick={() => setActiveProvider(provider.id)}
              className={cn(
                "shrink-0 snap-start flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-2xl transition-all duration-200 cursor-pointer",
                activeProvider === provider.id ? "pill-active" : "glass-premium"
              )}
            >
              <Image
                src={img(provider.logo, "w92")}
                alt={provider.name}
                width={32}
                height={32}
                className="rounded-xl w-9 h-9 sm:w-10 sm:h-10 object-cover"
                unoptimized
              />
              <span
                className={cn(
                  "text-sm font-medium hidden sm:inline whitespace-nowrap transition-colors",
                  activeProvider === provider.id ? "text-white" : "text-white/60"
                )}
              >
                {provider.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Section title */}
      <div className="flex items-center justify-between mb-3 sm:mb-4 px-1">
        <h3 className="text-sm sm:text-base font-semibold text-white/80">
          {providerName} {mediaType === "movie" ? "Movies" : "TV Shows"}
        </h3>
        <div className="hidden sm:flex items-center gap-1 opacity-0 group-hover/row:opacity-100 transition-opacity">
          <button
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            className="w-8 h-8 rounded-lg glass flex items-center justify-center text-white/50 hover:text-white disabled:opacity-20 disabled:cursor-not-allowed transition cursor-pointer"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            className="w-8 h-8 rounded-lg glass flex items-center justify-center text-white/50 hover:text-white disabled:opacity-20 disabled:cursor-not-allowed transition cursor-pointer"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Media row */}
      <div className="relative">
        {canScrollLeft && (
          <div className="absolute left-0 top-0 bottom-0 w-8 sm:w-12 z-10 bg-gradient-to-r from-[var(--background)] to-transparent pointer-events-none" />
        )}
        {canScrollRight && (
          <div className="absolute right-0 top-0 bottom-0 w-8 sm:w-12 z-10 bg-gradient-to-l from-[var(--background)] to-transparent pointer-events-none" />
        )}

        <div
          ref={rowRef}
          className={cn(
            "carousel-row no-scrollbar touch-pan-x",
            loading && "opacity-50 pointer-events-none"
          )}
        >
          {items.map((item, i) => (
            <MediaCard key={`${item.id}-${i}`} item={item} />
          ))}
          {!loading && items.length === 0 && (
            <p className="text-white/30 text-sm py-8">No results found.</p>
          )}
        </div>
      </div>
    </section>
  );
}
