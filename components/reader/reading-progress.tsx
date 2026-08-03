"use client";

import { useEffect, useState } from "react";

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    function updateProgress() {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      const pct = (window.scrollY / scrollable) * 100;
      setProgress(Math.min(100, Math.max(0, pct)));
    }

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-14 z-50 h-0.5 bg-border"
      data-testid="reading-progress-track"
    >
      <div
        className="h-full bg-primary motion-reduce:transition-none transition-[width] duration-150"
        data-testid="reading-progress-bar"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
