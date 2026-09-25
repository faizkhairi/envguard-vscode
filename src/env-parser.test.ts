import { describe, it } from 'node:test'
import * as assert from 'node:assert/strict'
import { extractEnvReferences, parseEnvContent, parseEnvValues, BUILTIN_VARS } from './env-parser'

describe('extractEnvReferences', () => {
  it('detects process.env.VAR references', () => {
    const refs = extractEnvReferences("const url = process.env.DATABASE_URL")
    assert.ok(refs.has('DATABASE_URL'))
  })

  it('detects process.env[\'VAR\'] bracket notation', () => {
    const refs = extractEnvReferences("const key = process.env['API_KEY']")
    assert.ok(refs.has('API_KEY'))
  })

  it('detects import.meta.env.VAR references', () => {
    const refs = extractEnvReferences("const url = import.meta.env.VITE_PUBLIC_URL")
    assert.ok(refs.has('VITE_PUBLIC_URL'))
  })

  it('detects Deno.env.get references', () => {
    const refs = extractEnvReferences("const key = Deno.env.get('DENO_TOKEN')")
    assert.ok(refs.has('DENO_TOKEN'))
  })

  it('detects Python os.environ and os.getenv references', () => {
    const refs = extractEnvReferences("x = os.environ['SMTP_HOST']\ny = os.getenv('DEBUG')")
    assert.ok(refs.has('SMTP_HOST'))
    assert.ok(refs.has('DEBUG'))
  })

  it('detects Go os.Getenv references', () => {
    const refs = extractEnvReferences('key := os.Getenv("GO_ENV")')
    assert.ok(refs.has('GO_ENV'))
  })

  it('returns an empty set when there are no references', () => {
    const refs = extractEnvReferences('const x = 1')
    assert.equal(refs.size, 0)
  })

  it('collects multiple distinct references without duplicates', () => {
    const refs = extractEnvReferences(
      "process.env.A\nprocess.env.A\nprocess.env.B"
    )
    assert.equal(refs.size, 2)
  })
})

describe('parseEnvContent', () => {
  it('maps var names to their 0-indexed line number', () => {
    const vars = parseEnvContent('DATABASE_URL=postgres://localhost\nAPI_KEY=sk-123')
    assert.equal(vars.get('DATABASE_URL'), 0)
    assert.equal(vars.get('API_KEY'), 1)
  })

  it('skips blank lines and comments', () => {
    const vars = parseEnvContent('# comment\n\nJWT_SECRET=abc')
    assert.equal(vars.size, 1)
    assert.equal(vars.get('JWT_SECRET'), 2)
  })

  it('ignores keys that are not SCREAMING_SNAKE_CASE', () => {
    const vars = parseEnvContent('lowercase_key=x\nVALID_KEY=y')
    assert.equal(vars.size, 1)
    assert.ok(vars.has('VALID_KEY'))
  })
})

describe('parseEnvValues', () => {
  it('parses key=value pairs and strips surrounding quotes', () => {
    const vars = parseEnvValues('API_KEY="sk-12345"\nREDIS_URL=\'redis://localhost:6379\'')
    assert.equal(vars.get('API_KEY'), 'sk-12345')
    assert.equal(vars.get('REDIS_URL'), 'redis://localhost:6379')
  })

  it('treats a key with no value as an empty string', () => {
    const vars = parseEnvValues('JWT_SECRET=')
    assert.equal(vars.get('JWT_SECRET'), '')
  })

  it('skips blank lines and comments', () => {
    const vars = parseEnvValues('# a comment\n\nDATABASE_URL=postgres://localhost')
    assert.equal(vars.size, 1)
  })
})

describe('BUILTIN_VARS', () => {
  it('includes common runtime built-ins', () => {
    assert.ok(BUILTIN_VARS.has('NODE_ENV'))
    assert.ok(BUILTIN_VARS.has('PATH'))
  })
})
