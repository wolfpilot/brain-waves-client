// Stores
import { type CanvasStore, useCanvasStore } from "@stores/canvas.stores"

// Types
import type { Bounds, Coords } from "@ts/math.types"
import type { Primitives, PrimitiveType, PrimitiveMode } from "@ts/primitives.types"
import type { NodeDTO } from "@ts/websockets.types"

// Configs
import { nodeConfig as cfg } from "./config"

// Utils
import { getBoundsCorners } from "@utils/helpers/canvas.helpers"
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
  #canvasStore: CanvasStore

  constructor({ id, type }: Props) {
    this.id = id
    this.mode = "new"
    this.type = type
    this.primitive = generatePrimitive(type)
    this.isHovered = false
    this.isSelected = false
    this.zIndex = null
    this.#canvasStore = useCanvasStore()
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

    if (this.mode === "placed" && (this.isHovered || this.isSelected)) {
      this.#drawOutline()
    }

    if (this.mode === "placed" && this.isSelected) {
      this.#drawResizeHandles()
    }
  }

  public updateMode = (mode: PrimitiveMode) => {
    if (mode === "placed") {
      this.primitive.place()
    }

    this.mode = mode
  }

  public updateIsHovered = (val: boolean) => {
    this.isHovered = val
  }

  public updateIsSelected = (val: boolean) => {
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

  #getOutlineBounds = (): Bounds | null => {
    const pos = this.primitive.pos
    const size = getPrimitiveSize(this.primitive)

    if (!pos || !size) return null

    // Undo the zoom so the spacing looks the same at every zoom level
    const spacing = cfg.outline.spacing / this.#canvasStore.zoomScale

    return {
      ...pos,
      width: size.width + spacing,
      height: size.height + spacing,
    }
  }

  #drawOutline = () => {
    const { ctx, cssVars, zoomScale } = this.#canvasStore

    if (!ctx || !cssVars) return

    const bounds = this.#getOutlineBounds()
    const strokeColor = cssVars.get(cfg.outline.strokeColor)

    if (!bounds || !strokeColor) return

    const lineWidth =
      this.isHovered && this.isSelected ? cfg.outline.activeLineWidth : cfg.outline.lineWidth

    ctx.save()

    ctx.strokeStyle = strokeColor as string
    ctx.lineWidth = lineWidth / zoomScale
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.rect(bounds.x - bounds.width / 2, bounds.y - bounds.height / 2, bounds.width, bounds.height)
    ctx.stroke()

    ctx.restore()
  }

  #drawResizeHandles = () => {
    const { ctx, cssVars, zoomScale } = this.#canvasStore

    if (!ctx || !cssVars) return

    const bounds = this.#getOutlineBounds()
    const strokeColor = cssVars.get(cfg.handles.strokeColor)
    const fillColor = cssVars.get(cfg.handles.fillColor)

    if (!bounds || !strokeColor || !fillColor) return

    // Undo the zoom so the handles look the same at every zoom level
    const size = cfg.handles.size / zoomScale

    ctx.save()

    ctx.strokeStyle = strokeColor as string
    ctx.fillStyle = fillColor as string
    ctx.lineWidth = cfg.handles.lineWidth / zoomScale
    ctx.setLineDash([])

    const corners = Object.values(getBoundsCorners(bounds))

    // Centre each handle on a corner of the outline
    for (const corner of corners) {
      ctx.beginPath()
      ctx.rect(corner.x - size / 2, corner.y - size / 2, size, size)
      ctx.fill()
      ctx.stroke()
    }

    ctx.restore()
  }

  #setup = () => {
    this.primitive.init()
  }
}

export default CanvasNodeImpl
