import { config } from "./config.js";

// Absorb floating-point noise near percentage thresholds only.
const epsilon = 1e-14;
export function watchDirection(b) {
  if (!Number.isFinite(b)) return null;
  if (config.BASIS_DIRECTION !== "positive" && b >= -100 &&
      b <= -config.BASIS_TRIGGER_PERCENT + epsilon) return "negative";
  if (config.BASIS_DIRECTION !== "negative" &&
      b >= config.BASIS_TRIGGER_PERCENT - epsilon) return "positive";
  return null;
}

export function isRecovered(b) {
  if (!Number.isFinite(b)) return false;
  if (config.BASIS_DIRECTION === "negative")
    return b <= 0 && b >= -config.BASIS_RECOVERY_PERCENT - epsilon;
  if (config.BASIS_DIRECTION === "positive")
    return b >= 0 && b <= config.BASIS_RECOVERY_PERCENT + epsilon;
  return Math.abs(b) < config.BASIS_RECOVERY_PERCENT - epsilon;
}

// Cho phép nến trung gian cùng hướng khi không yêu cầu liên tiếp.
export function canBridge(b, direction) {
  return !config.BASIS_TRIGGER_CONSECUTIVE && Number.isFinite(b) && b >= -100 &&
    !isRecovered(b) && !watchDirection(b) &&
    ((direction === "negative" && b < 0) || (direction === "positive" && b > 0));
}

export function hasFreshWatch(candles, openTime, state) {
  const count = config.BASIS_TRIGGER_MIN_CANDLES;
  const step = config.INTERVAL_MS;
  if (candles.length < count + 1 || candles.at(-1)?.openTime !== openTime)
    return false;
  let found = 0;
  for (let offset = 1; offset < Math.min(candles.length, config.CHART_CANDLE_COUNT); offset++) {
    const prev = candles.at(-1 - offset);
    const expected = openTime - offset * step;
    if (!prev || prev.openTime !== expected || prev.closeTime !== expected + step - 1 ||
        expected <= (state.lastRecoveryOpenTime ?? -Infinity)) return false;
    if (canBridge(prev.basisRate, state.direction)) continue;
    const direction = watchDirection(prev.basisRate);
    if (!direction || direction !== state.direction) return false;
    if (++found === count) return true;
  }
  return false;
}

export const PRICE_WINDOW = config.CHART_CANDLE_COUNT;
const minRise = config.MIN_CLOSE_RISE_PERCENT;
export function checkCloseRise(candles) {
  if (minRise === 0) return {ok: true, reason: ""};
  const window = candles.slice(-PRICE_WINDOW);
  const step = config.INTERVAL_MS;
  const invalid = {ok: false, reason: `Thiếu dữ liệu ${PRICE_WINDOW} nến Futures liên tiếp`};
  if (window.length !== PRICE_WINDOW) return invalid;
  let low = Infinity;
  for (const [i, candle] of window.entries()) {
    if (!Number.isSafeInteger(candle?.openTime) ||
        candle.closeTime !== candle.openTime + step - 1 ||
        (i && candle.openTime !== window[i - 1].openTime + step) ||
        !Number.isFinite(candle.futuresPrice) || candle.futuresPrice <= 0) return invalid;
    low = Math.min(low, candle.futuresPrice);
  }
  const price = window.at(-1).futuresPrice;
  // So sánh trước khi làm tròn phần trăm hiển thị.
  const ratio = price / low;
  const ok = ratio >= (1 + minRise / 100) * (1 - Number.EPSILON);
  return {ok, low, price, reason: ok ? "" :
    `Close Futures ${price} chưa tăng đủ ${minRise}% so với Close thấp nhất ${PRICE_WINDOW} nến (${low})`};
}
