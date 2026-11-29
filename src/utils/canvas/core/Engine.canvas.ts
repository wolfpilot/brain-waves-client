import { watch, nextTick } from "vue"
import { storeToRefs } from "pinia"

// Types
import type { Coords } from "@ts/math.types"
import type { CanvasNode } from "@utils/canvas/nodes"

// Stores
import { type EngineStore, useEngineStore } from "@stores/engine.stores"
import { type CanvasStore, useCanvasStore } from "@stores/canvas.stores"
import { type IoStore, useIoStore } from "@stores/io.stores"
import { type GUIStore, useGUIStore } from "@stores/gui.stores"

// Constants
import { KEYS } from "@constants/keys.constants"

// Utils
import { assertExhaustiveGuard } from "@utils/helpers/typeguard.helpers"
import { isInsideShape } from "@utils/helpers/canvas.helpers"

// Canvas
import { GUI, Debugger } from "@utils/canvas/gui"

export interface Engine {
  init: () => void
}

class EngineImpl implements Engine {
  #engineStore: EngineStore
  #ioStore: IoStore
  #canvasStore: CanvasStore
  #guiStore: GUIStore
  #gui: GUI
  #debugger: Debugger

  constructor() {
    this.#engineStore = useEngineStore()
    this.#ioStore = useIoStore()
    this.#canvasStore = useCanvasStore()
    this.#guiStore = useGUIStore()

    this.#gui = new GUI()
    this.#debugger = new Debugger()
  }

  public init = async () => {
    await Promise.all([this.#gui.init(), this.#debugger.init()])

    this.#bindListeners()
    this.#render()
  }

  #bindListeners = () => {
    const { activeNodeId, hoveredNodeId, selectedNodeId } = storeToRefs(this.#engineStore)
    const { mousePosOffset } = storeToRefs(this.#ioStore)
    const { canvasSize, viewportOffset, zoomLevel } = storeToRefs(this.#canvasStore)

    watch(this.#ioStore.activeMouseButtons, this.#handleOnMouseButtonsChange)
    watch(this.#ioStore.activeKeys, this.#handleOnKeysChange)
    watch(this.#guiStore, this.#handleOnGUIChange)

    watch(hoveredNodeId, this.#handleOnHoveredNodeIdChange)
    watch(selectedNodeId, this.#handleOnSelectedNodeIdChange)
    watch(activeNodeId, this.#handleOnActiveNodeIdChange)
    watch(mousePosOffset, this.#handleOnMousePosOffsetChange)
    watch(canvasSize, this.#handleOnCanvasSizeChange)
    watch(viewportOffset, this.#handleOnViewportOffsetChange)
    watch(zoomLevel, this.#handleOnZoomLevelChange)
  }

  #handleOnMouseButtonsChange = (state: IoStore["activeMouseButtons"]) => {
    if (!this.#canvasStore.activeTool) return

    switch (true) {
      case state.get("left"):
        this.#handleOnLeftClick()
        break
      default:
        break
    }
  }

  #handleOnKeysChange = (state: IoStore["activeKeys"]) => {
    switch (true) {
      case state.get(KEYS.delete):
      case state.get(KEYS.backspace):
        this.#deleteSelectedNode()
        break
      case state.get(KEYS.escape):
        this.#engineStore.setSelectedNodeId(null)
        break
      default:
        break
    }
  }

  // Handlers
  #handleOnLeftClick = () => {
    switch (this.#canvasStore.activeTool) {
      case "Select":
        // Select the topmost hovered node, or deselect when clicking on empty space
        this.#engineStore.setSelectedNodeId(this.#engineStore.hoveredNodeId)
        break
      case "Rectangle":
      case "Circle":
        this.#placeNode()
        this.#render()
        break
      default:
        assertExhaustiveGuard(this.#canvasStore.activeTool)
    }
  }

  #handleOnMousePosOffsetChange = (pos: Coords | null) => {
    if (!pos) return

    if (this.#canvasStore.activeTool === "Select") {
      this.#updateHoveredNode(pos)
    }

    if (this.#engineStore.activeNodeId) {
      const activeNode = this.#engineStore.nodes.get(this.#engineStore.activeNodeId)

      if (!activeNode) return

      switch (activeNode.mode) {
        case "preview":
          this.#render()
          break
        case "done":
          break
        case "hover":
          break
        default:
          assertExhaustiveGuard(activeNode.mode)
          break
      }
    }
  }

  #handleOnHoveredNodeIdChange = (
    state: EngineStore["hoveredNodeId"],
    prevState: EngineStore["hoveredNodeId"],
  ) => {
    // Set old hovered ID to false
    if (prevState) {
      this.#engineStore.nodes.get(prevState)?.updateIsHovered(false)
    }

    // Set currently hovered ID to true
    if (state) {
      this.#engineStore.nodes.get(state)?.updateIsHovered(true)
    }

    this.#render()
  }

  #handleOnSelectedNodeIdChange = (
    state: EngineStore["selectedNodeId"],
    prevState: EngineStore["selectedNodeId"],
  ) => {
    if (prevState) {
      this.#engineStore.nodes.get(prevState)?.updateIsSelected(false)
    }

    if (state) {
      this.#engineStore.nodes.get(state)?.updateIsSelected(true)
    }

    this.#render()
  }

  #handleOnActiveNodeIdChange = () => {
    this.#render()
  }

  #handleOnGUIChange = () => {
    this.#render()
  }

  #handleOnZoomLevelChange = () => {
    this.#render()
  }

  #handleOnViewportOffsetChange = () => {
    this.#render()
  }

  #handleOnCanvasSizeChange = async () => {
    /**
     * Wait for DOM to update.
     *
     * By default, the watcher side-effects would run as soon as the store is updated,
     * e.g. the Canvas re-renders when the `canvasSize` changes.
     *
     * This results in a concurrency issue since Vue normally updates the Canvas size
     * (width and height) only afterwards, which results in the Canvas clearing and
     * resetting itself after being drawn on.
     *
     * Instead, we wait for the Canvas DOM elem to update first, then run our transforms.
     */
    await nextTick()

    this.#render()
  }

  #updateHoveredNode = (pos: Coords) => {
    if (!this.#engineStore.nodes.size) return

    // Only check the nodes stored in the quadrants under the mouse
    const candidateIds = this.#engineStore.quadtree.query({ ...pos, width: 0, height: 0 })

    /**
     * As multiple shapes may overlap each other, keep the one being hovered
     * which is topmost in the stack.
     */
    let hoveredNodeId: string | null = null
    let hoveredZIndex = -1

    for (const id of candidateIds) {
      const node = this.#engineStore.nodes.get(id)

      if (!node || node.zIndex === null || node.zIndex < hoveredZIndex) continue

      if (isInsideShape(pos, node.primitive)) {
        hoveredNodeId = id
        hoveredZIndex = node.zIndex
      }
    }

    this.#engineStore.setHoveredNodeId(hoveredNodeId)
  }

  #deleteSelectedNode = () => {
    const id = this.#engineStore.selectedNodeId

    if (!id) return

    this.#engineStore.setSelectedNodeId(null)

    if (this.#engineStore.hoveredNodeId === id) {
      this.#engineStore.setHoveredNodeId(null)
    }

    // Also removes the node from the QuadTree
    this.#engineStore.removeNode(id)

    // Highlight any node which was hidden underneath the deleted one
    if (this.#ioStore.mousePosOffset) {
      this.#updateHoveredNode(this.#ioStore.mousePosOffset)
    }

    this.#render()
  }

  #placeNode = () => {
    if (!this.#engineStore.activeNodeId) return

    const activeNode = this.#engineStore.nodes.get(this.#engineStore.activeNodeId)

    if (!activeNode) return

    activeNode.updateMode("done")
    activeNode.updateZIndex(this.#engineStore.claimZIndex())

    this.#engineStore.addQuadTreeNode(this.#engineStore.activeNodeId, activeNode as CanvasNode)
    this.#engineStore.setHoveredNodeId(this.#engineStore.activeNodeId)
    this.#engineStore.setActiveNodeId(null)
    this.#canvasStore.resetActiveTool()
  }

  #centre = () => {
    if (!this.#canvasStore.ctx || !this.#canvasStore.canvasSize) return

    this.#canvasStore.ctx.translate(
      this.#canvasStore.canvasSize.width / 2,
      this.#canvasStore.canvasSize.height / 2,
    )
  }

  #pan = () => {
    if (!this.#canvasStore.ctx || !this.#canvasStore.viewportPos) return

    this.#canvasStore.ctx.translate(
      -this.#canvasStore.viewportPos.x,
      -this.#canvasStore.viewportPos.y,
    )
  }

  #scale = () => {
    if (!this.#canvasStore.ctx) return

    this.#canvasStore.ctx.scale(this.#canvasStore.zoomScale, this.#canvasStore.zoomScale)

    this.#engineStore.nodes.forEach((node) => node.scale())
  }

  #clear = () => {
    if (!this.#canvasStore.ctx || !this.#canvasStore.canvasSize) return

    this.#canvasStore.ctx.clearRect(
      0,
      0,
      this.#canvasStore.canvasSize.width,
      this.#canvasStore.canvasSize.height,
    )
  }

  #render = () => {
    if (!this.#canvasStore.ctx) return

    this.#clear()

    this.#canvasStore.ctx.save()

    // Apply transforms
    this.#centre()
    this.#pan()
    this.#scale()

    this.#debugger.draw()

    this.#engineStore.nodes.forEach((node) => node.draw())

    this.#canvasStore.ctx.restore()
  }
}

export default EngineImpl
