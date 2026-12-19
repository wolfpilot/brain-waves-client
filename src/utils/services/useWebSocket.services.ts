import { ref, watch, onUnmounted } from "vue"
import { createEventHook, createSharedComposable, useOnline } from "@vueuse/core"
import { toast } from "vue-sonner"

// Types
import {
  isServerMessage,
  SERVER_MESSAGE_TYPES,
  type ClientMessage,
  type ServerCanvasSnapshotMsg,
  type ServerMessage,
  type FailedRequest,
} from "@ts/websockets.types"

// Config
import {
  MAX_RECONNECT_ATTEMPTS,
  RECONNECT_BACKOFF_FACTOR,
  RECONNECT_INITIAL_DELAY_MS,
  RECONNECT_MAX_DELAY_MS,
} from "@configs/webSocket.config"

// Constants
import { WS_ENDPOINT } from "@constants/api.constants"

// Utils
import { assertExhaustiveGuard } from "@utils/helpers/typeguard.helpers"

// Helpers

/**
 * Returns an exponential backoff timer
 *
 * e.g. 1s, 2s, 4s, 8s... up to the max delay
 */
const getReconnectDelay = (attempt: number): number => {
  const expDelay = RECONNECT_INITIAL_DELAY_MS * Math.pow(RECONNECT_BACKOFF_FACTOR, attempt)
  const delay = Math.min(expDelay, RECONNECT_MAX_DELAY_MS)

  /**
   * Add a semi-randomised jitter to the delay so clients don't all retry
   * at the same time after a server restart.
   *
   * Avoids "thundering herd" situations.
   */
  return delay / 2 + Math.random() * (delay / 2)
}

const useWebSocket = () => {
  const ws = ref<WebSocket | null>(null)
  const isConnected = ref<boolean>(false)

  let allowReconnect: boolean = true
  let reconnectAttempts: number = 0
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let hasNotifiedConnectionIssue: boolean = false

  const isOnline = useOnline()

  // Requests sent to the server that are still waiting for an `ack` or `error`
  const pendingRequests = new Map<string, ClientMessage>()

  const snapshotHook = createEventHook<ServerCanvasSnapshotMsg>()
  const requestErrorHook = createEventHook<FailedRequest>()

  // Notifications

  const notifyReconnecting = () => {
    if (hasNotifiedConnectionIssue) return

    hasNotifiedConnectionIssue = true

    toast.info("Connection lost. Reconnecting...")
  }

  const notifyOffline = () => {
    hasNotifiedConnectionIssue = true

    toast.warning("You appear to be offline. Please reconnect or your changes will not be saved.")
  }

  const notifyUnavailable = () => {
    hasNotifiedConnectionIssue = true

    toast.error("Server unavailable. Please try again or come back later.", {
      duration: Infinity,
      action: {
        label: "Retry",
        onClick: () => resetAndReconnect(),
      },
    })
  }

  const notifyReconnected = () => {
    if (!hasNotifiedConnectionIssue) return

    hasNotifiedConnectionIssue = false

    toast.success("Reconnected")
  }

  // Handlers

  const handleServerMessage = (msg: ServerMessage) => {
    switch (msg.type) {
      case SERVER_MESSAGE_TYPES.canvasSnapshot:
        console.log("Received canvas snapshot:", msg.nodes)

        pendingRequests.delete(msg.requestId)
        snapshotHook.trigger(msg)

        break
      case SERVER_MESSAGE_TYPES.ack:
        pendingRequests.delete(msg.requestId)
        break
      case SERVER_MESSAGE_TYPES.error:
        if (!msg.requestId) {
          // A client bug the user can't act on, so no toast
          console.error(`Server could not read a message: ${msg.message}`)
          break
        }

        const request = pendingRequests.get(msg.requestId)

        pendingRequests.delete(msg.requestId)

        if (request) {
          console.error(`Request failed: ${msg.message}`, request)

          // Listeners know what the request meant, so they tell the user
          requestErrorHook.trigger({ error: msg, request })
        }

        break
      default:
        assertExhaustiveGuard(msg)
    }
  }

  const handleOnMessage = (e: MessageEvent<string>) => {
    let data: unknown

    try {
      data = JSON.parse(e.data)
    } catch {
      console.error("Received invalid JSON from server:", e.data)
      return
    }

    if (!isServerMessage(data)) {
      console.error("Received unknown message from server:", data)
      return
    }

    handleServerMessage(data)
  }

  const handleOnClose = () => {
    isConnected.value = false

    // Reset to allow connecting again
    ws.value = null

    if (pendingRequests.size) {
      console.warn("Connection closed with pending requests:", [...pendingRequests.values()])
      pendingRequests.clear()
    }

    console.log("WebSocket connection closed.")

    if (!allowReconnect) return

    if (isOnline.value) {
      notifyReconnecting()
    }

    reconnect()
  }

  // API
  const connect = (): void => {
    if (!WS_ENDPOINT) return

    allowReconnect = true

    if (ws.value) {
      console.warn("WebSocket already connected.")
      return
    }

    ws.value = new WebSocket(WS_ENDPOINT)

    ws.value.onopen = () => {
      isConnected.value = true
      reconnectAttempts = 0

      console.log("WebSocket connection opened.")
      notifyReconnected()
    }

    ws.value.onclose = handleOnClose
    ws.value.onmessage = handleOnMessage

    ws.value.onerror = (error: Event) => {
      console.error("WebSocket error:", error)
    }
  }

  const reconnect = (): void => {
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error("Max number of reconnection attempts reached.")

      if (isOnline.value) {
        notifyUnavailable()
      }

      return
    }

    reconnectTimer = setTimeout(() => {
      reconnectAttempts++

      connect()
    }, getReconnectDelay(reconnectAttempts))
  }

  // Reconnect right away with a fresh backoff, even if previous attempts already gave up
  const resetAndReconnect = (): void => {
    clearTimeout(reconnectTimer)
    reconnectAttempts = 0

    connect()
  }

  const disconnect = (): void => {
    allowReconnect = false

    clearTimeout(reconnectTimer)

    if (!ws.value) {
      console.warn("Cannot disconnect, WebSocket is not connected.")
      return
    }

    // `handleOnClose` resets the state once the connection has actually closed
    ws.value.close()
  }

  const send = (msg: ClientMessage): void => {
    if (!isConnected.value || !ws.value) {
      console.warn("Cannot send message, WebSocket is not connected.", msg)

      // The change only exists locally and will be lost on the next snapshot
      toast.warning("Not connected: your change could not be saved.")

      return
    }

    pendingRequests.set(msg.requestId, msg)

    ws.value.send(JSON.stringify(msg))
  }

  // Listeners
  watch(isOnline, (online) => {
    if (!allowReconnect) return

    if (!online) {
      notifyOffline()
      return
    }

    // The socket may survive a short network drop, so there's nothing to reconnect
    if (isConnected.value) {
      notifyReconnected()
      return
    }

    resetAndReconnect()
  })

  // Cleanup
  onUnmounted(() => {
    disconnect()
  })

  return {
    isConnected,
    connect,
    disconnect,
    send,
    onSnapshot: snapshotHook.on,
    onRequestError: requestErrorHook.on,
  }
}

export type UseWebSocketType = ReturnType<typeof useWebSocket>

export default createSharedComposable(useWebSocket)
