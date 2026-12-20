const fs = require('node:fs')
const path = require('node:path')
const spawn = require('cross-spawn')
const { hosting } = require('../firebase.hosting.json')
const { prepareRelease } = require('./release.cjs')

const project = hosting.site
const origin = 'https://' + project + '.web.app'
const { serviceId, region } = hosting.rewrites[0].run
const projectFlag = '--project=' + project
const regionFlag = '--region=' + region
const builder = 'wonder-farm-build@' + project + '.iam.gserviceaccount.com'
const runtime = 'wonder-farm-api@' + project + '.iam.gserviceaccount.com'

function cloudCli() {
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    const local = path.join(
      process.env.LOCALAPPDATA, 'Google', 'Cloud SDK', 'google-cloud-sdk', 'bin', 'gcloud.cmd',
    )
    if (fs.existsSync(local)) return local
  }

  return 'gcloud'
}

function command(program, args, capture = false) {
  const result = spawn.sync(program, args, {
    encoding: 'utf8',
    stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
    windowsHide: true,
  })

  if (result.error?.code === 'ENOENT') {
    throw Error('Missing Google Cloud CLI. Install gcloud and run gcloud auth login.')
  }

  if (result.error) throw result.error

  if (result.status !== 0) {
    if (capture && result.stdout) console.error(result.stdout.trim())
    if (program === process.execPath) {
      throw Error('Firebase CLI failed. Check project access with node scripts/firebase.cjs login:list.')
    }

    if (capture) {
      throw Error('Check gcloud auth list, project permissions and Steps 3 and 4 in the hosting guide.')
    }

    throw Error(
      'Cloud Run deployment failed. See the error above. Step 3 grants Cloud Run Builder to ' +
      'wonder-farm-build and Cloud Datastore User to wonder-farm-api.',
    )
  }

  return result.stdout?.trim()
}

function checkSetup(gcloud, run) {
  const services = run(gcloud, [
    'services', 'list', '--enabled', projectFlag, '--quiet', '--format=value(config.name)',
  ], true).split(/\r?\n/)
  const missing = ['run', 'cloudbuild', 'artifactregistry', 'iam']
    .map(name => name + '.googleapis.com')
    .filter(name => !services.includes(name))

  if (missing.length) throw Error('Complete Step 3 to enable ' + missing.join(', '))

  const accounts = run(gcloud, [
    'iam', 'service-accounts', 'list', projectFlag, '--quiet', '--format=value(email)',
  ], true).split(/\r?\n/)
  for (const account of [builder, runtime]) {
    if (!accounts.includes(account)) throw Error('Complete Step 3 to create ' + account)
  }
}

async function request(url, options) {
  try {
    return await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000), ...options })
  } catch (error) {
    throw Error('Could not verify ' + url + '. ' + error.message)
  }
}

async function checkApi(base) {
  const config = await request(base + '/api/config')
  if (!config.ok) throw Error('Could not read the Firebase configuration. HTTP ' + config.status)

  const settings = await config.json()
  if (settings.projectId !== project || settings.emulator) {
    throw Error('The API is not connected to the live ' + project + ' project.')
  }

  for (const route of ['/api/farm', '/api/save', '/api/island']) {
    const response = await request(base + route, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: '{}',
    })

    if (response.status !== 401 || (await response.json()).error !== 'unauthorized') {
      throw Error('Expected a signed-out request to ' + route + ' to return 401. Got ' + response.status + '.')
    }
  }
}

async function checkWebsite(directory) {
  for (const file of ['index.html', 'dist/account.js']) {
    const url = file === 'index.html' ? origin + '/' : origin + '/' + file
    const response = await request(url, { cache: 'no-store' })
    const expected = fs.readFileSync(path.join(directory, file))
    if (!response.ok || !Buffer.from(await response.arrayBuffer()).equals(expected)) {
      throw Error('The published file does not match this build yet. Check ' + url)
    }
  }

  await checkApi(origin)
}

async function publish(target, directory, run) {
  const web = target !== 'server'
  const server = target !== 'web'
  const firebase = ['scripts/firebase.cjs', projectFlag, '--non-interactive']
  const publicDir = path.relative(process.cwd(), path.join(directory, 'public'))

  // Check Hosting access before updating the API in a combined release.
  if (web) {
    const result = run(process.execPath, [...firebase, 'hosting:sites:list', '--json'], true)
    const sites = JSON.parse(result).result.sites
    if (!sites.some(site => site.defaultUrl === origin)) throw Error('Firebase Hosting site missing: ' + origin)
  }

  if (server) {
    const gcloud = cloudCli()
    checkSetup(gcloud, run)

    const flags = [projectFlag, regionFlag, '--quiet']
    const url = run(gcloud, [
      'run', 'services', 'describe', serviceId, ...flags, '--format=value(status.url)',
    ], true)
    if (!url?.startsWith('https://')) throw Error('Complete Step 4 to deploy the initial Cloud Run service.')

    run(gcloud, [
      'run', 'deploy', serviceId, ...flags,
      '--source=' + path.join(directory, 'api'),
      '--build-service-account=projects/' + project + '/serviceAccounts/' + builder,
      '--update-env-vars=GAME_ORIGIN=' + origin,
    ])
    await checkApi(url)
  }

  if (web) {
    run(process.execPath, [
      ...firebase, 'deploy', '--only=hosting', '--config=firebase.hosting.json', '--public=' + publicDir,
    ])
    await checkWebsite(publicDir)
  }
}

async function main([target, ...options], run) {
  if (options.length > 1 || (options.length === 1 && options[0] !== '--dry-run')) {
    throw Error('Only --dry-run is supported. No changes published.')
  }

  const release = prepareRelease(target)
  try {
    const label = { web: 'Firebase Hosting', server: 'Cloud Run', all: 'Cloud Run and Firebase Hosting' }[target]
    console.log('Local checks passed for ' + label + '.')
    if (options.includes('--dry-run') || process.env.npm_config_dry_run === 'true') {
      console.log('Dry run complete. No cloud commands were run.')
      return
    }

    console.log('Checking access and publishing to ' + project + '…')
    await publish(target, release.path, run)
    console.log('Verified ' + label + ' for ' + origin)
  } finally {
    release.remove()
  }
}

if (require.main === module) {
  main(process.argv.slice(2), command).catch(error => {
    console.error('Wonder Farm deployment stopped. ' + error.message)
    process.exitCode = 1
  })
}

module.exports = { main, publish }
