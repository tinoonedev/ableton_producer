import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function forgePaths(env = process.env) {
  return {
    core: env.DRUMFORGE_CORE ? resolve(env.DRUMFORGE_CORE) : fileURLToPath(new URL('./drums/drumforge-core.js', import.meta.url)),
    bassDir: env.BASSFORGE_DIR ? resolve(env.BASSFORGE_DIR) : fileURLToPath(new URL('./bass', import.meta.url))
  }
}

// Inventory and other non-Forge commands can run without loading an instrument.
const require = createRequire(import.meta.url)
export function forgeCore() {
  return require(forgePaths().core)
}
