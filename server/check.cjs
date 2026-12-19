const { ApiError } = require('./profile.cjs')

function check(condition) {
  if (!condition) throw new ApiError('unverified', 422)
}

function index(value, length) {
  check(Number.isInteger(value) && value >= 0 && value < length)
}

function spend(farm, price) {
  check(Number.isSafeInteger(price) && price >= 0 && farm.cash >= price)
  farm.cash -= price
}

module.exports = { check, index, spend }
