// Types
import type { Dimensions } from "@ts/math.types"
import type { Primitives, PrimitiveType } from "@ts/primitives.types"

// Utils
import { assertExhaustiveGuard } from "@utils/helpers/typeguard.helpers"
import { Rectangle, Circle } from "@utils/canvas/primitives"

export const generatePrimitive = (type: PrimitiveType): Primitives => {
  switch (type) {
    case "rectangle":
      return new Rectangle()
    case "circle":
      return new Circle()
    default:
      return assertExhaustiveGuard(type)
  }
}

/**
 * The size of any primitive, as the server stores it.
 */
export const getPrimitiveSize = (primitive: Primitives): Dimensions | null => {
  switch (primitive.type) {
    case "rectangle":
      if (primitive.width === null || primitive.height === null) return null

      return {
        width: primitive.width,
        height: primitive.height,
      }
    case "circle":
      if (primitive.radius === null) return null

      return {
        width: primitive.radius * 2,
        height: primitive.radius * 2,
      }
    default:
      return assertExhaustiveGuard(primitive)
  }
}

export const setPrimitiveSize = (primitive: Primitives, dimensions: Dimensions) => {
  const { width, height } = dimensions

  switch (primitive.type) {
    case "rectangle":
      primitive.width = width
      primitive.height = height
      break
    case "circle":
      primitive.radius = width / 2
      break
    default:
      assertExhaustiveGuard(primitive)
  }
}

export const getPrimitiveCornerCoords = (primitive: Primitives) => {
  const pos = primitive.pos
  const size = getPrimitiveSize(primitive)

  if (!pos || !size) return

  return {
    topLeft: {
      x: pos.x - size.width / 2,
      y: pos.y - size.height / 2,
    },
    topRight: {
      x: pos.x + size.width / 2,
      y: pos.y - size.height / 2,
    },
    bottomRight: {
      x: pos.x + size.width / 2,
      y: pos.y + size.height / 2,
    },
    bottomLeft: {
      x: pos.x - size.width / 2,
      y: pos.y + size.height / 2,
    },
  }
}
