import { createSharedComposable } from "@vueuse/core"
import { v4 as uuidv4 } from "uuid"

// Types
import type { PrimitiveType } from "@ts/primitives.types"

// Stores
import { useEngineStore } from "@stores/engine.stores"

// Utils
import { CanvasNode } from "@utils/canvas/nodes"

const useEngine = () => {
  const engineStore = useEngineStore()

  // Helpers
  const _handleAddNode = (type: PrimitiveType): CanvasNode | void => {
    const generatedId = uuidv4()
    const node = new CanvasNode({
      type,
    })

    node.init()
    engineStore.addNode(generatedId, node)
    engineStore.setNewNodeId(generatedId)

    return node
  }

  // API
  const clearNewNode = () => {
    if (!engineStore.newNodeId) return

    engineStore.removeNode(engineStore.newNodeId)
    engineStore.setNewNodeId(null)
  }

  const clearSelectedNode = () => {
    engineStore.setSelectedNodeId(null)
  }

  const addRectangle = (): CanvasNode | void => _handleAddNode("rectangle")

  const addCircle = (): CanvasNode | void => _handleAddNode("circle")

  return {
    clearNewNode,
    clearSelectedNode,
    addRectangle,
    addCircle,
  }
}

export default createSharedComposable(useEngine)
