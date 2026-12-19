const test = require('node:test')
const assert = require('node:assert/strict')
const { signingEnvironment } = require('../scripts/signing-env.cjs')

test('unsigned mac builds omit empty signing variables', () => {
  const source = { CSC_LINK: '', CSC_KEY_PASSWORD: '', APPLE_ID: '', APPLE_APP_SPECIFIC_PASSWORD: '', APPLE_TEAM_ID: '', PATH: 'path' }
  const env = signingEnvironment(source, 'darwin')
  assert.deepEqual(env, { PATH: 'path', CSC_IDENTITY_AUTO_DISCOVERY: 'false' })
  assert.equal(source.CSC_LINK, '')
})

test('signed mac builds preserve credentials and enable discovery', () => {
  const source = { CSC_LINK: 'certificate', CSC_KEY_PASSWORD: 'password', APPLE_ID: 'id', APPLE_APP_SPECIFIC_PASSWORD: 'secret', APPLE_TEAM_ID: 'team' }
  assert.deepEqual(signingEnvironment(source, 'darwin'), { ...source, CSC_IDENTITY_AUTO_DISCOVERY: 'true' })
})

test('partial mac signing credentials fail before packaging', () => {
  assert.throws(() => signingEnvironment({ CSC_LINK: 'certificate', APPLE_ID: '  ' }, 'darwin'), /Incomplete macOS signing credentials/)
})

test('Linux environment keeps unrelated signing variables', () => {
  assert.deepEqual(signingEnvironment({ CSC_LINK: '' }, 'linux'), { CSC_LINK: '', CSC_IDENTITY_AUTO_DISCOVERY: 'false' })
})
