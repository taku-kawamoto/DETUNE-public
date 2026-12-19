// Fictional, disposable state for the static demo. Never use for real trades.
import { seed, runDemo } from '../core.mjs'
import { initial, sample } from '../samples.mjs'

let root, exercise
export function openScene(name) {
  return initial(name)
}
export async function post(path, body) {
  const mode = 'simulated'
  if (path === '/world/simulate') {
    root ??= seed()
    return {proof: mode}
  }
  if (path === '/api') {
    if (!root && body.op) throw Error('Start the simulation first.')
    return { mode, local: true, proof: root ? mode : null,
      ...(root ? runDemo(root, body) : {}) }
  }
  const scene = /^\/sample\/(buyer|seller|ports|cafe)$/.exec(path)?.[1]
  if (!scene) throw Error('Unknown practice scene')
  const {data,result} = sample(scene, exercise, body)
  exercise = data
  return result
}
