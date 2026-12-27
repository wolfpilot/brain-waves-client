// Types
import type { Coords } from "@ts/math.types"
import type { RectanglePrimitive } from "@utils/canvas/primitives/Rectangle.canvas"
import type { CirclePrimitive } from "@utils/canvas/primitives/Circle.canvas"

export interface PrimitiveBase {
  type: PrimitiveType
  pos: Coords | null
  scaledPos: Coords | null
  init: () => void
  place: () => void
  draw: () => void
  updateScale: () => void
  updatePosition: (offset?: Coords) => void
}

export type Primitives = RectanglePrimitive | CirclePrimitive
export type PrimitiveMode = "new" | "placed"
export type PrimitiveType = "rectangle" | "circle"
