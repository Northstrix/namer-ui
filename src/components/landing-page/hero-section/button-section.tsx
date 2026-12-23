"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import RefinedChronicleButton from "@/app/the-actual-components/refined-chronicle-button/RefinedChronicleButton";
import Counter from "@/components/landing-page/counter";
import { useApp, useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import { useMetrics } from "@/hooks/useMetrics";
import { cn } from "@/lib/utils";

export default function ButtonSection() {
  const [stars, setStars] = useState<number>(0);
  const router = useRouter();
  const t = useTranslation();
  const { lang } = useApp();
  const isRTL = useIsRTL();
  const { sendAnalyticsIncrement } = useMetrics();
  const logLockRef = useRef(false);

  useEffect(() => {
    fetch("https://api.github.com/repos/Northstrix/namer-ui")
      .then((r) => r.json())
      .then((data) => setStars(data.stargazers_count || 0))
      .catch(() => setStars(0));
  }, []);

  const getLinkWithLang = (href: string) => {
    const langParam = lang === "en" ? "" : `?lang=${lang}`;
    return `${href}${langParam}`;
  };

  const safeLog = (metricKey: string) => {
    if (logLockRef.current) return;
    logLockRef.current = true;
    sendAnalyticsIncrement(metricKey);
    setTimeout(() => {
      logLockRef.current = false;
    }, 120);
  };

  return (
    <div
      className={cn(
        "mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3 w-full",
        isRTL && "rtl"
      )}
      dir={isRTL ? "rtl" : "ltr"}
    >
      <RefinedChronicleButton
        variant="default"
        data-testid="hero-get-started-cta"
        backgroundColor="#fafafa"
        hoverBackgroundColor="#39bdff"
        textColor="#0a0a0a"
        hoverTextColor="#050505"
        borderRadius={8}
        buttonHeight={44}
        padding="0.75rem 1.4rem"
        fontSize="0.9375rem"
        fontWeight={600}
        isRTL={isRTL}
        onClick={() => router.push(getLinkWithLang("/components"))}
      >
        <span>{t("hero_get_started")}</span>
      </RefinedChronicleButton>

      <RefinedChronicleButton
        variant="default"
        href="https://github.com/Northstrix/namer-ui"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="hero-github-cta"
        backgroundColor="rgba(10, 10, 14, 0.45)"
        hoverBackgroundColor="rgba(38, 38, 42, 0.48)"
        textColor="#fafafa"
        hoverTextColor="#ffffff"
        borderColor="rgba(255, 255, 255, 0.08)"
        hoverBorderColor="rgba(255, 255, 255, 0.08)"
        borderVisible={true}
        hoverBorderVisible={true}
        borderWidth={1}
        borderRadius={8}
        buttonHeight={44}
        padding="0.75rem 1.25rem"
        fontSize="0.9375rem"
        fontWeight={500}
        iconTextGap="0.5rem"
        isRTL={isRTL}
        className="backdrop-blur-[6.1px] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.04)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        onClick={() => safeLog("hero-section-github-button:clicked")}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className="shrink-0"
        >
          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
        </svg>
        <span>{t("hero_star_on_github")}</span>
        <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums opacity-85">
          <Star size={14} strokeWidth={2} className="fill-current" />
          <Counter targetValue={stars} />
        </span>
      </RefinedChronicleButton>
    </div>
  );
}
