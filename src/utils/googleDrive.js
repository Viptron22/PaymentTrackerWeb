// Google OAuth2 + Drive API integration
// Uses Google Identity Services (GSI) + GAPI

const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.appdata',
  'profile',
  'email'
].join(' ')

const DRIVE_FILE_NAME = 'paytrack-data.json'
const DRIVE_FOLDER_NAME = 'PayTrack Backups'

let tokenClient = null
let gapiInited = false
let gsiInited = false
let accessToken = null

// ─── INIT ──────────────────────────────────────────────────────────────────

export function initGoogleServices(clientId, apiKey, onReady) {
  let readyCount = 0
  const checkReady = () => { readyCount++; if (readyCount === 2) onReady?.() }

  // Load GAPI
  const loadGapi = () => {
    window.gapi.load('client', async () => {
      await window.gapi.client.init({
        apiKey,
        discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
      })
      gapiInited = true
      checkReady()
    })
  }

  // Load GSI token client
  const loadGsi = () => {
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      callback: '',  // set per-call
    })
    gsiInited = true
    checkReady()
  }

  if (window.gapi) loadGapi()
  else window.addEventListener('gapi-loaded', loadGapi)

  if (window.google?.accounts) loadGsi()
  else window.addEventListener('gsi-loaded', loadGsi)

  // Poll for library loads
  const poll = setInterval(() => {
    if (window.gapi && !gapiInited) loadGapi()
    if (window.google?.accounts && !gsiInited) loadGsi()
    if (gapiInited && gsiInited) clearInterval(poll)
  }, 200)
}

// ─── SIGN IN ───────────────────────────────────────────────────────────────

export function signInWithGoogle() {
  return new Promise((resolve, reject) => {
    if (!gsiInited || !gapiInited) {
      reject(new Error('Google services not initialized'))
      return
    }
    tokenClient.callback = async (resp) => {
      if (resp.error) { reject(new Error(resp.error)); return }
      accessToken = resp.access_token
      window.gapi.client.setToken({ access_token: accessToken })

      // Get user profile
      try {
        const profileRes = await fetch(
          'https://www.googleapis.com/oauth2/v3/userinfo',
          { headers: { Authorization: `Bearer ${accessToken}` } }
        )
        const profile = await profileRes.json()
        resolve({ accessToken, profile })
      } catch {
        resolve({ accessToken, profile: {} })
      }
    }
    tokenClient.requestAccessToken({ prompt: 'consent' })
  })
}

export function signOut() {
  if (accessToken) {
    window.google?.accounts.oauth2.revoke(accessToken)
    accessToken = null
    window.gapi?.client?.setToken(null)
  }
}

export function isSignedIn() { return !!accessToken }

export function setStoredToken(token) {
  accessToken = token
  if (token && window.gapi?.client) window.gapi.client.setToken({ access_token: token })
}

// ─── DRIVE OPERATIONS ──────────────────────────────────────────────────────

async function findOrCreateFolder() {
  const res = await window.gapi.client.drive.files.list({
    q: `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: 'files(id,name)',
    spaces: 'drive',
  })
  const files = res.result.files || []
  if (files.length > 0) return files[0].id

  const folder = await window.gapi.client.drive.files.create({
    resource: {
      name: DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    },
    fields: 'id',
  })
  return folder.result.id
}

async function findDataFile(folderId) {
  const res = await window.gapi.client.drive.files.list({
    q: `name='${DRIVE_FILE_NAME}' and '${folderId}' in parents and trashed=false`,
    fields: 'files(id,name,modifiedTime)',
    spaces: 'drive',
  })
  const files = res.result.files || []
  return files.length > 0 ? files[0] : null
}

/**
 * Save all app data to Google Drive as JSON
 */
export async function saveToGoogleDrive(data) {
  if (!accessToken) throw new Error('Not signed in')

  const json = JSON.stringify({ ...data, lastSaved: new Date().toISOString() }, null, 2)
  const blob = new Blob([json], { type: 'application/json' })

  const folderId = await findOrCreateFolder()
  const existingFile = await findDataFile(folderId)

  const metadata = { name: DRIVE_FILE_NAME, mimeType: 'application/json' }
  if (!existingFile) metadata.parents = [folderId]

  const form = new FormData()
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }))
  form.append('file', blob)

  const url = existingFile
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=multipart`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart'

  const res = await fetch(url, {
    method: existingFile ? 'PATCH' : 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form,
  })

  if (!res.ok) throw new Error(`Drive save failed: ${res.status}`)
  return await res.json()
}

/**
 * Load app data from Google Drive
 */
export async function loadFromGoogleDrive() {
  if (!accessToken) throw new Error('Not signed in')

  const folderId = await findOrCreateFolder()
  const file = await findDataFile(folderId)
  if (!file) return null

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )
  if (!res.ok) throw new Error(`Drive load failed: ${res.status}`)
  return await res.json()
}

/**
 * List all backup files in Drive
 */
export async function listDriveBackups() {
  if (!accessToken) return []
  const folderId = await findOrCreateFolder()
  const res = await window.gapi.client.drive.files.list({
    q: `'${folderId}' in parents and trashed=false`,
    fields: 'files(id,name,modifiedTime,size)',
    orderBy: 'modifiedTime desc',
  })
  return res.result.files || []
}
