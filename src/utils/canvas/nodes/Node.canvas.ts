// Types
import type { Primitives, PrimitiveType, PrimitiveMode } from "@ts/primitives.types"
import type { NodeData } from "@ts/websockets.types"

// Utils
import { generatePrimitive, getPrimitiveSize, setPrimitiveSize } from "./utils/primitiveHelpers"

export interface Props {
  id: string
  type: PrimitiveType
}

export interface CanvasNode {
  id: string
  mode: PrimitiveMode
  type: PrimitiveType
  primitive: Primitives
  isHovered: boolean
  isSelected: boolean
  zIndex: number | null
  init: () => void
  scale: () => void
  draw: () => void
  updateMode: (mode: PrimitiveMode) => void
  updateIsHovered: (val: boolean) => void
  updateIsSelected: (val: boolean) => void
  updateZIndex: (val: number) => void
  toData: () => NodeData | null
}

/**
 * Acts as a proxy for common properties and methods of various Primitives
 */
class CanvasNodeImpl implements CanvasNode {
  id: string
  mode: PrimitiveMode
  type: PrimitiveType
  primitive: Primitives
  isHovered: boolean
  isSelected: boolean
  zIndex: number | null

  constructor({ id, type }: Props) {
    this.id = id
    this.mode = "new"
    this.type = type
    this.primitive = generatePrimitive(type)
    this.isHovered = false
    this.isSelected = false
    this.zIndex = null
  }

  /**
   * Create an already placed node, e.g. from the server's canvas snapshot
   */
  public static fromData(data: NodeData): CanvasNodeImpl {
    const node = new CanvasNodeImpl({ id: data.id, type: data.type })

    // Sets the base styles, but may also move the node to the mouse while still "new"…
    node.init()

    // …so apply the stored position and size afterwards
    node.primitive.pos = { x: data.x, y: data.y }
    setPrimitiveSize(node.primitive, data)

    node.updateMode("placed")
    node.updateZIndex(data.zIndex)

    return node
  }

  public init() {
    this.#setup()
    this.draw()
  }

  public scale = () => {
    this.primitive.updateScale()
  }

  public draw = () => {
    if (this.mode === "new") {
      this.primitive.updatePosition()
    }

    this.primitive.draw()
  }

  public updateMode = (mode: PrimitiveMode) => {
    if (mode === "placed") {
      this.primitive.place()
    }

    this.mode = mode
  }

  public updateIsHovered = (val: boolean) => {
    if (this.mode === "placed") {
      this.primitive.hover(val)
    }

    this.isHovered = val
  }

  public updateIsSelected = (val: boolean) => {
    this.primitive.select(val)

    this.isSelected = val
  }

  public updateZIndex = (val: number) => {
    this.zIndex = val
  }

  /**
   * The node as the server stores it, or `null` if it hasn't been placed yet
   */
  public toData = (): NodeData | null => {
    const { pos } = this.primitive
    const size = getPrimitiveSize(this.primitive)

    if (!pos || !size || this.zIndex === null) return null

    return {
      id: this.id,
      type: this.type,
      zIndex: this.zIndex,
      x: pos.x,
      y: pos.y,
      ...size,
    }
  }

  #setup = () => {
    this.primitive.init()
  }
}

export default CanvasNodeImpl
