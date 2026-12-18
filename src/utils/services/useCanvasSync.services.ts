import { createSharedComposable } from "@vueuse/core"
import { ref, watch } from "vue"
import { v4 as uuidv4 } from "uuid"

// Stores
import { useEngineStore } from "@stores/engine.stores"

// Utils
import { CanvasNode } from "@utils/canvas/nodes"
import useWebSocket from "./useWebSocket.services"

// Types
import { CLIENT_MESSAGE_TYPES } from "@ts/websockets.types"

const useCanvasSync = () => {
  const webSocket = useWebSocket()
  const engineStore = useEngineStore()

  const canvasId = ref<string | null>(null)

  // Helpers
  const getSnapshot = () => {
    if (!webSocket.isConnected.value || !canvasId.value) return

    webSocket.send({
      type: CLIENT_MESSAGE_TYPES.canvasLoad,
      requestId: uuidv4(),
      canvasId: canvasId.value,
    })
  }

  const saveNode = (node: CanvasNode) => {
    const dto = node.toDTO()

    if (!dto) {
      console.error("Could not map to Canvas node DTO.")
      return
    }

    webSocket.send({
      type: CLIENT_MESSAGE_TYPES.nodeUpsert,
      requestId: uuidv4(),
      node: dto,
    })
  }

  const deleteNode = (nodeId: string) => {
    if (!nodeId) {
      console.error("Could not delete Canvas node. Reason: missing node ID.")
      return
    }

    webSocket.send({
      type: CLIENT_MESSAGE_TYPES.nodeDelete,
      requestId: uuidv4(),
      nodeId,
    })
  }

  // Listeners
  watch(webSocket.isConnected, (isConnected) => {
    if (!isConnected) return

    getSnapshot()
  })

  webSocket.onSnapshot((msg) => {
    engineStore.replaceNodes(msg.nodes.map((dto) => CanvasNode.fromDTO(dto)))
  })

  webSocket.onRequestError(({ error, request }) => {
    switch (request.type) {
      case CLIENT_MESSAGE_TYPES.nodeUpsert:
      case CLIENT_MESSAGE_TYPES.nodeDelete:
        console.error(`Could not save change: ${error.message}`)
        getSnapshot()

        break
      case CLIENT_MESSAGE_TYPES.canvasLoad:
        console.error(`Could not load canvas: ${error.message}`)
        break
    }
  })

  // API
  const loadCanvas = (id: string) => {
    canvasId.value = id

    getSnapshot()
  }

  return {
    loadCanvas,
    saveNode,
    deleteNode,
  }
}

export type UseCanvasSyncType = ReturnType<typeof useCanvasSync>

export default createSharedComposable(useCanvasSync)
