// Types
import type { Coords } from "@ts/math.types"
import type { Primitives, PrimitiveType, PrimitiveMode } from "@ts/primitives.types"
import type { NodeDTO } from "@ts/websockets.types"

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
  updatePositionWithOffset: (offset: Coords) => void
  toDTO: () => NodeDTO | null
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

  public static fromDTO(dto: NodeDTO): CanvasNodeImpl {
    const node = new CanvasNodeImpl({ id: dto.id, type: dto.type })

    /**
     * Set the base styles.
     *
     * At this point, the node is still in its "new" or unplaced state,
     * thus we only apply the stored position and size afterwards
     */
    node.init()

    node.primitive.pos = { x: dto.x, y: dto.y }
    setPrimitiveSize(node.primitive, dto)

    node.updateMode("placed")
    node.updateZIndex(dto.zIndex)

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

  public updatePositionWithOffset = (offset: Coords) => {
    this.primitive.updatePosition(offset)
  }

  public toDTO = (): NodeDTO | null => {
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
