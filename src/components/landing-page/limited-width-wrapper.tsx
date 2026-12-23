"use client";
import { useState, useEffect, ReactNode } from "react";

export default function LimitedWidthWrapper({
  children,
  expandToFull = false,
  maxWidth = "1536px",
}: {
  children: ReactNode;
  expandToFull?: boolean;
  maxWidth?: string;
}) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return (
    <div
      className="mx-auto w-full"
      style={{
        maxWidth: expandToFull ? "100%" : maxWidth,
        paddingLeft: isMobile ? "10px" : "24px",
        paddingRight: isMobile ? "10px" : "24px",
        transition: "max-width 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {children}
    </div>
  );
}
