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
}

export default createSharedComposable(useCanvasSync)
