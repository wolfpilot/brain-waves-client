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

  // Listeners
  watch(webSocket.isConnected, (isConnected) => {
    if (!isConnected) return

    getSnapshot()
  })

  webSocket.onSnapshot((msg) => {
    engineStore.replaceNodes(msg.nodes.map((dto) => CanvasNode.fromDTO(dto)))
  })

  // API
  const loadCanvas = (id: string) => {
    canvasId.value = id

    getSnapshot()
  }

  return {
    loadCanvas,
  }
}

export default createSharedComposable(useCanvasSync)
