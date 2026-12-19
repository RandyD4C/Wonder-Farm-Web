const { ApiError } = require('./profile.cjs')
const { check } = require('./check.cjs')

// The client uses the clock returned at load so animations and quotes agree
// across devices. A delayed retry can start a timer, but it cannot count time
// before the server received the start. Allow one second for transport jitter.
function timing(state, now) {
  const started = new Set()
  const delays = state.delays
  const day = at => Math.floor((at - state.offset * 60000) / 86400000)
  const approvedTime = () => Math.max(state.last, now - 1000)

  return {
    now,
    approvedTime,
    today: () => day(approvedTime()),
    isToday: () => day(state.last) === day(approvedTime()),
    begin(key) {
      started.add(key)
      delays[key] = Math.max(0, now - state.last - 1000)
    },
    move(from, to) {
      if (delays[from] == null) return
      delays[to] = delays[from]
      delete delays[from]
      if (started.delete(from)) started.add(to)
    },
    ready(key, end) {
      check(state.last >= end && !started.has(key))
      if (end + (delays[key] || 0) > now + 1000) throw new ApiError('pending', 425)
      delete delays[key]
    },
  }
}

module.exports = { timing }
