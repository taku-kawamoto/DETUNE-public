import {sha256} from '@noble/hashes/sha256'
import {bytesToHex} from '@noble/hashes/utils'
export function createHash(name){
 if(name!=='sha256')throw Error('Unsupported digest')
 return {update(value){return {digest(format){
   if(format!=='hex')throw Error('Unsupported format')
   return bytesToHex(sha256(new TextEncoder().encode(value)))
 }}}}
}
