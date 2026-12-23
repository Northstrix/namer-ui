"use client";

import React from "react";
import { notFound, useParams } from "next/navigation";
import { componentsMetadata } from "@/lib/component-meta";
import { ComponentPreview } from "@/components/component-preview";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/card/card";
import { useTranslation } from "@/context/app-context";
import { CodeBlock } from "@/components/code-block";
import { Alert } from "@/app/the-actual-components/alert/alert";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import useIsRTL from "@/hooks/useIsRTL";
import { ComponentInscription } from "./ComponentInscription";
import {
  parseComponentLicenses,
  parseMarkdownLinks,
} from "@/lib/licenseUtils";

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

export default function ComponentPage() {
  const params = useParams();
  const slug = params.slug as string;
  const t = useTranslation();
  const isRTL = useIsRTL();

  const canonicalSlug = slug === "led-toggle-switch" ? "custom-switch" : slug;
  const component = componentsMetadata.find((c) => c.id === canonicalSlug);

  if (!component) {
    notFound();
  }

  const DemoComponent = component.demoFullPage;

  const alertVariant =
    component.id === "slider-hero-section" ||
    component.id === "inflected-card" ||
    component.id === "circular-testimonials"
      ? "default"
      : "destructive";

  const parsedAttribution = parseComponentLicenses(component.credit);

  return (
    <div className="space-y-12 pb-12 pt-8" dir={isRTL ? "rtl" : "ltr"}>
      {/* HEADER */}
      <header className="flex justify-between items-start gap-4 rounded-xl border border-[var(--border-subtle)] bg-surface-base shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-6 py-6 sm:px-8 sm:py-7">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold font-headline tracking-tighter text-foreground">
            {t(component.title)}
          </h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground w-full max-w-3xl">
            {t(component.description)}
          </p>
        </div>
      </header>

      {/* DISCLAIMER */}
      {component.disclaimer && (
        <Alert
          isRTL={isRTL}
          icon={
            <AlertTriangle
              className={cn(
                "h-4 w-4",
                alertVariant === "default" ? "text-foreground" : ""
              )}
              style={isRTL ? { transform: "rotateY(180deg)" } : undefined}
            />
          }
          title={t("disclaimer")}
          description={
            <span className="text-foreground/90">
              {t(component.disclaimer)}
            </span>
          }
          borderRadius="var(--radius)"
          backgroundColor="var(--surface-panel)"
          borderColor="var(--border-subtle)"
          titleColor="hsl(var(--foreground))"
        />
      )}

      {/* ⚡ Inscriptions always just below disclaimer */}
      <ComponentInscription componentId={component.id} />

      {/* PREVIEW & CODE */}
      <div className="space-y-6">
        <ComponentPreview
          demo={<DemoComponent />}
          componentCode={component.code}
          componentCodeFilename={`${component.id}.tsx`}
          noPadding={component.noPadding}
          utilsSnippet={
            component.includeClassMerger
              ? `import { ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
 
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}`
              : undefined
          }
        />
      </div>

      {/* PROPS */}
      {component.props.length > 0 && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight">{t("props")}</h2>
          <Card className="overflow-hidden rounded-xl bg-surface-base border-[var(--border-subtle)] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
            <Table>
              <TableHeader className="bg-surface-elevated">
                <TableRow className="hover:bg-surface-elevated border-[var(--border-subtle)]">
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("prop")}
                  </TableHead>
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("type")}
                  </TableHead>
                  <TableHead className={cn(isRTL && "text-right")}>
                    {t("default")}
                  </TableHead>
                  <TableHead>{t("required")}</TableHead>
                  <TableHead className={cn("w-[40%]", isRTL && "text-right")}>
                    {t("description")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {component.props.map((prop) => (
                  <TableRow key={prop.name} className="even:bg-surface-well/90 hover:bg-surface-hover/70 border-[var(--border-hairline)]">
                    <TableCell>
                      <code className="font-mono text-accent">{prop.name}</code>
                    </TableCell>
                    <TableCell
                      style={{ direction: "ltr" }}
                      className={cn(isRTL && "text-right")}
                    >
                      <code className="font-mono text-sm text-muted-foreground">
                        {prop.type}
                      </code>
                    </TableCell>
                    <TableCell
                      style={{ direction: "ltr" }}
                      className={cn(isRTL && "text-right")}
                    >
                      {prop.defaultValue ? (
                        <Badge variant="secondary">{prop.defaultValue}</Badge>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {prop.required ? (
                        <Badge variant="outline">Yes</Badge>
                      ) : (
                        <Badge variant="secondary">No</Badge>
                      )}
                    </TableCell>
                    <TableCell>{t(prop.description)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* USAGE */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold tracking-tight">{t("usage")}</h2>
        <CodeBlock code={component.usage} filename="usage.tsx" />
      </div>

      {/* DEPENDENCIES */}
      {component.dependencies && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight">
            {t("dependencies")}
          </h2>
          <Card className="rounded-xl bg-surface-card border-[var(--border-subtle)] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
            <CardContent className="pt-6">
              <p
                style={{ direction: "ltr" }}
                className={cn(
                  "text-sm text-muted-foreground whitespace-pre-wrap font-mono",
                  isRTL && "text-right"
                )}
              >
                <SafeMarkdownLine text={component.dependencies} />
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* LICENSE / LICENSE AND ATTRIBUTION / LICENSES AND ATTRIBUTION */}
      <section className="space-y-6" data-testid="component-licenses-section">
        <h2
          data-testid="component-licenses-heading"
          className="text-2xl font-bold tracking-tight"
        >
          {t(parsedAttribution.headingKey)}
        </h2>

        <Card className="rounded-xl bg-surface-card border-[var(--border-subtle)] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <CardContent
            dir="ltr"
            style={{ direction: "ltr" }}
            className={cn("space-y-8 pt-6", isRTL ? "text-right" : "text-left")}
          >
            {parsedAttribution.licenseEntries.map((entry, idx) => (
              <article
                key={`${entry.copyrightLine}-${idx}`}
                data-testid="license-entry-item"
                className={cn(
                  "space-y-3 text-sm leading-relaxed text-muted-foreground",
                  idx > 0 && "border-t border-border/70 pt-8"
                )}
              >
                <p className="font-medium text-foreground">
                  <SafeMarkdownLine text={entry.headerLine} />
                </p>
                <p className="font-mono text-xs text-foreground/85">
                  <SafeMarkdownLine text={entry.copyrightLine} />
                </p>
                <div className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
                  {entry.bodyParagraphs.map((paragraph, pIdx) => (
                    <p key={pIdx}>{paragraph}</p>
                  ))}
                </div>
              </article>
            ))}

            {parsedAttribution.attributionEntries.length > 0 && (
              <div
                data-testid="attribution-entries-block"
                className="space-y-2 border-t border-border/70 pt-8 text-sm leading-relaxed text-muted-foreground"
              >
                {parsedAttribution.attributionEntries.map((line, aIdx) => (
                  <p key={`attr-${aIdx}`} className="text-foreground/90">
                    <SafeMarkdownLine text={line} />
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
