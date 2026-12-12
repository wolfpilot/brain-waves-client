/**
 * Custom WebSocket close codes sent by the server
 *
 * Since WS does not provide HTTP equivalents to the regular codes
 * (400, 401, 404, etc.), we'll be substituting them for the WS range
 * of 4000-4999 which is reserved for custom applications.
 *
 * e.g. WS 4404 = HTTP 404
 */
export const WS_CLOSE_CODES = {
  invalidCanvasId: 4400,
  canvasNotFound: 4404,
} as const
