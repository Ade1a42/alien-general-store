import { parseProfile, serializeProfile } from '../core/profile.js'

const KEY = 'alien-general-store/profile/v1'

// localStorage can be missing or throw (private windows, blocked storage):
// the game still runs, it just doesn't remember.
export function loadProfile(storage = globalThis.localStorage) {
  try { return parseProfile(storage.getItem(KEY)) } catch { return parseProfile(null) }
}

export function saveProfile(profile, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, serializeProfile(profile)); return true } catch { return false }
}
