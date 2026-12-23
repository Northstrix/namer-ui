"use client";

import * as React from "react";
import AppSidebar from "@/components/app-sidebar";
import TruncatingNavbar from "@/components/CustomizedTruncatingNavbar";
import LimitedWidthWrapper from "@/components/landing-page/limited-width-wrapper";
import { usePathname } from "next/navigation";
import { useTranslation, useApp } from "@/context/app-context";
import { useIsMobile } from "@/hooks/use-mobile";

export default function ComponentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const t = useTranslation();
  const { lang } = useApp();

  const getLinkWithLang = (href: string) =>
    lang === "en" ? href : `${href}?lang=${lang}`;

  if (isMobile) {
    return (
      <div className="flex h-screen flex-col overflow-hidden">
        <div
          className="border-b"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 20,
            width: "100%",
          }}
        >
          <LimitedWidthWrapper>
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
                { name: t("attribution"), link: getLinkWithLang("/attribution") },
              ]}
              homeRoute={getLinkWithLang("/")}
              scrolledBg="var(--surface-well)"
              mobileBg="var(--surface-recessed)"
              outlineColor="hsl(var(--border))"
              navbarHoverOutline="var(--hovered-border)"
              placeholderText={t("search_placeholder_text")}
              shortcutKey="K"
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

        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-surface-void px-4">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AppSidebar key={pathname} />
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-surface-void px-8">
        {children}
      </main>
    </div>
  );
}