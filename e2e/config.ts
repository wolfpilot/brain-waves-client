/**
 * The server the e2e tests run against.
 *
 * Vite's env files cannot be loaded in the Playwright (Node) runner,
 * so the default mirrors `.env.development`.
 */
export const WS_ENDPOINT = process.env.VITE_WS_ENDPOINT || "ws://127.0.0.1:8080/ws"

// e.g. ws://127.0.0.1:8080/ws  -> http://127.0.0.1:8080
const wsUrl = new URL(WS_ENDPOINT)
const httpProtocol = wsUrl.protocol === "wss:" ? "https:" : "http:"

export const SERVER_URL = `${httpProtocol}//${wsUrl.host}`
