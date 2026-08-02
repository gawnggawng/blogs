"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
} from "react";

import { cn } from "@/lib/utils";

import { type SlashItem } from "./slash-items";

export type SlashMenuHandle = {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
};

type SlashMenuProps = {
  items: SlashItem[];
  command: (item: SlashItem) => void;
};

const panelClassName =
  "w-56 overflow-hidden rounded-md border border-border bg-popover py-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10";

const itemClassName = (selected: boolean) =>
  cn(
    "flex h-8 w-full items-center rounded-sm px-2.5 text-left text-sm outline-none",
    selected
      ? "bg-primary text-primary-foreground"
      : "text-popover-foreground hover:bg-accent hover:text-accent-foreground",
  );

export const SlashMenu = forwardRef<SlashMenuHandle, SlashMenuProps>(
  function SlashMenu({ items, command }, ref) {
    const [selectedIndex, setSelectedIndex] = useState(0);

    useEffect(() => {
      setSelectedIndex(0);
    }, [items]);

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }) => {
        if (event.key === "ArrowUp") {
          setSelectedIndex((i) =>
            items.length ? (i - 1 + items.length) % items.length : 0,
          );
          return true;
        }
        if (event.key === "ArrowDown") {
          setSelectedIndex((i) =>
            items.length ? (i + 1) % items.length : 0,
          );
          return true;
        }
        if (event.key === "Enter") {
          const item = items[selectedIndex];
          if (item) {
            command(item);
          }
          return true;
        }
        if (event.key === "Escape") {
          return true;
        }
        return false;
      },
    }));

    if (items.length === 0) {
      return (
        <p className={cn(panelClassName, "px-2.5 py-2 text-muted-foreground")}>
          No blocks found
        </p>
      );
    }

    return (
      <menu className={cn(panelClassName, "m-0 list-none")}>
        {items.map((item, index) => (
          <li key={item.title} className="px-1">
            <button
              type="button"
              aria-current={index === selectedIndex ? "true" : undefined}
              className={itemClassName(index === selectedIndex)}
              onClick={() => command(item)}
            >
              {item.title}
            </button>
          </li>
        ))}
      </menu>
    );
  },
);
