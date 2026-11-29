// Types
import type { CanvasNode } from "@utils/canvas/nodes"
import type { Bounds } from "@ts/math.types"

// Utils
import { isShapeWithinBoundaries } from "@utils/helpers/canvas.helpers"
import { doBoundsOverlap } from "@utils/helpers/geometry.helpers"

// Setup
const MAX_NODES_PER_QUADRANT = 10

export interface QuadTree {
  bounds: Bounds
  nodes: string[]
  quadrants: QuadTree[]
  isSubdivided: boolean
  add: (id: string, node: CanvasNode) => void
  contains: (node: CanvasNode) => boolean | undefined
  query: (area: Bounds, found?: string[]) => string[]
}

class QuadTreeImpl implements QuadTree {
  bounds: Bounds
  nodes: string[]
  quadrants: QuadTree[]
  isSubdivided: boolean

  constructor(bounds: Bounds) {
    this.bounds = bounds
    this.nodes = []
    this.quadrants = []
    this.isSubdivided = false
  }

  public add = (id: string, node: CanvasNode) => {
    // Check if the node is positioned within the current quadrant
    if (!this.contains(node)) return

    // If there is space, add it to the current QuadTree
    if (!this.isSubdivided && this.nodes.length < MAX_NODES_PER_QUADRANT) {
      this.nodes.push(id)

      return
    }

    if (!this.isSubdivided) {
      this.#subdivide()
    }

    // Otherwise, add the node to the subquadrant fully containing it
    const targetQuad = this.quadrants.find((quad) => quad.contains(node))

    // Nodes overlapping multiple subquadrants are kept in the current QuadTree
    if (!targetQuad) {
      this.nodes.push(id)

      return
    }

    targetQuad.add(id, node)
  }

  public contains = (node: CanvasNode) => {
    return isShapeWithinBoundaries(node.primitive, this.bounds)
  }

  /**
   * Collect the IDs of all nodes stored in the quadrants overlapping the given area
   */
  public query = (area: Bounds, found: string[] = []) => {
    if (!doBoundsOverlap(this.bounds, area)) return found

    found.push(...this.nodes)

    for (const quad of this.quadrants) {
      quad.query(area, found)
    }

    return found
  }

  /**
   * Subdivide quadrant into four other areas, each using their own Cartesian-centred coordinates
   */
  #subdivide = () => {
    if (!this.bounds) return

    const { x, y, width, height } = this.bounds

    const newCoordX = width / 4
    const newCoordY = height / 4
    const newWidth = width / 2
    const newHeight = height / 2

    const nw = {
      x: x - newCoordX,
      y: y - newCoordY,
      width: newWidth,
      height: newHeight,
    }

    const ne = {
      x: x + newCoordX,
      y: y - newCoordY,
      width: newWidth,
      height: newHeight,
    }

    const se = {
      x: x + newCoordX,
      y: y + newCoordY,
      width: newWidth,
      height: newHeight,
    }

    const sw = {
      x: x - newCoordX,
      y: y + newCoordY,
      width: newWidth,
      height: newHeight,
    }

    this.quadrants.push(
      new QuadTreeImpl(nw),
      new QuadTreeImpl(ne),
      new QuadTreeImpl(sw),
      new QuadTreeImpl(se),
    )

    this.isSubdivided = true
  }
}

export default QuadTreeImpl
