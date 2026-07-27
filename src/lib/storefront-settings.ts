import {
  STOREFRONT_SETTINGS,
  type AtelierContent,
  type StorefrontSettings,
} from "@/app/admin/_data";
import { prisma } from "@/lib/prisma";

export const STOREFRONT_SETTINGS_KEY = "storefront_sections";

const text = (value: unknown, fallback: string) =>
  typeof value === "string" ? value.trim() || fallback : fallback;

/**
 * Normalizes database JSON into the complete configuration consumed by the
 * public Feed Calculator and Atelier sections.
 */
export function parseStorefrontSettings(value: unknown): StorefrontSettings {
  const input =
    value && typeof value === "object"
      ? (value as Partial<StorefrontSettings>)
      : {};
  const source =
    input.atelier && typeof input.atelier === "object"
      ? input.atelier
      : STOREFRONT_SETTINGS.atelier;
  const sourceParagraphs = Array.isArray(source.paragraphs)
    ? source.paragraphs
    : STOREFRONT_SETTINGS.atelier.paragraphs;
  const sourceStats = Array.isArray(source.stats)
    ? source.stats
    : STOREFRONT_SETTINGS.atelier.stats;

  const paragraphs: AtelierContent["paragraphs"] = [
    text(sourceParagraphs[0], STOREFRONT_SETTINGS.atelier.paragraphs[0]),
    text(sourceParagraphs[1], STOREFRONT_SETTINGS.atelier.paragraphs[1]),
  ];
  const stats = STOREFRONT_SETTINGS.atelier.stats.map((fallback, index) => {
    const item = sourceStats[index];
    return {
      k: text(item?.k, fallback.k),
      v: text(item?.v, fallback.v),
    };
  });

  return {
    showFeedCalculator:
      typeof input.showFeedCalculator === "boolean"
        ? input.showFeedCalculator
        : STOREFRONT_SETTINGS.showFeedCalculator,
    showAtelier:
      typeof input.showAtelier === "boolean"
        ? input.showAtelier
        : STOREFRONT_SETTINGS.showAtelier,
    atelier: {
      eyebrow: text(source.eyebrow, STOREFRONT_SETTINGS.atelier.eyebrow),
      headline: text(source.headline, STOREFRONT_SETTINGS.atelier.headline),
      intro: text(source.intro, STOREFRONT_SETTINGS.atelier.intro),
      paragraphs,
      stats,
    },
  };
}

/** Reads the persisted Home section configuration with safe seed defaults. */
export async function getStorefrontSettings() {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: STOREFRONT_SETTINGS_KEY },
  });
  return parseStorefrontSettings(setting?.value);
}

