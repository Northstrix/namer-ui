"use client";
import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  forwardRef,
  useImperativeHandle,
} from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Command,
  FoldVertical,
  Menu,
  X,
} from "lucide-react";
import * as WheelPickerPrimitive from "@ncdai/react-wheel-picker";
import "@ncdai/react-wheel-picker/style.css";
import ChronicleButton from "@/app/the-actual-components/refined-chronicle-button/RefinedChronicleButton";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/context/app-context";
import {
  AnimatedLanguagesIcon,
  AnimatedGithubIcon,
} from "@/components/animated-icons";
import { componentNavItems } from "@/lib/component-nav";
import { dictionaries } from "@/lib/translations";
import useIsRTL from "@/hooks/useIsRTL";

/* ============================================================ Generic Button ============================================================ */
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  bg?: string;
  textColor?: string;
  outlineColor?: string;
  hoverBg?: string;
  hoverTextColor?: string;
  hoverOutlineColor?: string;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      children,
      bg,
      textColor,
      outlineColor,
      hoverBg,
      hoverTextColor,
      hoverOutlineColor,
      style,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        {...props}
        className={`custom-button ${className || ""}`}
        style={{
          ["--btn-bg" as any]: bg,
          ["--btn-color" as any]: textColor,
          ["--btn-outline" as any]: outlineColor,
          ["--btn-hover-bg" as any]: hoverBg,
          ["--btn-hover-color" as any]: hoverTextColor,
          ["--btn-hover-outline" as any]: hoverOutlineColor,
          ...(style || {}),
        }}
      >
        {children}
        <style jsx>{`
          .custom-button {
            background: var(--btn-bg);
            color: var(--btn-color);
            border: 1px solid var(--btn-outline);
            transition: background 0.25s ease, color 0.25s ease,
              border-color 0.25s ease;
            border-radius: 6px;
            display: inline-flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 12px;
            font-size: 0.85rem;
            height: 36px;
            cursor: pointer;
          }
          .custom-button:hover {
            background: var(--btn-hover-bg);
            color: var(--btn-hover-color);
            border-color: var(--btn-hover-outline);
          }
          .custom-button:focus-visible {
            outline: 2px solid hsl(var(--ring));
            outline-offset: 2px;
          }
        `}</style>
      </button>
    );
  }
);
Button.displayName = "Button";

/* ============================================================ Utils ============================================================ */
function useWindowWidth() {
  const [width, setWidth] = useState<number>(
    typeof window !== "undefined" ? window.innerWidth : 1024
  );
  useEffect(() => {
    function handleResize() {
      setWidth(window.innerWidth);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return width;
}

/* ============================================================ Languages + Wheel ============================================================ */
const LANGUAGES = [
  { code: "en", label: "English", applyText: "Apply" },
  { code: "he", label: "עברית", applyText: "החל" },
  { code: "es", label: "Español", applyText: "Aplicar" },
];

function WheelPicker({
  classNames,
  ...props
}: React.ComponentProps<typeof WheelPickerPrimitive.WheelPicker>) {
  return (
    <WheelPickerPrimitive.WheelPickerWrapper className="w-full">
      <WheelPickerPrimitive.WheelPicker
        optionItemHeight={38}
        visibleCount={12}
        classNames={{
          optionItem: "text-muted-foreground text-sm",
          highlightWrapper:
            "bg-[#232323] text-foreground rounded-md border border-[var(--border-subtle)]",
          highlightItem: "text-foreground font-medium text-sm",
          ...classNames,
        }}
        {...props}
      />
    </WheelPickerPrimitive.WheelPickerWrapper>
  );
}

/* ============================================================ Embedded Language Selector ============================================================ */
const ANIMATION_DURATION = 0.25;
interface EmbeddedLanguageSelectorProps {
  anchorRef: React.RefObject<HTMLButtonElement | HTMLDivElement | null>;
  onClose?: () => void;
  visible: boolean;
  onVisibilityChange: (visible: boolean) => void;
}
const EmbeddedLanguageSelector = forwardRef<
  { open: () => void; close: () => void; toggle: () => void },
  EmbeddedLanguageSelectorProps
>(function EmbeddedLanguageSelector(
  { anchorRef, onClose, visible, onVisibilityChange },
  ref
) {
  const { lang, setLang } = useApp();
  const [tempSelectedValue, setTempSelectedValue] = useState(lang);
  const popoverRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    open: () => onVisibilityChange(true),
    close: () => onVisibilityChange(false),
    toggle: () => onVisibilityChange(!visible),
  }));

  useEffect(() => {
    setTempSelectedValue(lang);
  }, [lang]);

  useEffect(() => {
    if (!visible) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        anchorRef.current &&
        !anchorRef.current.contains(target)
      ) {
        onVisibilityChange(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [visible, anchorRef, onVisibilityChange]);

  const [horizontalShift, setHorizontalShift] = useState(0);
  useEffect(() => {
    if (!visible || !anchorRef.current) return;
    const iconRect = anchorRef.current.getBoundingClientRect();
    const panelWidth = 240;
    const center = iconRect.left + iconRect.width / 2;
    const minCenter = panelWidth / 2 + 12;
    const maxCenter = window.innerWidth - panelWidth / 2 - 12;
    const clampedCenter = Math.max(minCenter, Math.min(maxCenter, center));
    setHorizontalShift(clampedCenter - center);
  }, [visible, anchorRef]);

  const handleValueChange = useCallback((value: string) => {
    setTempSelectedValue(value);
  }, []);

  const handleApply = async () => {
    if (tempSelectedValue !== lang) {
      await new Promise((res) => setTimeout(res, 30));
      setLang(tempSelectedValue);
    }
    onVisibilityChange(false);
    onClose?.();
  };

  const options = LANGUAGES.map((l) => ({ label: l.label, value: l.code }));

  const applyButtonText =
    LANGUAGES.find((l) => l.code === tempSelectedValue)?.applyText || "Apply";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={popoverRef}
          key="embedded-lang-selector"
          data-testid="navbar-language-popover"
          initial={{ opacity: 0, scale: 0.96, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -4 }}
          transition={{ duration: ANIMATION_DURATION, ease: "easeOut" }}
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
          className="absolute rounded-xl shadow-2xl p-4 w-[240px] max-w-[90vw] border flex flex-col items-center outline-none"
          style={{
            backgroundColor: "var(--surface-card)",
            borderColor: "var(--border-elevated)",
            boxShadow:
              "0 20px 36px -8px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255,255,255,0.05)",
            top: "calc(100% + 12px)",
            left: `calc(50% + ${horizontalShift}px)`,
            transform: "translateX(-50%)",
            zIndex: 250,
          }}
        >
          <div
            className="w-full rounded-md mb-4 overflow-hidden flex justify-center"
            style={{
              backgroundColor: "var(--language-selector-list-bg, #0a0a0a)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <WheelPicker
              options={options}
              value={tempSelectedValue}
              onValueChange={handleValueChange}
            />
          </div>
          <ChronicleButton
            onClick={handleApply}
            className="w-full"
            variant="default"
            backgroundColor="hsl(var(--foreground))"
            hoverBackgroundColor="hsl(var(--accent))"
            textColor="hsl(var(--background))"
            hoverTextColor="hsl(var(--foreground))"
            borderVisible={false}
            borderRadius="var(--radius)"
            fontWeight={600}
          >
            {applyButtonText}
          </ChronicleButton>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

/* ============================================================ Navbar ============================================================ */
export interface RouteItem {
  name: string;
  link: string;
  external?: boolean;
}
export interface TruncatingNavbarProps {
  icon: string;
  appName: string;
  routes: RouteItem[];
  homeRoute?: string;
  scrolledBg?: string;
  outlineColor?: string;
  mobileBg?: string;
  shortcutKey?: string;
  onShortcut?: () => void;
  fontSize?: string;
  desktopThreshold?: number;
  zIndex?: number;
  placeholderText?: string;
  scrollContainerRef?: React.RefObject<HTMLElement>;
  onSearchStateChange?: (open: boolean) => void; // parent awareness
  // --- styling bits ---
  buttonBg?: string;
  buttonTextColor?: string;
  buttonOutline?: string;
  buttonHoverBg?: string;
  buttonHoverText?: string;
  buttonHoverOutline?: string;
  buttonIconGap?: number;
  keyAreaBg?: string;
  keyAreaTextColor?: string;
  keyAreaOutline?: string;
  keyAreaHoverBg?: string;
  keyAreaHoverText?: string;
  keyAreaHoverOutline?: string;
  keyAreaPadding?: string;
  keyAreaRadius?: string;
  navbarHoverOutline?: string;
  baseMaxWidth?: string;
  scrolledMaxWidth?: string;
}
export default function TruncatingNavbar({
  icon,
  appName,
  routes,
  homeRoute = "/",
  scrolledBg = "var(--surface-base)",
  outlineColor = "hsl(var(--border))",
  mobileBg = "var(--surface-recessed)",
  shortcutKey = "K",
  onShortcut,
  fontSize = "0.875rem",
  desktopThreshold = 940,
  zIndex = 10,
  placeholderText = "Search components...",
  scrollContainerRef,
  onSearchStateChange,
  // button defaults
  buttonBg = "var(--surface-base)",
  buttonTextColor = "hsl(var(--muted-foreground))",
  buttonOutline = "hsl(var(--border))",
  buttonHoverBg = "var(--surface-hover)",
  buttonHoverText = "hsl(var(--foreground))",
  buttonHoverOutline = "var(--hovered-border)",
  buttonIconGap = 22,
  // key area
  keyAreaBg = "var(--surface-elevated)",
  keyAreaTextColor = "hsl(var(--muted-foreground))",
  keyAreaOutline = "hsl(var(--border))",
  keyAreaHoverBg = "var(--surface-recessed)",
  keyAreaHoverText = "hsl(var(--foreground))",
  keyAreaHoverOutline = "var(--hovered-border)",
  keyAreaPadding = "1px 6px",
  keyAreaRadius = "4px",
  // navbar
  navbarHoverOutline = "var(--hovered-border)",
  baseMaxWidth = "1200px",
  scrolledMaxWidth = "960px",
}: TruncatingNavbarProps) {
  // --- state ---
  const [isMobile, setIsMobile] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [navHovered, setNavHovered] = useState(false);
  const [langHovered, setLangHovered] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const router = useRouter();
  const { lang, setLang, t } = useApp();
  const displayShortcutKey = shortcutKey.toUpperCase();
  const [buttonHovered, setButtonHovered] = useState(false);
  const windowWidth = useWindowWidth();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const isRTL = useIsRTL();

  // language selector (desktop)
  const languageIconRef = useRef<HTMLButtonElement>(null);
  const languageSelectorRef = useRef<any>(null);
  const [langSelectorVisible, setLangSelectorVisible] = useState(false);

  const toggleLangSelector = () => {
    if (!langSelectorVisible) {
      // closing search now!
      setSearchOpen(false);
      onSearchStateChange?.(false); // <- ADD THIS LINE
    }
    setLangSelectorVisible(!langSelectorVisible);
  };

  const openSearch = () => {
    setLangSelectorVisible(false); // close language selector if open
    setSearchOpen(true);
    onSearchStateChange?.(true);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    onSearchStateChange?.(false);
  };

  const toggleSearch = () => {
    if (searchOpen) closeSearch();
    else openSearch();
  };

  const [tempSelectedValue, setTempSelectedValue] = useState(lang);
  useEffect(() => {
    setTempSelectedValue(lang);
  }, [lang, isMobileMenuOpen]);

  // Attach Escape key listener
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toUpperCase() === displayShortcutKey) {
        e.preventDefault();
        toggleSearch();
        onShortcut?.();
      }
      if (e.key === "Escape") {
        closeSearch();
        setLangSelectorVisible(false);
      }
    };
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, [displayShortcutKey, onShortcut, searchOpen]);

  // effects
  const handleResize = useCallback(() => {
    setIsMobile(window.innerWidth < desktopThreshold);
    if (window.innerWidth >= desktopThreshold) setIsMobileMenuOpen(false);
  }, [desktopThreshold]);
  useEffect(() => {
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [handleResize]);

  const handleScroll = useCallback(() => {
    const scrollY = scrollContainerRef?.current
      ? scrollContainerRef.current.scrollTop
      : window.scrollY;
    setIsScrolled(scrollY > 8);
  }, [scrollContainerRef]);
  useEffect(() => {
    const target = scrollContainerRef?.current || window;
    handleScroll();
    target.addEventListener("scroll", handleScroll, { passive: true });
    return () => target.removeEventListener("scroll", handleScroll);
  }, [handleScroll, scrollContainerRef]);

  useEffect(() => {
    if (searchOpen) {
      setQuery("");
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const handleRoute = useCallback(
    (item: RouteItem, closeMobile = false) => {
      if (!item.link) return;
      if (item.external)
        window.open(item.link, "_blank", "noopener,noreferrer");
      else router.push(item.link);
      if (closeMobile) setIsMobileMenuOpen(false);
    },
    [router]
  );

  // --- style metrics ---
  const maxWidth =
    windowWidth < 768 ? `calc(100% - 20px)` : `calc(100% - 48px)`;
  const searchModalWidth =
    windowWidth < 768
      ? `calc(100vw - 20px)`
      : `min(calc(100vw), 1536px)`;
  const searchModalHorizontalMargin =
    windowWidth < 768 ? "10px" : "24px";

  const effectiveScrolledBg =
    isScrolled && scrolledBg === "var(--surface-well)"
      ? "rgba(16, 16, 16, 0.88)"
      : scrolledBg;

  const navBorderSideColor = isScrolled
    ? navHovered
      ? navbarHoverOutline
      : "var(--border-elevated)"
    : "transparent";

  const navStyle: React.CSSProperties = {
    background: isMobile
      ? isScrolled
        ? effectiveScrolledBg
        : mobileBg
      : isScrolled
      ? effectiveScrolledBg
      : "transparent",
    backdropFilter: isScrolled ? "blur(14px)" : undefined,
    WebkitBackdropFilter: isScrolled ? "blur(14px)" : undefined,
    borderWidth: "1px",
    borderStyle: "solid",
    borderTopColor: navBorderSideColor,
    borderRightColor: navBorderSideColor,
    borderLeftColor: navBorderSideColor,
    borderBottomColor:
      isMobile && !isScrolled ? "var(--border-hairline)" : navBorderSideColor,
    borderRadius: isScrolled ? "10px" : "0",
    height: isMobile
      ? isScrolled
        ? "52px"
        : "56px"
      : isScrolled
      ? "52px"
      : "64px",
    top: isMobile ? (isScrolled ? "8px" : "0") : isScrolled ? "14px" : "0",
    marginTop: isMobile ? (isScrolled ? "8px" : "0") : isScrolled ? "14px" : "0",
    marginInline: "auto",
    paddingLeft: isMobile ? (isScrolled ? "14px" : "0") : isScrolled ? "22px" : "0",
    paddingRight: isMobile
      ? (isScrolled ? "14px" : "0")
      : isScrolled
      ? "22px"
      : "0",
    boxShadow: isScrolled
      ? "0 14px 34px -10px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.05)"
      : "none",
    transition:
      "max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1), background 0.24s ease, border-color 0.24s ease, border-radius 0.24s ease, color 0.24s ease, height 0.24s ease, margin 0.24s ease, padding 0.24s ease, box-shadow 0.24s ease",
    zIndex,
    position: "sticky",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    maxWidth: isMobile ? "100%" : isScrolled ? scrolledMaxWidth : baseMaxWidth,
    boxSizing: "border-box",
    minWidth: "0",
    left: "0",
    right: "0",
  };

  // --- search state ---
  const [query, setQuery] = useState("");
  const filteredComponents = React.useMemo(() => {
    const lower = query.toLowerCase().trim();
    if (!lower) return componentNavItems;
    return componentNavItems.filter((comp) => {
      const titleEn = dictionaries.en[comp.title]?.toLowerCase() || "";
      const titleHe = dictionaries.he[comp.title]?.toLowerCase() || "";
      const titleEs = dictionaries.es[comp.title]?.toLowerCase() || "";
      const descEn = dictionaries.en[comp.description]?.toLowerCase() || "";
      const descHe = dictionaries.he[comp.description]?.toLowerCase() || "";
      const descEs = dictionaries.es[comp.description]?.toLowerCase() || "";
      return (
        titleEn.includes(lower) ||
        titleHe.includes(lower) ||
        titleEs.includes(lower) ||
        descEn.includes(lower) ||
        descHe.includes(lower) ||
        descEs.includes(lower)
      );
    });
  }, [query]);

  /* ============================================================ Render ============================================================ */
  return (
    <>
      <nav
        className={`resizable-navbar ${isScrolled ? "scrolled" : ""} ${
          isMobile ? "mobile" : ""
        }`}
        style={navStyle}
        onMouseEnter={() => setNavHovered(true)}
        onMouseLeave={() => setNavHovered(false)}
      >
        {/* Logo */}
        <a className="navbar-logo" href={homeRoute}>
          <img src={icon} alt="logo" width="32" height="32" />
          <span className="app-name">{appName}</span>
        </a>

        {/* Desktop */}
        {!isMobile && (
          <>
            <div className="nav-items">
              {routes.map((item, idx) => (
                <a
                  key={idx}
                  href={item.link}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRoute(item);
                  }}
                  className="nav-link"
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                >
                  <span className="nav-link-text" style={{ fontSize }}>
                    {item.name}
                  </span>
                </a>
              ))}
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0 me-2">
              <a
                href="https://github.com/Northstrix/namer-ui"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub repository"
                title="GitHub"
                className="gh-icon-btn flex items-center justify-center rounded-md text-foreground/85 hover:text-foreground hover:bg-surface-hover transition-colors"
                style={{ width: 38, height: 36 }}
              >
                <AnimatedGithubIcon size={21} />
              </a>
              <div className="relative flex-shrink-0">
                <button
                  ref={languageIconRef}
                  type="button"
                  data-testid="navbar-language-trigger"
                  aria-label="Select language"
                  title="Select language"
                  className="lang-icon-btn flex items-center justify-center cursor-pointer rounded-md text-foreground/90 hover:text-foreground transition-colors"
                  onMouseEnter={() => setLangHovered(true)}
                  onMouseLeave={() => setLangHovered(false)}
                  onClick={toggleLangSelector}
                  style={{
                    width: 40,
                    height: 36,
                    background: langHovered
                      ? "var(--surface-hover)"
                      : "transparent",
                    transition: "background 0.25s ease-in-out",
                  }}
                >
                  <AnimatedLanguagesIcon size={21} />
                </button>
                <EmbeddedLanguageSelector
                  ref={languageSelectorRef}
                  anchorRef={languageIconRef}
                  visible={langSelectorVisible}
                  onVisibilityChange={setLangSelectorVisible}
                />
              </div>
            </div>
            <Button
              bg={buttonBg}
              textColor={buttonTextColor}
              outlineColor={buttonOutline}
              hoverBg={buttonHoverBg}
              hoverTextColor={buttonHoverText}
              hoverOutlineColor={buttonHoverBg}
              onClick={toggleSearch}
              onMouseEnter={() => setButtonHovered(true)}
              onMouseLeave={() => setButtonHovered(false)}
            >
              <div
                className="button-flex"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "100%",
                  gap: `${buttonIconGap}px`,
                }}
              >
                <div className="button-left flex items-center gap-2">
                  <Search size={14} />
                  <span>{placeholderText}</span>
                </div>
                <div
                  className="button-right key-area"
                  style={{
                    padding: keyAreaPadding,
                    borderRadius: keyAreaRadius,
                    border: `1px solid ${
                      buttonHovered ? keyAreaHoverOutline : keyAreaOutline
                    }`,
                    background: buttonHovered ? keyAreaHoverBg : keyAreaBg,
                    color: buttonHovered ? keyAreaHoverText : keyAreaTextColor,
                    transition:
                      "background 0.3s ease, border-color 0.3s ease, color 0.3s ease",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Command size={12} />
                  <span>{displayShortcutKey}</span>
                </div>
              </div>
            </Button>
          </>
        )}

        {/* Mobile Toggle */}
        {isMobile && (
          <button
            className="mobile-nav-toggle"
            onClick={() => setIsMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            {isMobileMenuOpen ? <FoldVertical size={26} /> : <Menu size={26} />}
          </button>
        )}
      </nav>

      {/* Mobile Nav Overlay with Wheel Picker, Apply button, and fake Search button */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            key="mobile-overlay"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="mobile-nav-overlay absolute left-0 right-0 mx-auto rounded-xl shadow-2xl border flex flex-col items-center"
            style={{
              backgroundColor: "var(--surface-card)",
              borderColor: "var(--border-elevated)",
              boxShadow: "0 20px 36px -8px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.05)",
              top: "100%",
              marginTop: "8px",
              width: maxWidth,
              zIndex: 250,
            }}
          >
            <div className="mobile-nav-menu p-4 flex flex-col gap-4 w-full">
              {/* Mobile nav links */}
              <div className="mobile-nav-links flex flex-col gap-0">
                {routes.map((item, idx) => (
                  <a
                    key={idx}
                    href={item.link}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute(item, true);
                    }}
                    className="mobile-nav-link"
                  >
                    {item.name}
                  </a>
                ))}
                <a
                  href="https://github.com/Northstrix/namer-ui"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mobile-nav-link gh-icon-btn inline-flex items-center gap-2"
                >
                  <AnimatedGithubIcon size={18} />
                  <span>GitHub</span>
                </a>
              </div>

              {/* Fake Search button, styled like ChronicleButton */}
              <Button
                  bg={buttonBg}
                  textColor={buttonTextColor}
                  outlineColor={buttonOutline}
                  hoverBg={buttonHoverBg}
                  hoverTextColor={buttonHoverText}
                  hoverOutlineColor={buttonHoverBg}
                  onClick={toggleSearch}
                  onMouseEnter={() => setButtonHovered(true)}
                  onMouseLeave={() => setButtonHovered(false)}
                >
                  <div
                    className="button-flex"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      width: "100%",
                      gap: `${buttonIconGap}px`,
                    }}
                  >
                    <div className="button-left flex items-center gap-2">
                      <Search size={14} />
                      <span>{placeholderText}</span>
                    </div>
                    <div
                      className="button-right key-area"
                      style={{
                        padding: keyAreaPadding,
                        borderRadius: keyAreaRadius,
                        border: `1px solid ${
                          buttonHovered ? keyAreaHoverOutline : keyAreaOutline
                        }`,
                        background: buttonHovered ? keyAreaHoverBg : keyAreaBg,
                        color: buttonHovered ? keyAreaHoverText : keyAreaTextColor,
                        transition:
                          "background 0.3s ease, border-color 0.3s ease, color 0.3s ease",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Command size={12} />
                      <span>{displayShortcutKey}</span>
                    </div>
                  </div>
                </Button>
              {/* Wheel picker for languages */}
              <div
                className="w-full rounded-md overflow-hidden flex justify-center py-2"
                style={{
                  backgroundColor:
                    "var(--language-selector-list-bg, hsl(var(--card), 0.95))",
                  border: `1px solid hsl(var(--border))`,
                  height: 144,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "100%",
                  }}
                >
                  <WheelPicker
                    options={LANGUAGES.map((l) => ({ label: l.label, value: l.code }))}
                    value={tempSelectedValue}
                    onValueChange={(val) => setTempSelectedValue(val)}
                  />
                </div>
              </div>

              {/* Apply button - refined ChronicleButton */}
              <ChronicleButton
                onClick={() => {
                  if (tempSelectedValue !== lang) setLang(tempSelectedValue);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full"
                variant="default"
                backgroundColor="hsl(var(--foreground))"
                hoverBackgroundColor="hsl(var(--accent))"
                textColor="hsl(var(--background))"
                hoverTextColor="hsl(var(--foreground))"
                borderVisible={false}
                borderRadius="6px"
                fontWeight={600}
              >
                {LANGUAGES.find((l) => l.code === tempSelectedValue)?.applyText || "Apply"}
              </ChronicleButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Modal (exactly from first navbar) */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            key="search-modal"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="absolute left-0 right-0 rounded-xl shadow-2xl border flex flex-col"
            style={{
              backgroundColor: "var(--surface-card)",
              borderColor: "var(--border-elevated)",
              boxShadow:
                "0 22px 42px -10px rgba(0,0,0,0.78), inset 0 1px 0 rgba(255,255,255,0.05)",
              top: "100%",
              marginTop: "8px",
              marginLeft: searchModalHorizontalMargin,
              marginRight: searchModalHorizontalMargin,
              maxHeight: "calc(100vh - 84px)",
              overflow: "hidden",
              zIndex: 260,
              direction: isRTL ? "rtl" : "ltr",
            }}
          >
            {/* Header */}
            <div className="relative p-4 border-b border-border">
              {/* Close Button */}
              <button
                onClick={closeSearch}
                className={`absolute top-1/2 ${
                  isRTL
                    ? "left-[29px] -translate-y-1/2"
                    : "right-[28px] -translate-y-1/2"
                } text-muted-foreground hover:text-foreground`}
              >
                <X size={20} />
              </button>
              {/* Input Field */}
              <input
                ref={searchInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("search_placeholder_text")}
                className="w-full h-12 bg-background border border-border rounded-lg pl-11 pr-11 focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {/* Search Icon */}
              <Search
                size={20}
                className={`absolute top-1/2 -translate-y-1/2 text-muted-foreground ${
                  isRTL ? "right-8" : "left-8"
                }`}
              />
            </div>
            {/* Results */}
            <div className="scrollbar-recessed overflow-y-auto p-2 space-y-2" style={{ flexGrow: 1 }}>
              {filteredComponents.length > 0 ? (
                filteredComponents.map((comp) => (
                  <div
                    key={comp.id}
                    onClick={() => {
                      router.push(`/components/${comp.id}`);
                      closeSearch();
                    }}
                    className="p-3 rounded-lg hover:bg-muted cursor-pointer transition-colors"
                  >
                    <div className="font-semibold text-foreground">
                      {t(comp.title)}
                    </div>
                    <div className="text-sm text-muted-foreground line-clamp-1">
                      {t(comp.description)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-muted-foreground">
                  No components found.
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Styles */}
      <style jsx>{`
        .resizable-navbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          background: transparent;
          border-bottom: 1px solid transparent;
          transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .navbar-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: hsl(var(--foreground));
          font-weight: 600;
          font-size: 1.2rem;
        }
        .app-name {
          font-size: 1rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          color: hsl(var(--foreground));
        }
        .nav-items {
          display: flex;
          flex: 1;
          justify-content: flex-start;
          margin-inline-start: 40px;
          gap: 6px;
        }
        .nav-link {
          color: hsl(var(--muted-foreground));
          text-decoration: none;
          font-size: 0.95rem;
          display: flex;
          align-items: center;
          padding: 6px 11px;
          border-radius: 6px;
          cursor: pointer;
          transition: color 0.2s ease, background-color 0.2s ease;
        }
        .nav-link:hover,
        .nav-link:focus-visible {
          color: hsl(var(--foreground));
          background-color: var(--surface-hover);
        }
        .mobile-nav-toggle {
          display: none;
        }
        @media (max-width: ${desktopThreshold - 1}px) {
          .nav-items {
            display: none !important;
          }
          .mobile-nav-toggle {
            display: block;
            color: hsl(var(--foreground));
            background: none;
            border: none;
            cursor: pointer;
          }
        }
        .mobile-nav-link {
          padding: 10px;
          border-radius: 6px;
          color: hsl(var(--muted-foreground));
          font-size: 0.875rem;
          text-decoration: none;
          transition: background 0.2s ease, color 0.2s ease;
        }
        .mobile-nav-link:hover,
        .mobile-nav-link:focus-visible {
          background: var(--language-selector-center-line-bg);
          color: hsl(var(--foreground));
        }
      `}</style>
    </>
  );
}
