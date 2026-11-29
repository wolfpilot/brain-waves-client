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

export const useEngineStore = defineStore("engine", () => {
  const state = reactive({
    nodes: new Map<string, CanvasNode>(),
    activeNodeId: <string | null>null,
    hoveredNodeId: <string | null>null,
    selectedNodeId: <string | null>null,
    nextZIndex: 0,
    quadtree: new QuadTree({
      x: 0,
      y: 0,
      width: canvasConfig.grid.width,
      height: canvasConfig.grid.height,
    }),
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
    setActiveNodeId(val: string | null) {
      state.activeNodeId = val
    },
    claimZIndex() {
      return state.nextZIndex++
    },
    addQuadTreeNode(id: string, node: CanvasNode) {
      state.quadtree.add(id, node)
    },
    updateQuadTreeNode(id: string, node: CanvasNode) {
      state.quadtree.update(id, node)
    },
  }

  return {
    ...toRefs(readonly(state)),
    ...actions,
  }
})

export type EngineStore = ReturnType<typeof useEngineStore>
