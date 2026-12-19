const MAC_SIGNING_KEYS = ['CSC_LINK', 'CSC_KEY_PASSWORD', 'APPLE_ID', 'APPLE_APP_SPECIFIC_PASSWORD', 'APPLE_TEAM_ID']

function signingEnvironment(source, platform) {
  const env = { ...source }
  if (platform === 'darwin') {
    // GitHub supplies missing secrets as empty strings. electron-builder treats an
    // empty certificate link as a path to the working directory.
    for (const key of MAC_SIGNING_KEYS) if (!env[key]?.trim()) delete env[key]
    const configured = MAC_SIGNING_KEYS.filter(key => env[key])
    if (configured.length && configured.length !== MAC_SIGNING_KEYS.length) {
      throw new Error('Incomplete macOS signing credentials')
    }
  }
  env.CSC_IDENTITY_AUTO_DISCOVERY = env.CSC_LINK ? 'true' : 'false'
  return env
}

module.exports = { signingEnvironment }
