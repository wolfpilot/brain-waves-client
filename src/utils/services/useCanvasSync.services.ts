import { useEngineStore } from "@stores/engine.stores"
import useWebSocket from "./useWebSocket.services"
import { CanvasNode } from "@utils/canvas/nodes"
import { createSharedComposable } from "@vueuse/core"

const useCanvasSync = () => {
  const webSocket = useWebSocket()

  const engineStore = useEngineStore()

  webSocket.onSnapshot((msg) => {
    engineStore.replaceNodes(msg.nodes.map((dto) => CanvasNode.fromDTO(dto)))
  })

  return {
    connect: webSocket.connect,
    isConnected: webSocket.isConnected,
  }
}

export default createSharedComposable(useCanvasSync)
