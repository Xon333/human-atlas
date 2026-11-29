import {createHash} from 'node:crypto';

/** Git blob SHA-1 over the exact bytes, including any final newline.
 * @param {Uint8Array} bytes
 */
export function gitBlobSha(bytes) {
  return createHash('sha1').update(`blob ${bytes.byteLength}\0`).update(bytes).digest('hex');
}
