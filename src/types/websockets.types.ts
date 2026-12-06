// Types
import type { PrimitiveType } from "@ts/primitives.types"

export interface NodeData {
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
export interface ClientNodeUpsertMsg {
  node: NodeData
  requestId: string
  type: "node.upsert"
}

export interface ClientNodeDeleteMsg {
  id: string
  requestId: string
  type: "node.delete"
}

export type ClientMessage = ClientNodeUpsertMsg | ClientNodeDeleteMsg

// SERVER

/**
 * `error.requestId` is `null` when the server cannot deserialize the message.
 */
export interface ServerCanvasSnapshotMsg {
  nodes: NodeData[]
  type: "canvas.snapshot"
}

export interface ServerAckMsg {
  requestId: string
  type: "ack"
}

export interface ServerErrorMsg {
  message: string
  requestId: string | null
  type: "error"
}

export type ServerMessage = ServerCanvasSnapshotMsg | ServerAckMsg | ServerErrorMsg
