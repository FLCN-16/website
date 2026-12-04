export interface LexicalCodeChild {
  type?: string
  text?: string
}

/**
 * Reconstruct the raw source text of a Lexical `code` node from its children.
 * Programmatic content stores a single text node with embedded "\n"; editor
 * content may use `linebreak` nodes between text/`code-highlight` nodes.
 */
export function lexicalCodeText(node: { children?: LexicalCodeChild[] }): string {
  const children = node?.children
  if (!Array.isArray(children)) return ""
  let out = ""
  for (const child of children) {
    if (child?.type === "linebreak") out += "\n"
    else if (typeof child?.text === "string") out += child.text
  }
  return out
}
