const { initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore } = require('firebase-admin/firestore')

let services

function firebase() {
  if (services) return services

  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT
  let config

  if (emulator || process.env.FIRESTORE_EMULATOR_HOST) {
    if (!emulator || !process.env.FIRESTORE_EMULATOR_HOST ||
        !projectId?.startsWith('demo-') || process.env.NODE_ENV === 'production') {
      throw Error('Local play requires both emulators and a demo project. Run npm run dev.')
    }

    config = { projectId, apiKey: 'demo-key', authDomain: projectId + '.firebaseapp.com', emulator }
  } else {
    const { FIREBASE_API_KEY: apiKey, FIREBASE_AUTH_DOMAIN: authDomain, FIREBASE_APP_ID: appId } = process.env
    if (!projectId || projectId.startsWith('demo-') || !apiKey || !authDomain || !appId) {
      throw Error('Configure the Firebase web app and Application Default Credentials, or run npm run dev.')
    }

    config = { projectId, apiKey, authDomain, appId }
  }

  const app = initializeApp({ projectId })
  services = { config, auth: getAuth(app), db: getFirestore(app) }
  return services
}

module.exports = { firebase }
