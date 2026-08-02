"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
} from "react";

import { type SlashItem } from "@/lib/editor/slash-items";

export type SlashMenuHandle = {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
};

type SlashMenuProps = {
  items: SlashItem[];
  command: (item: SlashItem) => void;
};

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
        <p className="w-64 rounded-lg border border-border bg-popover p-2 text-sm text-muted-foreground shadow-md">
          No blocks found
        </p>
      );
    }

    return (
      <ul
        role="listbox"
        className="w-64 rounded-lg border border-border bg-popover p-1 text-sm shadow-md"
      >
        {items.map((item, index) => (
          <li
            key={item.title}
            role="option"
            aria-selected={index === selectedIndex}
          >
            <button
              type="button"
              className={
                index === selectedIndex
                  ? "w-full rounded-md bg-muted px-2 py-1.5 text-left"
                  : "w-full rounded-md px-2 py-1.5 text-left hover:bg-muted"
              }
              onClick={() => command(item)}
            >
              {item.title}
            </button>
          </li>
        ))}
      </ul>
    );
  },
);
