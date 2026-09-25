import { readFileSync, readdirSync, statSync, existsSync } from 'fs'
import { join, extname } from 'path'
import { extractEnvReferences, parseEnvContent, parseEnvValues, BUILTIN_VARS } from './env-parser'

const SCAN_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.vue', '.svelte', '.astro',
  '.py', '.rb', '.go', '.rs', '.java', '.kt',
])

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.output', '.nuxt', '.next',
  'coverage', '.turbo', '.cache', 'vendor', '__pycache__',
])

/**
 * Scan workspace source files for env var references.
 */
export function scanWorkspace(workspaceRoot: string, includeBuiltins: boolean): Set<string> {
  const refs = new Set<string>()

  function walk(dir: string): void {
    let entries: string[]
    try {
      entries = readdirSync(dir)
    } catch {
      return
    }

    for (const entry of entries) {
      if (IGNORE_DIRS.has(entry) || entry.startsWith('.')) continue

      const fullPath = join(dir, entry)
      let stat
      try {
        stat = statSync(fullPath)
      } catch {
        continue
      }

      if (stat.isDirectory()) {
        walk(fullPath)
      } else if (stat.isFile() && SCAN_EXTENSIONS.has(extname(entry))) {
        scanFile(fullPath, refs)
      }
    }
  }

  walk(workspaceRoot)

  if (!includeBuiltins) {
    for (const b of BUILTIN_VARS) {
      refs.delete(b)
    }
  }

  return refs
}

function scanFile(filePath: string, refs: Set<string>): void {
  let content: string
  try {
    content = readFileSync(filePath, 'utf-8')
  } catch {
    return
  }

  for (const name of extractEnvReferences(content)) {
    refs.add(name)
  }
}

/**
 * Parse a .env file into a map of var names to line numbers.
 */
export function parseEnvDocument(text: string): Map<string, number> {
  return parseEnvContent(text)
}

/**
 * Parse a .env file from disk.
 */
export function parseEnvFile(filePath: string): Map<string, string> {
  if (!existsSync(filePath)) return new Map()

  let content: string
  try {
    content = readFileSync(filePath, 'utf-8')
  } catch {
    return new Map()
  }

  return parseEnvValues(content)
}
