export const MAX_RECONNECT_ATTEMPTS = 5

// First retry
export const RECONNECT_INITIAL_DELAY_MS = 1000

// Each retry waits this much longer than the previous one
export const RECONNECT_BACKOFF_FACTOR = 2

// Never wait longer than this between retries
export const RECONNECT_MAX_DELAY_MS = 30_000
