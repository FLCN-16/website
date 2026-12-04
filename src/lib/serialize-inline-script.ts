export function serializeJsonForInlineScript(value: unknown): string {
  const json = JSON.stringify(value)
  if (json === undefined) throw new TypeError("Value cannot be serialized as JSON.")

  return json.replace(/[<>&]/g, (character) => {
    switch (character) {
      case "<":
        return "\\u003c"
      case ">":
        return "\\u003e"
      case "&":
        return "\\u0026"
      default:
        return character
    }
  })
}
