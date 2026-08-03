"use client";

import { useEffect, useState } from "react";

import {
  articleScrollProgress,
  READING_PROGRESS_ROOT,
} from "@/lib/content/article-scroll-progress";

function getArticleRoot(): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[${READING_PROGRESS_ROOT}]`);
}

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;

    function updateProgress() {
      const root = getArticleRoot();
      if (!root) {
        setProgress(0);
        return;
      }

      const articleTop = root.getBoundingClientRect().top + window.scrollY;
      setProgress(
        articleScrollProgress({
          scrollY: window.scrollY,
          viewportHeight: window.innerHeight,
          articleTop,
          articleHeight: root.offsetHeight,
        }),
      );
    }

    function scheduleUpdate() {
      if (frame !== 0) {
        return;
      }
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateProgress();
      });
    }

    const root = getArticleRoot();
    if (!root) {
      return;
    }

    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(root);

    updateProgress();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-14 z-50 h-0.5 bg-border"
      data-testid="reading-progress-track"
    >
      <div
        className="h-full bg-foreground/40 motion-reduce:transition-none transition-[width] duration-150"
        data-testid="reading-progress-bar"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
