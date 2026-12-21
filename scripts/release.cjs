const fs = require('node:fs')
const path = require('node:path')
const { Script } = require('node:vm')

function copy(file, directory, name = file) {
  if (fs.realpathSync(file) !== path.resolve(file)) {
    throw Error('Refusing to publish a linked file: ' + file)
  }

  const destination = path.join(directory, name)
  fs.mkdirSync(path.dirname(destination), { recursive: true })
  fs.copyFileSync(file, destination)
}

function prepareWeb(directory) {
  const files = [
    'index.html',
    'admin.html',
    'manifest.webmanifest',
    'dist/account.js',
    'dist/admin.js',
    'src/art/battle.webp',
    'src/art/battle-portrait.webp',
    'src/art/icon-180.png',
    'src/art/icon-192.png',
    'src/art/icon-512.png',
    'src/art/icon-maskable.png',
    ...fs.globSync(['src/**/*.js', 'styles/*.css']),
  ]

  for (const file of files) {
    copy(file, directory)
    if (file.endsWith('.js')) {
      new Script(fs.readFileSync(path.join(directory, file), 'utf8'), { filename: file })
    }
  }

  for (const entry of ['index.html', 'admin.html']) {
    const page = fs.readFileSync(path.join(directory, entry), 'utf8')
    for (const [, file] of page.matchAll(/(?:src|href)=["']((?:src|styles|dist)\/[^"'?#]+)/g)) {
      if (!fs.existsSync(path.join(directory, file))) throw Error('Missing game asset: ' + file)
    }
  }
}

function prepareServer(directory) {
  const files = [
    'package.json',
    'package-lock.json',
    'scripts/firebase.cjs',
    'server.cjs',
    'bazaar.cjs',
    'src/social/visit.js',
    'src/fifth/catalog.js',
    'src/fifth/geometry.js',
    'src/fifth/outing-rules.js',
    'src/fifth/kitchen-rules.js',
    'src/fifth/fishing-rules.js',
    'src/fifth/ocean-rules.js',
    'src/fifth/support.js',
    ...require('../server/game.cjs').files,
    ...fs.globSync(['server/*.cjs', 'server/payments/*.cjs']),
  ]

  for (const file of files) copy(file, directory)
  copy('scripts/Dockerfile', directory, 'Dockerfile')

  // Load the packaged dependency tree without opening a port or connecting to Firebase.
  require(path.join(directory, 'server.cjs'))
}

function prepareRelease(target) {
  if (!['all', 'web', 'server'].includes(target)) throw Error('Unknown deployment target')

  fs.mkdirSync('dist', { recursive: true })
  const release = fs.mkdtempDisposableSync(path.resolve('dist', 'release-'))
  try {
    if (target !== 'server') prepareWeb(path.join(release.path, 'public'))
    if (target !== 'web') prepareServer(path.join(release.path, 'api'))
    return release
  } catch (error) {
    release.remove()
    throw error
  }
}

module.exports = { prepareRelease }
