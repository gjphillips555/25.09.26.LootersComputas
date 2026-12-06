import { cn } from "@/lib/utils";

/** Glowing red ↔ teal Siftah Solutions logo (no crossfade). */
export function BrandLogoCrossfade({
  className,
  heightClass = "h-24 sm:h-28",
}: {
  className?: string;
  heightClass?: string;
}) {
  return (
    <div
      className={cn(
        "relative mx-auto flex w-full max-w-[340px] items-center justify-center",
        heightClass,
        className,
      )}
      aria-hidden
    >
      <img
        src="/brand/siftah-solutions-logo.svg"
        alt="Siftah Solutions"
        className={cn(
          "h-full w-auto max-w-full object-contain",
          "animate-[siftah-logo-glow_14s_ease-in-out_infinite]",
        )}
      />
      <style>{`
        @keyframes siftah-logo-glow {
          0%, 42%, 100% {
            filter:
              drop-shadow(0 0 4px #e3121b)
              drop-shadow(0 0 12px #e3121b)
              drop-shadow(0 0 22px rgba(227, 18, 27, 0.85));
          }
          50%, 92% {
            filter:
              drop-shadow(0 0 4px #5cc8f2)
              drop-shadow(0 0 14px #14b8a6)
              drop-shadow(0 0 24px rgba(92, 200, 242, 0.9));
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-\[siftah-logo-glow_14s_ease-in-out_infinite\] {
            animation: none !important;
            filter: drop-shadow(0 0 10px #e3121b) !important;
          }
        }
      `}</style>
    </div>
  );
}
