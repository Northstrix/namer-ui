"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import WonderlandCard from "@/app/the-actual-components/wonderland-card/WonderlandCard";

export default function WonderlandCardDemo() {
  const outerRef = useRef<HTMLDivElement>(null);
  const [cardWidth, setCardWidth] = useState(260);
  const router = useRouter();

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      const maxCardH = h * 0.84;
      const fitW = Math.min(w * 0.72, maxCardH * 0.75, 320);
      setCardWidth(Math.max(140, Math.round(fitW)));
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={outerRef}
      className="relative flex h-full w-full items-center justify-center bg-white p-6"
    >
      <div style={{ width: `${cardWidth}px` }}>
        <WonderlandCard
          imageSrc="https://raw.githubusercontent.com/Northstrix/wonderland-card/refs/heads/main/public/second-card-image.png"
          inscription={["啟蒙"]}
          componentWidth={`${cardWidth}px`}
          aspectRatio="3/4"
          imageHeightPercentage={78}
          cols={22}
          flipHue={0}
          flipRange={1}
          backgroundColor="#fafafa"
          matrixBackgroundColor="#f2f2f2"
          idleTileColor="#e3e3e3"
          borderColor="#d4d4d4"
          hoverBorderColor="#a3a3a3"
          textColor="#171717"
          onClick={() => router.push("/components/wonderland-card")}
        />
      </div>
    </div>
  );
}
