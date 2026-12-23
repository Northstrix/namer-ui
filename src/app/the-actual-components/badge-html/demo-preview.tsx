"use client";

import React from "react";
import BadgeHtml from "./BadgeHtml";

export default function BadgeHtmlPreviewDemo() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-white p-4">
      <BadgeHtml
        topText="Powered by"
        bottomText="Namer UI"
        compact={true}
        backgroundColor="#f7f7f7"
        hoverBackgroundColor="#eeeeee"
        borderColor="#d4d4d4"
        hoverBorderColor="#4776cb"
        topTextColor="#555555"
        hoverTopTextColor="#222222"
        bottomTextColor="#111111"
        hoverBottomTextColor="#000000"
        logoBackgroundMode="gradient"
        logoGradientColors={["#4776cb", "#a19fe5", "#6cc606"]}
        logoSvgMode="solid"
        logoSvgColor="#ffffff"
        logoBorderRadius="8px"
        borderRadius="12px"
      />
      <BadgeHtml
        isRTL={true}
        compact={true}
        topText="מופעל על ידי"
        bottomText="נמר UI"
        backgroundColor="#ffffff"
        hoverBackgroundColor="#f4f4f4"
        borderColor="#dcdcdc"
        hoverBorderColor="#00a2fa"
        topTextColor="#5a5a5a"
        hoverTopTextColor="#1a1a1a"
        bottomTextColor="#111111"
        hoverBottomTextColor="#000000"
        logoBackgroundMode="solid"
        logoBackgroundColor="#f2f2f2"
        hoverLogoBackgroundColor="#e6e6e6"
        logoSvgMode="gradient"
        logoGradientColors={["#00a2fa", "#7700FA", "#6cc606"]}
        logoOutlineWidth="1px"
        logoOutlineColor="#d4d4d4"
        hoverLogoOutlineColor="#00a2fa"
        logoBorderRadius="9999px"
        borderRadius="12px"
        showArrow={true}
        arrowColor="#555555"
        hoverArrowColor="#00a2fa"
      />
    </div>
  );
}
