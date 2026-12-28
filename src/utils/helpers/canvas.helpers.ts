// Types
import type { Coords, Bounds } from "@ts/math.types"
import type { Primitives } from "@ts/primitives.types"

// Utils
import { assertExhaustiveGuard } from "./typeguard.helpers"
import type { Corner } from "@utils/canvas/primitives/Primitives.canvas"

export const isInsideShape = (targetPos: Coords, primitive: Primitives): boolean | undefined => {
  if (!primitive.pos) return false

  // Necessary deconstruct for the exhaustive switch check
  const { type } = primitive

  switch (type) {
    case "rectangle":
      if (!primitive.width || !primitive.height) return undefined

      return (
        targetPos.x >= primitive.pos.x - primitive.width / 2 &&
        targetPos.x <= primitive.pos.x + primitive.width / 2 &&
        targetPos.y >= primitive.pos.y - primitive.height / 2 &&
        targetPos.y <= primitive.pos.y + primitive.height / 2
      )

    case "circle":
      if (!primitive.radius) return undefined

      const distanceSquared =
        Math.pow(targetPos.x - primitive.pos.x, 2) + Math.pow(targetPos.y - primitive.pos.y, 2)
      const radiusSquared = Math.pow(primitive.radius, 2)

      return distanceSquared <= radiusSquared

    default:
      assertExhaustiveGuard(type)
  }
}

/**
 * Check if shape is contained within certain rectangular bounds.
 *
 * Order always goes top -> right -> bottom -> left
 */
export const isShapeWithinBoundaries = (
  primitive: Primitives,
  bounds: Bounds,
): boolean | undefined => {
  if (!primitive.pos) return false

  // Necessary deconstruct for the exhaustive switch check
  const { type } = primitive

  switch (type) {
    case "rectangle":
      if (!primitive.width || !primitive.height) return undefined

      return (
        primitive.pos.y - primitive.height / 2 >= bounds.y - bounds.height / 2 &&
        primitive.pos.x + primitive.width / 2 <= bounds.x + bounds.width / 2 &&
        primitive.pos.y + primitive.height / 2 <= bounds.y + bounds.height / 2 &&
        primitive.pos.x - primitive.width / 2 >= bounds.x - bounds.width / 2
      )
    case "circle":
      if (!primitive.radius) return undefined

      return (
        primitive.pos.y - primitive.radius >= bounds.y - bounds.height / 2 &&
        primitive.pos.x + primitive.radius <= bounds.x + bounds.width / 2 &&
        primitive.pos.y + primitive.radius <= bounds.y + bounds.height / 2 &&
        primitive.pos.x - primitive.radius >= bounds.x - bounds.width / 2
      )

    default:
      assertExhaustiveGuard(type)
  }
}

export const getBoundsCorners = (bounds: Bounds): Record<Corner, Coords> => {
  const { x, y, width, height } = bounds

  return {
    topLeft: {
      x: x - width / 2,
      y: y - height / 2,
    },
    topRight: {
      x: x + width / 2,
      y: y - height / 2,
    },
    bottomRight: {
      x: x + width / 2,
      y: y + height / 2,
    },
    bottomLeft: {
      x: x - width / 2,
      y: y + height / 2,
    },
  }
}
