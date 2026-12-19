const { spawnSync } = require('node:child_process')
const { existsSync } = require('node:fs')
const { delimiter, dirname, join } = require('node:path')

// The web SDK needs a newer Node than the server. Keep local runtime choices
// inside this process and its children, including the Firebase CLI's server.
if (existsSync('.env.runtime')) process.loadEnvFile('.env.runtime')

const node = process.env.WONDER_FARM_NODE || process.execPath
const javaHome = process.env.WONDER_FARM_JAVA_HOME
const paths = [dirname(node)]

if (javaHome) {
  process.env.JAVA_HOME = javaHome
  paths.push(join(javaHome, 'bin'))
}

process.env.PATH = [...paths, process.env.PATH].join(delimiter)

function run(args) {
  const result = spawnSync(node, args, { stdio: 'inherit' })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}

if (process.argv[2] === 'install') {
  if (process.env.NODE_ENV !== 'production') {
    run([process.env.npm_execpath, 'ci', '--prefix', 'client'])
  }
} else {
  // On Windows, loading the CLI's optional re2.node locks it against npm ci.
  // The Auth and Firestore emulators work with the CLI's JavaScript fallback.
  const flags = process.platform === 'win32' ? ['--no-addons'] : []
  const cli = require.resolve('firebase-tools/lib/bin/firebase.js')
  run([...flags, cli, ...process.argv.slice(2)])
}
