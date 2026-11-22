"use client";

import dynamic from "next/dynamic";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatRubPrice, getSaleDiscountPercent, type InviteSitePricing } from "@/lib/commerce";
import { getTemplatePalettes } from "@/lib/template-palettes";
import { trackGoal } from "@/lib/analytics";
import type { InviteTemplate } from "@/lib/invite-templates";
import { formatCardIndex, getEditorHref } from "./template-card-helpers";

const TemplateCardCarousel = dynamic(() => import("./template-card-carousel"), {
  ssr: false,
});

type TemplateCardProps = {
  className?: string;
  eagerImage?: boolean;
  imageSizes?: string;
  index: number;
  paletteCarousel?: boolean;
  pricing: InviteSitePricing;
  siteId?: string;
  template: InviteTemplate;
  titleAs?: "h2" | "h3";
  trackingGoal?: string;
  actionLabel?: string;
  caption?: string;
};

export default function TemplateCard({
  className,
  eagerImage = false,
  // Экран «телефона» закапан по ширине (min(100%, 280–300px)) и за вьюпортом не
  // тянется. Любой vw-токен здесь вреден: next/image парсит vw из `sizes` и,
  // увидев 100vw, оставляет в srcset только кандидатов от 640w — для бокса
  // ~258px браузеру не из чего выбрать.
  imageSizes = "300px",
  index,
  paletteCarousel = false,
  pricing,
  siteId,
  template,
  titleAs: Title = "h2",
  trackingGoal,
  actionLabel,
  caption,
}: TemplateCardProps) {
  const palettes = getTemplatePalettes(template);
  const rootClassName = `template-card${className ? ` ${className}` : ""}`;
  const discountPercent = getSaleDiscountPercent(pricing);

  const meta = (
    <div className="template-card__meta">
      <div>
        <small>{caption ?? template.tags.join(" · ")}</small>
        <Title>{template.name}</Title>
        <span className="template-card__price">
          {discountPercent !== null ? (
            <s className="template-card__price-old">
              {formatRubPrice(pricing.originalPriceRub as number)}
            </s>
          ) : null}
          <strong>{formatRubPrice(pricing.currentPriceRub)}</strong>
          {discountPercent !== null ? (
            <b className="template-card__price-badge">−{discountPercent}%</b>
          ) : (
            <span>за сайт</span>
          )}
        </span>
      </div>
      <span className="template-card__arrow">
        {actionLabel && <span>{actionLabel}</span>}
        <ArrowRight aria-hidden size={17} />
      </span>
    </div>
  );

  if (!paletteCarousel || palettes.length === 0) {
    return (
      <Link
        className={rootClassName}
        href={getEditorHref(template.id, siteId)}
        onClick={trackingGoal ? () => trackGoal(trackingGoal) : undefined}
      >
        <div className="template-card__showcase">
          <span className="template-card__index">{formatCardIndex(index)}</span>
          <div className="template-card__device">
            <div
              className="template-card__device-screen"
              style={{ backgroundColor: template.preview.background }}
            >
              <Image
                alt={`Шаблон «${template.name}»`}
                fill
                loading={eagerImage ? "eager" : undefined}
                sizes={imageSizes}
                src={template.screenshot}
              />
            </div>
          </div>
        </div>
        {meta}
      </Link>
    );
  }

  const carousel = (
    <TemplateCardCarousel
      className={rootClassName}
      eagerImage={eagerImage}
      imageSizes={imageSizes}
      index={index}
      meta={meta}
      palettes={palettes}
      siteId={siteId}
      template={template}
    />
  );

  if (!trackingGoal) {
    return carousel;
  }

  // Count only link clicks into the editor, not palette arrows inside the carousel.
  return (
    <div
      onClickCapture={(event) => {
        if ((event.target as HTMLElement).closest("a[href]")) {
          trackGoal(trackingGoal);
        }
      }}
      style={{ display: "contents" }}
    >
      {carousel}
    </div>
  );
}
