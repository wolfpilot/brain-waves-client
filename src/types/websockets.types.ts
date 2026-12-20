// Types
import type { PrimitiveType } from "@ts/primitives.types"

export const SERVER_MESSAGE_TYPES = {
  canvasSnapshot: "canvas.snapshot",
  ack: "ack",
  error: "error",
} as const
export type ServerMessageTypes = (typeof SERVER_MESSAGE_TYPES)[keyof typeof SERVER_MESSAGE_TYPES]

export const CLIENT_MESSAGE_TYPES = {
  canvasLoad: "canvas.load",
  nodeUpsert: "node.upsert",
  nodeDelete: "node.delete",
} as const

export type ClientMessageTypes = (typeof CLIENT_MESSAGE_TYPES)[keyof typeof CLIENT_MESSAGE_TYPES]

export interface NodeDTO {
  id: string
  type: PrimitiveType
  zIndex: number
  x: number
  y: number
  width: number
  height: number
}

// CLIENT

/**
 * With each message, the client generates a `requestId` that is then
 * echoed back by the server with a matching `ack` or `error`.
 *
 * Because WebSockets are an "open" connection, the client may send several
 * messages before any reply arrives.
 *
 * The client then uses the id to identify which reply belongs to which request.
 */
export interface ClientCanvasLoadMsg {
  canvasId: string
  requestId: string
  type: typeof CLIENT_MESSAGE_TYPES.canvasLoad
}

export interface ClientNodeUpsertMsg {
  node: NodeDTO
  requestId: string
  type: typeof CLIENT_MESSAGE_TYPES.nodeUpsert
}

export interface ClientNodeDeleteMsg {
  nodeId: string
  requestId: string
  type: typeof CLIENT_MESSAGE_TYPES.nodeDelete
}

export type ClientMessage = ClientCanvasLoadMsg | ClientNodeUpsertMsg | ClientNodeDeleteMsg

// SERVER
export interface ServerCanvasSnapshotMsg {
  nodes: NodeDTO[]
  requestId: string
  type: typeof SERVER_MESSAGE_TYPES.canvasSnapshot
}

export interface ServerAckMsg {
  requestId: string
  type: typeof SERVER_MESSAGE_TYPES.ack
}

export interface ServerErrorMsg {
  message: string
  // `error.requestId` is `null` when the server cannot deserialize the message.
  requestId: string | null
  type: typeof SERVER_MESSAGE_TYPES.error
}

export type ServerMessage = ServerCanvasSnapshotMsg | ServerAckMsg | ServerErrorMsg

// CLIENT-SIDE ONLY
export interface FailedRequest {
  request: ClientMessage
  error: ServerErrorMsg
}

// Typeguards
export const isServerMessage = (val: unknown): val is ServerMessage =>
  typeof val === "object" &&
  val !== null &&
  "type" in val &&
  Object.values(SERVER_MESSAGE_TYPES).includes(val.type as ServerMessage["type"])
