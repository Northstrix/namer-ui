"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import TruncatingNavbar from "@/components/CustomizedTruncatingNavbar";
import LimitedWidthWrapper from "@/components/landing-page/limited-width-wrapper";
import Footer from "@/components/landing-page/footer/Footer";
import NamerLogoSvg from "@/components/NamerLogoSvg";
import { Card, CardContent } from "@/components/card/card";
import { Badge } from "@/components/ui/badge";
import { useApp, useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import { cn } from "@/lib/utils";
import { componentsMetadata } from "@/lib/component-meta";
import { parseComponentLicenses, parseMarkdownLinks } from "@/lib/licenseUtils";
import { FileText, Layers, ShieldCheck, ExternalLink } from "lucide-react";

const NAMER_UI_MIT_TEXT = [
  "[Namer UI](https://github.com/Northstrix/namer-ui) by [Maxim Bortnikov](https://maxim-bortnikov.netlify.app/)",
  "Copyright (c) 2026 Maxim Bortnikov (https://github.com/Northstrix/namer-ui)",
  'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:',
  "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.",
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.',
];

interface CorePackageCredit {
  name: string;
  role: string;
  author: string;
  license: string;
  url: string;
  note: string;
}

const CORE_STACK_CREDITS: CorePackageCredit[] = [
  {
    name: "Next.js & React",
    role: "Framework & UI Runtime",
    author: "Vercel & Meta Platforms, Inc.",
    license: "MIT License",
    url: "https://nextjs.org/",
    note: "Copyright (c) 2026 Vercel, Inc. · Copyright (c) Meta Platforms, Inc. and affiliates.",
  },
  {
    name: "Three.js",
    role: "3D WebGL Typography & Moss/Rope Renderer",
    author: "Three.js Authors",
    license: "MIT License",
    url: "https://threejs.org/",
    note: "Copyright (c) 2010-2026 Three.js authors. Inspired by mrdoob's Codevember 2026 Days 4 & 5.",
  },
  {
    name: "Backdrops",
    role: "Hero Section Background",
    author: " Palak Sharma",
    license: "MIT License",
    url: "https://github.com/palakonweb/backdrops-fun",
    note: "Copyright (c) 2026 Palak Sharma",
  },
  {
    name: "Radix Primitives",
    role: "Accessible Unstyled UI Primitives",
    author: "WorkOS",
    license: "MIT License",
    url: "https://www.radix-ui.com/primitives",
    note: "Copyright (c) 2022 WorkOS.",
  },
  {
    name: "Tailwind CSS",
    role: "Utility Styling System",
    author: "Tailwind Labs, Inc.",
    license: "MIT License",
    url: "https://tailwindcss.com/",
    note: "Copyright (c) Tailwind Labs, Inc.",
  },
  {
    name: "Framer Motion / Motion",
    role: "Layout & Spring Gesture Transitions",
    author: "Framer B.V.",
    license: "MIT License",
    url: "https://motion.dev/",
    note: "Copyright (c) 2018 Framer B.V.",
  },
  {
    name: "Lucide & Tabler Icons",
    role: "Crisp Vector Iconography",
    author: "Lucide Contributors & Paweł Kuna",
    license: "ISC / MIT License",
    url: "https://lucide.dev/",
    note: "Open-source SVG icon families used across controls and showcase badges.",
  },
  {
    name: "@uiw/color-convert & tsparticles",
    role: "Color Space Conversions & Confetti Engine",
    author: "Kenny Wong & Matteo Bruni",
    license: "MIT License",
    url: "https://github.com/uiwjs/react-color",
    note: "Pure TypeScript OKLab/OKLCH (Björn Ottosson) & CMYK math alongside @uiw/color-convert and tsparticles.",
  },
  {
    name: "AnimateIcons & Lucide",
    role: "Animated Pipette, Globe & GitHub Icons",
    author: "Avijit Dey & Lucide Contributors",
    license: "MIT / ISC License",
    url: "https://animateicons.in/",
    note: "Keyframed LanguagesIcon, waving GithubIcon, and pipette animations adapted cleanly with SVG path transitions.",
  },
  {
    name: "<pixel-canvas> Web Component",
    role: "Cellular Radial Shimmer Matrix",
    author: "Ryan Mulligan",
    license: "MIT License",
    url: "https://codepen.io/hexagoncircle/pen/KwPpdBZ",
    note: "Copyright (c) 2026 by Ryan Mulligan. Drives Pixel Canvas and the luminous shimmer layer inside Wonderland Card.",
  },
  {
    name: "Simple switch with LED indicator",
    role: "Spring-Bounce Toggle Physics & Glyph Sizing",
    author: "Chris Bolson",
    license: "MIT License",
    url: "https://codepen.io/cbolson/pen/qBeyKre",
    note: "Copyright (c) 2026 by Chris Bolson. Inspiration for the obsidian LED Toggle Switch component.",
  },
];

function SafeMarkdownLine({ text }: { text: string }) {
  const segments = parseMarkdownLinks(text);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.type === "link" && seg.href ? (
          <a
            key={`${seg.href}-${idx}`}
            href={seg.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            {seg.text}
          </a>
        ) : (
          <React.Fragment key={`txt-${idx}`}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
}

export default function AttributionPage() {
  const t = useTranslation();
  const { lang } = useApp();
  const isRTL = useIsRTL();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"app" | "components">("app");

  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, []);

  const getLinkWithLang = (href: string) =>
    lang === "en" ? href : `${href}?lang=${lang}`;

  const componentAttributions = useMemo(() => {
    return componentsMetadata.map((meta) => {
      const parsed = parseComponentLicenses(meta.credit);
      return {
        id: meta.id,
        title: t(meta.title),
        dependencies: meta.dependencies,
        parsed,
      };
    });
  }, [t]);

  const scrollContainerStyle: CSSProperties = {
    height: "100vh",
    width: "100vw",
    overflowY: "auto",
    overflowX: "hidden",
    direction: isRTL ? "rtl" : "ltr",
    display: "flex",
    flexDirection: "column",
    scrollbarGutter: "stable",
  };

  return (
    <Suspense fallback={null}>
      <div style={scrollContainerStyle} className="bg-surface-void" ref={scrollContainerRef}>
        {/* Sticky Header */}
        <div style={{ position: "sticky", top: 0, zIndex: 20, width: "100%" }}>
          <LimitedWidthWrapper expandToFull={isSearchOpen}>
            <TruncatingNavbar
              icon="/logo.png"
              appName={t("namer_ui")}
              routes={[
                { name: t("components"), link: getLinkWithLang("/components") },
                {
                  name: t("vue-components"),
                  link: "https://namer-ui-for-vue.netlify.app/",
                  external: true,
                },
                { name: t("showcase"), link: getLinkWithLang("/showcase") },
              ]}
              homeRoute={getLinkWithLang("/")}
              scrolledBg="var(--surface-well)"
              mobileBg="var(--surface-recessed)"
              outlineColor="hsl(var(--border))"
              navbarHoverOutline="var(--hovered-border)"
              placeholderText={t("search_placeholder_text")}
              shortcutKey="K"
              onSearchStateChange={setIsSearchOpen}
              scrollContainerRef={scrollContainerRef}
              buttonBg="var(--surface-base)"
              buttonOutline="hsl(var(--border))"
              buttonHoverBg="hsl(var(--accent))"
              keyAreaBg="var(--surface-card)"
              keyAreaOutline="hsl(var(--border))"
              keyAreaHoverOutline="var(--hovered-border)"
              keyAreaHoverBg="var(--surface-elevated)"
              buttonIconGap={28}
              buttonHoverOutline="hsl(var(--accent))"
            />
          </LimitedWidthWrapper>
        </div>

        {/* Main Content */}
        <main className="flex-grow w-full">
          <LimitedWidthWrapper>
            <section
              className="space-y-8 py-10 w-full"
              dir={isRTL ? "rtl" : "ltr"}
              data-testid="attribution-page"
            >
              {/* Header + Crisp Namer SVG Inscription Showcase */}
              <div className="flex flex-col gap-6 rounded-2xl border border-[var(--border-subtle)] bg-surface-base shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2.5 max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>MIT Open Source</span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                    {t("attribution_page_title")}
                  </h1>
                  <p className="text-base text-muted-foreground leading-relaxed">
                    {t("attribution_page_subtitle")}
                  </p>
                </div>

                {/* Redrawn Namer ("נמר") SVG Signature Block */}
                <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--border-elevated)] bg-surface-abyss px-6 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
                  <NamerLogoSvg variant="gradient" width={132} />
                  <div className="flex items-center gap-4 pt-1 border-t border-[var(--border-hairline)] w-full justify-center">
                    <NamerLogoSvg
                      variant="solid"
                      width={52}
                      className="text-neutral-300"
                    />
                    <NamerLogoSvg variant="outline" width={52} />
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-medium text-foreground">
                      {t("attribution_mark_title")}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {t("attribution_mark_desc")}
                    </div>
                  </div>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div
                role="tablist"
                aria-label={t("attribution_page_title")}
                className="inline-flex w-fit items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-surface-well p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "app"}
                  data-testid="attribution-tab-app"
                  onClick={() => setActiveTab("app")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                    activeTab === "app"
                      ? "bg-surface-elevated text-foreground shadow-sm border border-[var(--border-elevated)]"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  <span>{t("attribution_tab_app")}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "components"}
                  data-testid="attribution-tab-components"
                  onClick={() => setActiveTab("components")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                    activeTab === "components"
                      ? "bg-surface-elevated text-foreground shadow-sm border border-[var(--border-elevated)]"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {t("attribution_tab_components")} ({componentAttributions.length})
                  </span>
                </button>
              </div>

              {/* CRITICAL LTR ATTRIBUTION CONTENT AREA:
                  direction is ALWAYS 'ltr' even in Hebrew RTL, where text-align becomes 'right' */}
              <div
                data-testid="attribution-ltr-content"
                dir="ltr"
                style={{ direction: "ltr" }}
                className={cn("space-y-8", isRTL ? "text-right" : "text-left")}
              >
                {activeTab === "app" ? (
                  <>
                    {/* Namer UI Core MIT License */}
                    <section className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                          {t("attribution_app_license_title")}
                        </h2>
                        <Badge variant="secondary">{t("license")}</Badge>
                      </div>
                      <Card className="bg-surface-card border-[var(--border-subtle)]">
                        <CardContent
                          dir="ltr"
                          style={{ direction: "ltr" }}
                          className={cn(
                            "space-y-3 pt-6 text-sm leading-relaxed text-muted-foreground",
                            isRTL ? "text-right" : "text-left"
                          )}
                        >
                          <p className="font-semibold text-foreground">
                            <SafeMarkdownLine text={NAMER_UI_MIT_TEXT[0]} />
                          </p>
                          <p className="font-mono text-xs text-foreground/90">
                            {NAMER_UI_MIT_TEXT[1]}
                          </p>
                          {NAMER_UI_MIT_TEXT.slice(2).map((p, idx) => (
                            <p key={idx} className="text-xs leading-relaxed">
                              {p}
                            </p>
                          ))}
                        </CardContent>
                      </Card>
                    </section>

                    {/* Core Packages & Inspirations */}
                    <section className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                          {t("attribution_core_stack_title")}
                        </h2>
                        <Badge variant="secondary">{t("licenses")}</Badge>
                      </div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {CORE_STACK_CREDITS.map((pkg) => (
                          <Card key={pkg.name} className="bg-surface-card border-[var(--border-subtle)] hover:border-[var(--border-elevated)] transition-colors">
                            <CardContent
                              dir="ltr"
                              style={{ direction: "ltr" }}
                              className={cn(
                                "space-y-2 pt-5",
                                isRTL ? "text-right" : "text-left"
                              )}
                            >
                              <div
                                className={cn(
                                  "flex items-center justify-between gap-2",
                                  isRTL && "flex-row-reverse"
                                )}
                              >
                                <a
                                  href={pkg.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-base font-semibold text-foreground hover:text-accent hover:underline"
                                >
                                  <span>{pkg.name}</span>
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                                <Badge variant="outline">{pkg.license}</Badge>
                              </div>
                              <div className="text-xs font-medium text-accent/90">
                                {pkg.role} — {pkg.author}
                              </div>
                              <p className="text-xs leading-relaxed text-muted-foreground">
                                {pkg.note}
                              </p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </section>
                  </>
                ) : (
                  /* Component-by-component full MIT Licenses directory */
                  <section className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-2xl font-bold tracking-tight text-foreground">
                        {t("attribution_components_directory_title")}
                      </h2>
                      <Badge variant="secondary">{t("licenses")}</Badge>
                    </div>
                    <div className="space-y-5">
                      {componentAttributions.map((item) => (
                        <Card key={item.id} className="bg-surface-base border-border/80">
                          <CardContent
                            dir="ltr"
                            style={{ direction: "ltr" }}
                            className={cn(
                              "space-y-5 pt-6",
                              isRTL ? "text-right" : "text-left"
                            )}
                          >
                            <div
                              className={cn(
                                "flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3",
                                isRTL && "flex-row-reverse"
                              )}
                            >
                              <Link
                                href={getLinkWithLang(`/components/${item.id}`)}
                                className="text-lg font-semibold text-foreground hover:text-accent hover:underline"
                              >
                                {item.title}
                              </Link>
                              <Badge variant="outline">
                                {t(item.parsed.headingKey)}
                              </Badge>
                            </div>

                            {item.parsed.licenseEntries.map((entry, eIdx) => (
                              <article
                                key={`${item.id}-${eIdx}`}
                                className={cn(
                                  "space-y-2 text-xs leading-relaxed text-muted-foreground",
                                  eIdx > 0 && "border-t border-border/50 pt-4"
                                )}
                              >
                                <p className="text-sm font-medium text-foreground">
                                  <SafeMarkdownLine text={entry.headerLine} />
                                </p>
                                <p className="font-mono text-foreground/85">
                                  <SafeMarkdownLine text={entry.copyrightLine} />
                                </p>
                                {entry.bodyParagraphs.map((para, pIdx) => (
                                  <p key={pIdx}>{para}</p>
                                ))}
                              </article>
                            ))}

                            {item.parsed.attributionEntries.length > 0 && (
                              <div className="space-y-1.5 border-t border-border/50 pt-4 text-xs leading-relaxed text-muted-foreground">
                                {item.parsed.attributionEntries.map((line, aIdx) => (
                                  <p key={`${item.id}-attr-${aIdx}`} className="text-foreground/90">
                                    <SafeMarkdownLine text={line} />
                                  </p>
                                ))}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </section>
          </LimitedWidthWrapper>

          <div
            style={{
              height: 1,
              width: "100%",
              background: "hsl(var(--border))",
              borderTop: "1px solid hsl(var(--border))",
            }}
          />
          <Footer />
        </main>
      </div>
    </Suspense>
  );
}
