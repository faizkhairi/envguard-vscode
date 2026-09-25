/**
 * Pure env-var parsing and scanning logic, with no VS Code or filesystem
 * dependency, so it can be unit tested directly with node:test.
 */

export const ENV_PATTERNS: RegExp[] = [
  /process\.env\.([A-Z][A-Z0-9_]*)/g,
  /process\.env\[['"]([A-Z][A-Z0-9_]*)['"]\]/g,
  /import\.meta\.env\.([A-Z][A-Z0-9_]*)/g,
  /Deno\.env\.get\(['"]([A-Z][A-Z0-9_]*)['"]\)/g,
  /os\.environ\[['"]([A-Z][A-Z0-9_]*)['"]\]/g,
  /os\.(?:getenv|environ\.get)\(['"]([A-Z][A-Z0-9_]*)['"]/g,
  /os\.Getenv\(['"]([A-Z][A-Z0-9_]*)['"]\)/g,
]

export const BUILTIN_VARS = new Set([
  'NODE_ENV', 'PATH', 'HOME', 'USER', 'SHELL', 'TERM', 'LANG',
  'PWD', 'HOSTNAME', 'PORT', 'HOST', 'CI', 'TZ',
])

/**
 * Extract env var references from a single file's source content.
 * Pure. No filesystem access.
 */
export function extractEnvReferences(content: string): Set<string> {
  const refs = new Set<string>()

  for (const pattern of ENV_PATTERNS) {
    pattern.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = pattern.exec(content)) !== null) {
      if (match[1]) refs.add(match[1])
    }
  }

  return refs
}

/**
 * Parse `.env`-style content into a map of var name to 0-indexed line number.
 * Pure. No filesystem access.
 */
export function parseEnvContent(text: string): Map<string, number> {
  const vars = new Map<string, number>()
  const lines = text.split('\n')

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.startsWith('#')) continue

    const eqIndex = line.indexOf('=')
    if (eqIndex === -1) continue

    const key = line.slice(0, eqIndex).trim()
    if (/^[A-Z][A-Z0-9_]*$/.test(key)) {
      vars.set(key, i)
    }
  }

  return vars
}

/**
 * Parse `.env`-style content into a map of var name to value (quotes stripped).
 * Pure. No filesystem access.
 */
export function parseEnvValues(content: string): Map<string, string> {
  const vars = new Map<string, string>()
  const lines = content.split('\n')

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue

    const eqIndex = line.indexOf('=')
    if (eqIndex === -1) continue

    const key = line.slice(0, eqIndex).trim()
    let value = line.slice(eqIndex + 1).trim()

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (/^[A-Z][A-Z0-9_]*$/.test(key)) {
      vars.set(key, value)
    }
  }

  return vars
}
