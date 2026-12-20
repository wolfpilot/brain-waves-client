import { reactive, readonly, toRefs } from "vue"
import { defineStore } from "pinia"

// Configs
import { config as canvasConfig } from "@configs/canvas.config"

// Utils
import { CanvasNode } from "@utils/canvas/nodes"
import { QuadTree } from "@utils/canvas/layout"

export interface Props {
  ctx: CanvasRenderingContext2D
}

// Helpers
const createQuadTree = () =>
  new QuadTree({
    x: 0,
    y: 0,
    width: canvasConfig.grid.width,
    height: canvasConfig.grid.height,
  })

export const useEngineStore = defineStore("engine", () => {
  const state = reactive({
    nodes: new Map<string, CanvasNode>(),
    newNodeId: <string | null>null,
    hoveredNodeId: <string | null>null,
    selectedNodeId: <string | null>null,
    draggedNodeId: <string | null>null,
    nextZIndex: 0,
    quadtree: createQuadTree(),
  })

  const actions = {
    addNode(id: string, node: CanvasNode) {
      state.nodes.set(id, node)
    },
    removeNode(id: string) {
      state.nodes.delete(id)
      state.quadtree.remove(id)
    },
    setHoveredNodeId(val: string | null) {
      state.hoveredNodeId = val
    },
    setSelectedNodeId(val: string | null) {
      state.selectedNodeId = val
    },
    setDraggedNodeId(val: string | null) {
      state.draggedNodeId = val
    },
    setNewNodeId(val: string | null) {
      state.newNodeId = val
    },
    addQuadTreeNode(id: string, node: CanvasNode) {
      state.quadtree.add(id, node)
    },
    updateQuadTreeNode(id: string, node: CanvasNode) {
      state.quadtree.update(id, node)
    },
    /**
     * Replace all placed nodes, e.g. with the server's canvas snapshot.
     *
     * NOTE: The snapshot may arrive while a node node is still being placed,
     * so while the rest of the nodes are being reset and/or replaced, this one
     * would be kept.
     */
    replaceNodes(nodes: CanvasNode[]) {
      // Get any yet-to-be-placed node from old map
      const newNode = state.newNodeId ? state.nodes.get(state.newNodeId) : undefined

      state.hoveredNodeId = null
      state.selectedNodeId = null

      state.nodes = new Map(nodes.map((node) => [node.id, node]))
      state.quadtree = createQuadTree()

      // Only placed nodes go into the QuadTree
      nodes.forEach((node) => state.quadtree.add(node.id, node))

      if (state.newNodeId && newNode) {
        state.nodes.set(state.newNodeId, newNode)
      }

      // Stack any new nodes above the highest loaded one
      state.nextZIndex = Math.max(-1, ...nodes.map((node) => node.zIndex ?? -1)) + 1
    },
    claimZIndex() {
      return state.nextZIndex++
    },
  }

  return {
    ...toRefs(readonly(state)),
    ...actions,
  }
})

export type EngineStore = ReturnType<typeof useEngineStore>
