// Config
import { SERVER_URL } from "./config.js"

/**
 * Runs once before all tests.
 *
 * The e2e tests need a running server, so fail fast if none can be found.
 */
const globalSetup = async () => {
  try {
    const res = await fetch(`${SERVER_URL}/health`)

    if (res.ok) return

    throw new Error(`GET /health responded with ${res.status}`)
  } catch (error) {
    throw new Error(`Server is not reachable at ${SERVER_URL}.\n\nError: ${error}`)
  }
}

export default globalSetup
