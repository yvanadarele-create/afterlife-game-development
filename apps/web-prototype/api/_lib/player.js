// Who is playing, without accounts. Each browser holds a random player code (see js/shop.js), sent
// only in the x-player-key header. The server works with its hash, so the code is never stored.
import { sha256 } from './http.js';

export const PLAYER_KEY_RE = /^[A-Z2-7]{32}$/; // 160 random bits, base32

/** The player's id, or null when the request carries no valid code. */
export async function playerId(request) {
  const key = (request.headers.get('x-player-key') || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  return PLAYER_KEY_RE.test(key) ? sha256('afterlife-player:' + key) : null;
}
