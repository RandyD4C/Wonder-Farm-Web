const { createServer } = require('node:net')

// An existing server still serves dist/account.js from disk. Rebuilding it
// before that server stops can pair the new client with an older farm API.
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 8000)
const probe = createServer()

probe.once('error', error => {
  if (error.code !== 'EADDRINUSE') throw error

  console.error(`Port ${port} is already in use. Wonder Farm did not rebuild or restart.`)
  console.error('If Wonder Farm is running, press Enter in its terminal and wait for Export complete.')
  console.error('Then run npm run dev again (npm.cmd run dev in PowerShell).')
  process.exitCode = 1
})

probe.listen(port, host, () => probe.close())
