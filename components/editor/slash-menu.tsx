"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
} from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  filterSlashItems,
  moveSlashIndex,
  type SlashItem,
} from "@/lib/editor/slash-items";

export type SlashMenuHandle = {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
};

type SlashMenuProps = {
  items: SlashItem[];
  command: (item: SlashItem) => void;
  query?: string;
};

export const SlashMenu = forwardRef<SlashMenuHandle, SlashMenuProps>(
  function SlashMenu({ items, command, query = "" }, ref) {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const filtered = filterSlashItems(query, items);

    useEffect(() => {
      setSelectedIndex(0);
    }, [query]);

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }) => {
        if (event.key === "ArrowUp") {
          setSelectedIndex((i) => moveSlashIndex(i, filtered.length, "up"));
          return true;
        }
        if (event.key === "ArrowDown") {
          setSelectedIndex((i) => moveSlashIndex(i, filtered.length, "down"));
          return true;
        }
        if (event.key === "Enter") {
          const item = filtered[selectedIndex];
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

    return (
      <Command className="w-64 rounded-lg border border-border shadow-md">
        <CommandList>
          <CommandEmpty>No blocks found</CommandEmpty>
          <CommandGroup>
            {filtered.map((item, index) => (
              <CommandItem
                key={item.title}
                value={item.title}
                data-selected={index === selectedIndex ? "true" : undefined}
                className={index === selectedIndex ? "bg-muted" : undefined}
                onSelect={() => command(item)}
              >
                {item.title}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    );
  },
);
