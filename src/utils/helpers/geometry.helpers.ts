// Types
import type { Bounds } from "@ts/math.types"

/**
 * Check if two centre-based rectangular bounds overlap, edges included.
 *
 * Bounds with a width and height of 0 can be used to check for a single point.
 */
export const doBoundsOverlap = (a: Bounds, b: Bounds): boolean => {
  return (
    Math.abs(a.x - b.x) * 2 <= a.width + b.width && Math.abs(a.y - b.y) * 2 <= a.height + b.height
  )
}
