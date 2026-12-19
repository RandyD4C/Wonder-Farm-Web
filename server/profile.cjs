const visits = require('../src/social/visit.js')

class ApiError extends Error {
  constructor(message = 'invalid', status = 400) {
    super(message)
    this.status = status
  }
}

function cleanProfile(data, previousHeist) {
  const validInt = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
  if (typeof data?.name !== 'string') throw new ApiError()
  const name = data.name.trim().normalize('NFC')
  const { avatar, album, best } = data
  if (
    !name || [...name].length > 12 || /[\p{Cc}\p{Cs}\p{Bidi_Control}<>]/u.test(name) ||
    /^[\s\p{Cf}]+$/u.test(name) || !validInt(avatar, 5) ||
    !Array.isArray(album) || album.length !== 4 || !album.every((n) => validInt(n, 36))
  ) throw new ApiError()

  // Explicit allowlist. The private farm and Firebase identity must never be in player responses.
  const profile = { name, avatar, album, best: null }
  if (data.heist !== undefined || previousHeist) {
    profile.heist = {}
    for (const job of ['bakery', 'ranch']) {
      const cleared = data.heist === undefined ? 0 : data.heist?.[job]
      if (!validInt(cleared, Number.MAX_SAFE_INTEGER)) throw new ApiError()
      profile.heist[job] = Math.max(cleared, previousHeist?.[job] || 0)
    }
  }
  if (data.frame !== undefined) {
    if (!visits.validFrame(data.frame)) throw new ApiError()
    profile.frame = data.frame
  }
  if (data.visit !== undefined) {
    if (!visits.valid(data.visit)) throw new ApiError()
    profile.visit = data.visit
  }
  if (typeof data.cardId === 'string' && /^c[a-f0-9]{12}$/.test(data.cardId)) profile.cardId = data.cardId
  if (best !== null) {
    const { w, n, k, r } = best ?? {}
    if (
      !Number.isFinite(w) || w < 0 || w > 6.2 || Math.round(w * 100) / 100 !== w ||
      !validInt(n, 5) || !validInt(k, 5) || !validInt(r, 3)
    ) throw new ApiError()
    profile.best = { w, n, k, r }
  }
  return profile
}

module.exports = { ApiError, cleanProfile }
