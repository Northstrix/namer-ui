"use client";

import React, { useState, useRef, useEffect } from "react";
import { componentsMetadata } from "@/lib/component-meta";
import { useTranslation, useApp } from "@/context/app-context";
import InflectedCard from "@/components/InflectedCard";
import FallbackDemo from "@/components/fallback/FallbackDemo";
import useIsRTL from "@/hooks/useIsRTL";
import { CornerRightUp } from "lucide-react";
import { BentoGrid } from "@/components/BentoGrid";
import { useRouter } from "next/navigation";
import { useMetrics } from "@/hooks/useMetrics";

function ViewportDemoSlot({ children }: { children: React.ReactNode }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const near = entries[0]?.isIntersecting ?? false;
        setVisible(near);
      },
      { rootMargin: "280px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {visible ? (
        children
      ) : (
        <div
          aria-hidden="true"
          className="h-full w-full bg-[#09090b]"
        />
      )}
    </div>
  );
}

export default function ComponentsPage() {
  const t = useTranslation();
  const { lang } = useApp();
  const isRTL = useIsRTL();
  const router = useRouter();

  const [imageErrorMap, setImageErrorMap] = useState<Record<string, boolean>>({});
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { sendAnalyticsIncrement } = useMetrics();

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width) setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const handleImageError = (id: string) =>
    setImageErrorMap((prev) => ({ ...prev, [id]: true }));

  const getComponentUrl = (id: string) => {
    const langParam = lang === "en" ? "" : `?lang=${lang}`;
    return `/components/${id}${langParam}`;
  };

  // Event handlers updated to use sendAnalyticsIncrement instead of console.log

  const handleCardHover = (info: { part: string; extra?: any; isHovered: boolean }, id: string) => {
    if (info.part === "image" && info.isHovered) {
      sendAnalyticsIncrement(`${id}:image-card:hovered`);
    }
  };

  const handleCardClick = (info: { part: string; extra?: any }, id: string, url: string) => {
    if (
      window.event instanceof MouseEvent &&
      ((window.event as MouseEvent).metaKey ||
        (window.event as MouseEvent).ctrlKey ||
        (window.event as MouseEvent).button === 1)
    ) {
      return; // let browser handle new tab opening
    }

    if (info.part === "button") {
      sendAnalyticsIncrement(`${id}:button:clicked`);
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    // Navigate in the same tab for other parts
    router.push(url);
  };

  return (
    <div ref={containerRef} className="space-y-8 py-8 w-full">
      {/* HEADER */}
      <header className="rounded-xl border border-[var(--border-subtle)] bg-surface-base shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-6 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              {t("component_index")}
            </h1>
            <p className="mt-2 text-base sm:text-lg text-muted-foreground max-w-3xl">
              {t("component_index_description")}
            </p>
          </div>
          <div className="rounded-md border border-[var(--border-subtle)] bg-surface-panel px-2.5 py-1 text-xs font-mono tabular-nums text-muted-foreground">
            <span>{componentsMetadata.length}</span>
            <span aria-hidden="true"> · </span>
            <span>{t("components")}</span>
          </div>
        </div>
      </header>

      {/* COMPONENTS GRID */}
      <BentoGrid containerWidth={containerWidth} minCardWidth={480}>
        {componentsMetadata.map((meta) => {
          const slug = meta.id;
          const componentUrl = getComponentUrl(slug);
          const isImagePreview = !!meta.isPreviewImage;
          const imagePath = isImagePreview ? `/previews/${slug}.webp` : undefined;
          const imageFailed = imagePath && imageErrorMap[slug];
          const DemoComp = meta.demo;
          const hasDemo = Boolean(DemoComp);

          let mediaNode: React.ReactNode = null;
          if (isImagePreview && !imageFailed) {
            mediaNode = (
              <img
                src={imagePath}
                alt={t(meta.title)}
                draggable={false}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                  borderRadius: 16,
                }}
                onError={() => handleImageError(slug)}
              />
            );
          } else if (hasDemo) {
            mediaNode = (
              <ViewportDemoSlot>
                <DemoComp />
              </ViewportDemoSlot>
            );
          } else {
            mediaNode = <FallbackDemo />;
          }

          return (
            <InflectedCard
              key={slug}
              id={slug}
              title={t(meta.title)}
              description={t(meta.description)}
              parentBackgroundColor="hsl(var(--background))"
              cardRounding={16}
              fontSizes={{ title: "1.03rem", description: "0.95rem" }}
              margins={{ title: "0 0 0.24em 0", description: "0 0 0.3em 0" }}
              maxWidth="100%"
              mirrored={isRTL}
              titleAlignment="left"
              descriptionAlignment="left"
              tagsAlignment="left"
              buttonIcon={CornerRightUp}
              buttonIconSize={28}
              buttonIconColor="hsl(var(--foreground))"
              buttonIconHoverColor="hsl(var(--background))"
              buttonBackgroundColor="hsl(var(--accent))"
              buttonBackgroundHoverColor="hsl(var(--foreground))"
              imageHoverZoom={1.2}
              titleColor="hsl(var(--foreground))"
              descriptionColor="hsl(var(--muted-foreground))"
              titleLineClamp={1}
              descriptionLineClamp={2}
              tags={[]}
              url={componentUrl}
              onClick={(info) => handleCardClick(info, slug, componentUrl)}
              onHover={(info) => handleCardHover(info, slug)}
              mediaNode={mediaNode}
            />
          );
        })}
      </BentoGrid>
    </div>
  );
}
