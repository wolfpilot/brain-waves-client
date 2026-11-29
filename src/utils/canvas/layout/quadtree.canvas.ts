// Types
import type { CanvasNode } from "@utils/canvas/nodes"
import type { Bounds } from "@ts/math.types"

// Utils
import { isShapeWithinBoundaries } from "@utils/helpers/canvas.helpers"
import { doBoundsOverlap } from "@utils/helpers/geometry.helpers"

// Setup
const MAX_NODES_PER_QUADRANT = 5

export interface QuadTree {
  bounds: Bounds
  nodes: string[]
  quadrants: QuadTree[]
  isSubdivided: boolean
  add: (id: string, node: CanvasNode) => void
  contains: (node: CanvasNode) => boolean | undefined
  query: (area: Bounds, found?: string[]) => string[]
  remove: (id: string) => void
  update: (id: string, node: CanvasNode) => void
}

class QuadTreeImpl implements QuadTree {
  bounds: Bounds
  nodes: string[]
  quadrants: QuadTreeImpl[]
  isSubdivided: boolean
  #locations: Map<string, QuadTreeImpl>
  #parent: QuadTreeImpl | null

  /**
   * The location index is shared by the whole tree, mapping each node ID to the
   * QuadTree holding it, so nodes can be found again even after they have moved
   */
  constructor(
    bounds: Bounds,
    locations = new Map<string, QuadTreeImpl>(),
    parent: QuadTreeImpl | null = null,
  ) {
    this.bounds = bounds
    this.nodes = []
    this.quadrants = []
    this.isSubdivided = false
    this.#locations = locations
    this.#parent = parent
  }

  public add = (id: string, node: CanvasNode) => {
    // Check if the node is positioned within the current quadrant
    if (!this.contains(node)) return

    // If there is space, add it to the current QuadTree
    if (!this.isSubdivided && this.nodes.length < MAX_NODES_PER_QUADRANT) {
      this.#store(id)

      return
    }

    if (!this.isSubdivided) {
      this.#subdivide()
    }

    // Otherwise, add the node to the subquadrant fully containing it
    const targetQuad = this.quadrants.find((quad) => quad.contains(node))

    // Nodes overlapping multiple subquadrants are kept in the current QuadTree
    if (!targetQuad) {
      this.#store(id)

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

  public remove = (id: string) => {
    const quad = this.#locations.get(id)

    if (!quad) return

    quad.nodes.splice(quad.nodes.indexOf(id), 1)
    this.#locations.delete(id)

    quad.#merge()
  }

  /**
   * Reinsert a node after it has been moved or resized
   */
  public update = (id: string, node: CanvasNode) => {
    this.remove(id)
    this.add(id, node)
  }

  #store = (id: string) => {
    this.nodes.push(id)
    this.#locations.set(id, this)
  }

  /**
   * Count the nodes in this QuadTree and all of its subquadrants
   */
  #count = (): number => {
    return this.nodes.length + this.quadrants.reduce((sum, quad) => sum + quad.#count(), 0)
  }

  /**
   * Walk up the tree, merging back any subquadrants whose nodes now fit in their parent
   */
  #merge = () => {
    if (this.isSubdivided && this.#count() <= MAX_NODES_PER_QUADRANT) {
      // Querying a quadrant by its own bounds returns every node within it
      const ids = this.quadrants.flatMap((quad) => quad.query(quad.bounds))

      this.quadrants = []
      this.isSubdivided = false

      for (const id of ids) {
        this.#store(id)
      }
    }

    if (this.#parent) {
      this.#parent.#merge()
    }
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
      new QuadTreeImpl(nw, this.#locations, this),
      new QuadTreeImpl(ne, this.#locations, this),
      new QuadTreeImpl(sw, this.#locations, this),
      new QuadTreeImpl(se, this.#locations, this),
    )

    this.isSubdivided = true
  }
}

export default QuadTreeImpl
