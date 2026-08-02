"use client";

import type { ComponentType } from "react";

import { BinarySearchDemo } from "@/components/demos/binary-search-demo";
import { DebounceDemo } from "@/components/demos/debounce-demo";
import { MissingDemo } from "@/components/demos/missing-demo";

export type DemoKey = "debounce" | "binary-search";

export type DemoEntry = {
  key: DemoKey;
  title: string;
  component: ComponentType;
};

export const demoRegistry: Record<DemoKey, DemoEntry> = {
  debounce: {
    key: "debounce",
    title: "Debounce",
    component: DebounceDemo,
  },
  "binary-search": {
    key: "binary-search",
    title: "Binary search",
    component: BinarySearchDemo,
  },
};

export const demoEntries: DemoEntry[] = Object.values(demoRegistry);

export function resolveDemo(key: string | null): {
  title: string;
  component: ComponentType<{ demoKey: string }>;
  missing: boolean;
} {
  if (key && key in demoRegistry) {
    const entry = demoRegistry[key as DemoKey];
    return {
      title: entry.title,
      component: entry.component as ComponentType<{ demoKey: string }>,
      missing: false,
    };
  }
  const demoKey = key ?? "";
  return {
    title: `Missing demo: ${demoKey || "(none)"}`,
    component: MissingDemo,
    missing: true,
  };
}
