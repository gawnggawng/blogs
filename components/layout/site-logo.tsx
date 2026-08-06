import { cn } from "@/lib/utils";

type SiteLogoProps = {
  className?: string;
  markClassName?: string;
};

export function SiteLogo({ className, markClassName }: SiteLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 36 36"
        aria-hidden="true"
        className={cn("size-7 shrink-0", markClassName)}
      >
        <rect
          x="1.25"
          y="1.25"
          width="33.5"
          height="33.5"
          rx="8"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="1.5"
        />
        <text
          x="18"
          y="23.5"
          textAnchor="middle"
          fill="var(--foreground)"
          fontSize="13"
          fontWeight="600"
          letterSpacing="-0.05em"
          fontFamily="var(--font-sans), ui-sans-serif, system-ui, sans-serif"
        >
          dk
        </text>
      </svg>
      <span className="text-sm font-semibold tracking-tight">dkq</span>
    </span>
  );
}
