export const MouseKeyToValue = {
  0: "left",
  1: "middle",
  2: "right",
} as const

export type MouseBtnKeys = keyof typeof MouseKeyToValue
export type MouseBtnValuesTypes = (typeof MouseKeyToValue)[MouseBtnKeys]

/**
 * Keyboard keys as reported by `KeyboardEvent.key`
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_key_values
 */
export const KEYS = {
  delete: "Delete",
  backspace: "Backspace",
  escape: "Escape",
} as const
