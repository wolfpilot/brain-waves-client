import { describe, it, expect, beforeEach } from "vitest"
import { setActivePinia, createPinia } from "pinia"
import { v4 as uuidv4 } from "uuid"

// Types
import type { NodeDTO } from "@ts/websockets.types"

// Utils
import { CanvasNode } from "@utils/canvas/nodes"

const rectangleDTO: NodeDTO = {
  id: uuidv4(),
  type: "rectangle",
  zIndex: 0,
  x: 120.5,
  y: -40,
  width: 200,
  height: 100,
}

const circleDTO: NodeDTO = {
  id: uuidv4(),
  type: "circle",
  zIndex: 1,
  x: -300,
  y: 75.25,
  width: 250,
  height: 250,
}

describe("CanvasNode", () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe("fromDTO", () => {
    it("creates a placed node", () => {
      const node = CanvasNode.fromDTO(rectangleDTO)

      expect(node.id).toBe(rectangleDTO.id)
      expect(node.mode).toBe("placed")
      expect(node.zIndex).toBe(rectangleDTO.zIndex)
      expect(node.primitive.pos).toEqual({ x: rectangleDTO.x, y: rectangleDTO.y })
    })

    it("converts a circle's size to its radius", () => {
      const node = CanvasNode.fromDTO(circleDTO)

      expect(node.primitive.type).toBe("circle")
      expect(node.primitive.type === "circle" && node.primitive.radius).toBe(125)
    })
  })

  describe("toDTO", () => {
    it("round-trips a rectangle", () => {
      expect(CanvasNode.fromDTO(rectangleDTO).toDTO()).toEqual(rectangleDTO)
    })

    it("round-trips a circle", () => {
      expect(CanvasNode.fromDTO(circleDTO).toDTO()).toEqual(circleDTO)
    })

    it("returns null for a node that hasn't been placed yet", () => {
      const node = new CanvasNode({ id: rectangleDTO.id, type: "rectangle" })

      node.init()

      expect(node.toDTO()).toBeNull()
    })
  })
})
