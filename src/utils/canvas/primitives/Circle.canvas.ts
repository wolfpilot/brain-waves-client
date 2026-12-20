// Stores
import { type CanvasStore, useCanvasStore } from "@stores/canvas.stores"
import { type IoStore, useIoStore } from "@stores/io.stores"

// Types
import type { Coords } from "@ts/math.types"
import type { PrimitiveBase, PrimitiveMode } from "@ts/primitives.types"

// Configs
import { config } from "@configs/canvas.config"

// Utils
import { assertExhaustiveGuard } from "@utils/helpers/typeguard.helpers"
import { formatToDecimal } from "@utils/helpers/math.helpers"

export type CirclePrimitive = PrimitiveBase & {
  type: "circle"
  radius: number | null
  fillColor: string | null
  borderColor: string | null
}

class CirclePrimitiveImpl implements CirclePrimitive {
  type: "circle"
  pos: Coords | null
  radius: number
  fillColor: string | null
  borderColor: string | null
  selectedBorderColor: string | null
  isSelected: boolean
  scaledPos: Coords | null
  scaledRadius: number | null
  #canvasStore: CanvasStore
  #ioStore: IoStore

  constructor() {
    this.type = "circle"
    this.pos = null
    this.radius = config.nodes.circle.radius
    this.fillColor = null
    this.borderColor = null
    this.selectedBorderColor = null
    this.isSelected = false
    this.scaledPos = null
    this.scaledRadius = null
    this.#canvasStore = useCanvasStore()
    this.#ioStore = useIoStore()
  }

  public draw = () => {
    if (!this.#canvasStore.ctx || !this.pos || !this.fillColor || !this.borderColor) {
      return
    }

    this.#canvasStore.ctx.fillStyle = this.fillColor
    this.#canvasStore.ctx.strokeStyle =
      this.isSelected && this.selectedBorderColor ? this.selectedBorderColor : this.borderColor
    this.#canvasStore.ctx.setLineDash(this.isSelected ? config.nodes.selected.borderDash : [])
    this.#canvasStore.ctx.beginPath()
    this.#canvasStore.ctx.arc(this.pos.x, this.pos.y, this.radius, 0, 2 * Math.PI)
    this.#canvasStore.ctx.fill()
    this.#canvasStore.ctx.stroke()
  }

  public init() {
    this.#setup()
    this.draw()
  }

  public place = () => {
    this.#updateStyles("placed")
  }

  public hover = (isHovered: boolean) => {
    this.#updateStyles(isHovered ? "hover" : "placed")
  }

  public select = (isSelected: boolean) => {
    this.isSelected = isSelected
  }

  public updateScale = () => {
    if (!this.pos) return

    this.scaledPos = {
      x: formatToDecimal(this.pos.x * this.#canvasStore.zoomScale),
      y: formatToDecimal(this.pos.y * this.#canvasStore.zoomScale),
    }
    this.scaledRadius = formatToDecimal(this.radius * this.#canvasStore.zoomScale)
  }

  public updatePosition = (offset: Coords = { x: 0, y: 0 }) => {
    if (!this.#canvasStore.gridSize || !this.#ioStore.mousePosOffset) {
      return
    }

    // Optionally offset the position, e.g. to keep the distance to where a dragged node was grabbed
    const target = {
      x: this.#ioStore.mousePosOffset.x + offset.x,
      y: this.#ioStore.mousePosOffset.y + offset.y,
    }

    const newX =
      // Check if outside left bounds
      target.x < -this.#canvasStore.gridSize.width / 2 + this.radius
        ? -this.#canvasStore.gridSize.width / 2 + this.radius
        : // or if outside right bounds
          target.x > this.#canvasStore.gridSize.width / 2 - this.radius
          ? this.#canvasStore.gridSize.width / 2 - this.radius
          : target.x

    const newY =
      // Check if outside top bounds
      target.y < -this.#canvasStore.gridSize.height / 2 + this.radius
        ? -this.#canvasStore.gridSize.height / 2 + this.radius
        : // or if outside bottom bounds
          target.y > this.#canvasStore.gridSize.height / 2 - this.radius
          ? this.#canvasStore.gridSize.height / 2 - this.radius
          : target.y

    this.pos = {
      x: newX,
      y: newY,
    }
  }

  #setup = () => {
    this.#updateStyles("new")
    this.updateScale()
  }

  #updateStyles = (mode: PrimitiveMode) => {
    if (!this.#canvasStore.cssVars) return

    switch (mode) {
      case "new": {
        const cssFillColor = "transparent"
        const cssBorderColor = this.#canvasStore.cssVars.get("--c-accent-4-60")

        if (!cssFillColor || !cssBorderColor) return

        this.fillColor = cssFillColor as string
        this.borderColor = cssBorderColor as string

        break
      }
      case "placed": {
        const cssFillColor = this.#canvasStore.cssVars.get("--c-node-fill")
        const cssBorderColor = this.#canvasStore.cssVars.get("--c-accent-4")
        const cssSelectedBorderColor = this.#canvasStore.cssVars.get("--c-node-selected-border")

        if (!cssFillColor || !cssBorderColor || !cssSelectedBorderColor) return

        this.fillColor = cssFillColor as string
        this.borderColor = cssBorderColor as string
        this.selectedBorderColor = cssSelectedBorderColor as string

        break
      }
      case "hover": {
        const cssFillColor = this.#canvasStore.cssVars.get("--c-node-hover-fill")

        if (!cssFillColor) return

        this.fillColor = cssFillColor as string

        break
      }
      default:
        assertExhaustiveGuard(mode)
    }
  }
}

export default CirclePrimitiveImpl
