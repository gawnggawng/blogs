import {
  createElement,
  type ComponentType,
  type ReactElement,
} from "react";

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
  component: ComponentType;
  missing: boolean;
} {
  if (key && key in demoRegistry) {
    const entry = demoRegistry[key as DemoKey];
    return {
      title: entry.title,
      component: entry.component,
      missing: false,
    };
  }
  const demoKey = key ?? "";
  return {
    title: demoKey ? `Missing: ${demoKey}` : "Missing demo",
    component: function MissingDemoMount(): ReactElement {
      return createElement(MissingDemo, { demoKey });
    },
    missing: true,
  };
}
