import { cn } from "@workspace/ui/lib/utils"

type DotGridBackgroundProps = {
  className?: string
  gridClassName?: string
  cellSize?: number
  fade?: boolean
}

// Full-viewport backdrop: a square grid of thin lines with a small dot at
// every intersection — themed via `currentColor`, so it automatically follows
// light/dark mode like the rest of the app. Purely decorative (`aria-hidden`),
// sits behind everything else (`-z-10`) and never intercepts pointer events.
// To scope it to a section, pass `className="absolute"` and make the parent
// `relative isolate`.
export function DotGridBackground({
  className,
  gridClassName,
  cellSize = 80,
  fade = true,
}: DotGridBackgroundProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background",
        className
      )}
    >
      <div
        className={cn(
          "absolute inset-0 text-foreground/10",
          // Fades the grid out toward the edges and corners instead of
          // cutting off sharply at the border.
          fade &&
            "[mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,black_35%,transparent_85%)]",
          gridClassName
        )}
        style={{
          backgroundImage: `
            linear-gradient(to right, currentColor 1px, transparent 1px),
            linear-gradient(to bottom, currentColor 1px, transparent 1px),
            radial-gradient(circle, currentColor 2px, transparent 2px)
          `,
          backgroundSize: `${cellSize}px ${cellSize}px`,
          // A bare radial-gradient centers its circle in the middle of its
          // own tile, not at the tile's corner — shifting just that layer by
          // half a cell lines its dot back up with the line intersections.
          // The extra 0.5px accounts for the 1px line stroke itself being
          // centered on the grid point, not starting from it.
          backgroundPosition: `0 0, 0 0, ${-cellSize / 2 + 0.5}px ${-cellSize / 2 + 0.5}px`,
        }}
      />
    </div>
  )
}
