"use client";

import React, { useRef } from "react";
import WonderlandCard from "@/app/the-actual-components/wonderland-card/WonderlandCard";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/context/app-context";

export default function WonderlandCardFullPageDemo() {
  const { toast } = useToast();
  const t = useTranslation();
  const blockUntilRef = useRef<number>(0);

  const isBlocked = () => performance.now() < blockUntilRef.current;

  const handleClick = () => {
    toast({
      title: t("namer_ui"),
      description: t("wonderland_card_toast_click"),
    });
    blockUntilRef.current = performance.now() + 24;
  };

  const handleHover = () => {
    if (isBlocked()) return;
    toast({
      title: t("namer_ui"),
      description: t("wonderland_card_toast_hover"),
    });
  };

  const handleRelease = () => {
    toast({
      title: t("namer_ui"),
      description: t("wonderland_card_toast_release"),
    });
  };

  const handleUnhover = () => {
    if (isBlocked()) return;
    toast({
      title: t("namer_ui"),
      description: t("wonderland_card_toast_unhover"),
    });
  };

  return (
    <div
      id="wonderland-card-wrapper"
      className="relative flex w-full flex-wrap items-center justify-center gap-8 p-6 sm:p-9"
    >
      <WonderlandCard
        imageSrc="https://raw.githubusercontent.com/Northstrix/wonderland-card/refs/heads/main/public/second-card-image.png"
        inscription={["啟蒙"]}
        componentWidth="420px"
        aspectRatio="3/4"
        imageHeightPercentage={78}
        cols={26}
        flipHue={0}
        flipRange={1}
        maxTiltDeg={14}
        onClick={handleClick}
        onHover={handleHover}
        onRelease={handleRelease}
        onUnhover={handleUnhover}
      />
    </div>
  );
}
