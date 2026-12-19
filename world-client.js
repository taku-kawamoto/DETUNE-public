// World App native transport only. The local simulation never loads IDKit.
export async function verifyWorld(post) {
  if (!window.WorldApp) throw new Error('Open this Mini App inside World App.')
  const {signal, ...config} = await post('/world/request', {})
  if (!window.IDKit) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = '/idkit.global.js'
      script.onload = resolve
      script.onerror = () => reject(new Error('Install IDKit on the server first.'))
      document.head.append(script)
    })
  }
  const sdk = window.IDKit
  const request = await sdk.request(config).preset(sdk.proofOfHuman({signal}))
  const result = await request.pollUntilCompletion({timeout: 240000})
  if (!result.success) throw new Error('World ID check did not complete.')
  return post('/world/verify', result.result)
}
