import {
  SUBSCRIPTION_INTERVALS,
  type SubscriptionInterval,
} from "@/app/products-data";
import { prisma } from "@/lib/prisma";

export const STORE_CONFIGURATION_KEY = "store_configuration";

export type StoreConfiguration = {
  store: {
    name: string;
    email: string;
    phone: string;
  };
  shipping: {
    fee: number;
    freeOver: number;
    estimate: string;
  };
  subscriptionDiscounts: Record<SubscriptionInterval, number>;
};

export const DEFAULT_STORE_CONFIGURATION: StoreConfiguration = {
  store: {
    name: "Mae Boonsong",
    email: "hello@petto.uplifttech.dev",
    phone: "093-130-4223",
  },
  shipping: {
    fee: 60,
    freeOver: 1_000,
    estimate: "1-2",
  },
  subscriptionDiscounts: {
    "one-time": 0,
    "4w": 0.12,
    "6w": 0.1,
    "8w": 0.08,
  },
};

const safeNumber = (value: unknown, fallback: number, max: number) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= max
    ? number
    : fallback;
};

/**
 * Converts unknown JSON from the settings table into a complete, bounded store
 * configuration so checkout never consumes malformed admin input.
 */
export function parseStoreConfiguration(value: unknown): StoreConfiguration {
  const input =
    value && typeof value === "object"
      ? (value as Partial<StoreConfiguration>)
      : {};
  const store = input.store ?? DEFAULT_STORE_CONFIGURATION.store;
  const shipping = input.shipping ?? DEFAULT_STORE_CONFIGURATION.shipping;
  const discounts =
    input.subscriptionDiscounts ??
    DEFAULT_STORE_CONFIGURATION.subscriptionDiscounts;

  return {
    store: {
      name:
        typeof store.name === "string" && store.name.trim()
          ? store.name.trim()
          : DEFAULT_STORE_CONFIGURATION.store.name,
      email:
        typeof store.email === "string"
          ? store.email.trim()
          : DEFAULT_STORE_CONFIGURATION.store.email,
      phone:
        typeof store.phone === "string"
          ? store.phone.trim()
          : DEFAULT_STORE_CONFIGURATION.store.phone,
    },
    shipping: {
      fee: safeNumber(
        shipping.fee,
        DEFAULT_STORE_CONFIGURATION.shipping.fee,
        100_000,
      ),
      freeOver: safeNumber(
        shipping.freeOver,
        DEFAULT_STORE_CONFIGURATION.shipping.freeOver,
        10_000_000,
      ),
      estimate:
        typeof shipping.estimate === "string" && shipping.estimate.trim()
          ? shipping.estimate.trim()
          : DEFAULT_STORE_CONFIGURATION.shipping.estimate,
    },
    subscriptionDiscounts: {
      "one-time": 0,
      "4w": safeNumber(discounts["4w"], 0.12, 0.9),
      "6w": safeNumber(discounts["6w"], 0.1, 0.9),
      "8w": safeNumber(discounts["8w"], 0.08, 0.9),
    },
  };
}

/** Loads the current store configuration from PostgreSQL with safe defaults. */
export async function getStoreConfiguration() {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: STORE_CONFIGURATION_KEY },
  });
  return parseStoreConfiguration(setting?.value);
}

/**
 * Applies configured subscription discounts to the shared interval labels.
 */
export function configuredSubscriptionIntervals(
  configuration: StoreConfiguration,
) {
  return SUBSCRIPTION_INTERVALS.map((interval) => ({
    ...interval,
    discount: configuration.subscriptionDiscounts[interval.id],
  }));
}
