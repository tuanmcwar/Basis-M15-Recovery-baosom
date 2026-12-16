import {isRecovered, hasFreshWatch, checkCloseRise} from "./recoveryRules.js";
import pLimit from "p-limit";
import {config, log} from "./config.js";
import {getBasisCandles, getSymbols} from "./binance.js";
import {getState, saveState, isCooldown} from "./states/recoveryState.js";
import {createBasisChart} from "./charts/recoveryChart.js";
import {sendPhoto, cancelEarly} from "./telegram.js";

let instruments = [], timer, generation = 0;
const sending = new Map();
export function rememberSymbols(items) { instruments = [...items]; }
export function stopEarly() { generation++; clearTimeout(timer); }

export function eligible(state, openTime) {
  return config.BASIS_RECOVERY_ENABLED && config.RECOVERY_EARLY_ENABLED &&
    state.armed && !state.pendingAlert && !isCooldown(state) &&
    state.lastProcessedOpenTime === openTime - config.INTERVAL_MS &&
    state.early?.openTime !== openTime;
}

export async function preview(item, openTime, deadline, active, fetch = getBasisCandles, send = sendPhoto) {
  const {symbol} = item;
  const state = getState(symbol);
  if (!active() || sending.has(symbol) || !eligible(state, openTime)) return;
  // Binance returns the running candle with its scheduled closing timestamp.
  const end = openTime + config.INTERVAL_MS - 1;
  const candles = await fetch(item, end, config.CHART_CANDLE_COUNT);
  const last = candles.at(-1);
  if (!active() || sending.has(symbol) || !eligible(state, openTime) || candles.length < 2 ||
      last.openTime !== openTime || last.closeTime !== end ||
      !isRecovered(last.basisRate) ||
      !hasFreshWatch(candles, openTime, state) || !checkCloseRise(candles).ok) return;
  const image = createBasisChart(symbol, candles, true);
  if (!active()) return;
  const task = send(symbol, image, "EARLY", undefined, deadline).then(message => {
    if (!message) return;
    state.early = {openTime, messageId: message.message_id, basis: last.basisRate};
    saveState();
  }).finally(() => sending.delete(symbol));
  sending.set(symbol, task);
  await task;
}

export function startEarly(boundary, serverTime) {
  stopEarly();
  if (!config.BASIS_RECOVERY_ENABLED || !config.RECOVERY_EARLY_ENABLED) return;
  const id = generation;
  const deadline = Date.now() + boundary - serverTime;
  const open = boundary - config.INTERVAL_MS;
  const active = () => id === generation && Date.now() < deadline;
  const limit = pLimit(config.CONCURRENCY);
  async function poll() {
    if (!active()) return;
    try {
      if (!instruments.length) rememberSymbols(await getSymbols());
      const watching = instruments.filter(i => eligible(getState(i.symbol), open));
      await Promise.all(watching.map(i => limit(() =>
        preview(i, open, deadline, active).catch(e => log(`[EARLY] ${i.symbol} ${e.message}`)))));
    } catch (e) { log(`[EARLY] ${e.message}`); }
    if (active()) timer = setTimeout(poll, config.RECOVERY_POLL_SECONDS * 1000);
  }
  timer = setTimeout(poll, Math.max(0, boundary - serverTime -
    Math.min(config.INTERVAL_MS, config.RECOVERY_EARLY_SECONDS * 1000)));
}

export function prioritize({symbol}, end) {
  if (!config.BASIS_RECOVERY_ENABLED) return 0;
  return Number(sending.has(symbol) || getState(symbol).early?.openTime === end + 1 - config.INTERVAL_MS);
}

export async function finishEarly(item, candles, end, deliver, cancel = cancelEarly) {
  const {symbol} = item;
  if (!prioritize(item,end)) return;
  await sending.get(symbol)?.catch(() => {});
  const state = getState(symbol);
  const last = candles.at(-1);
  if (!state.early || state.early.openTime !== last.openTime || last.closeTime !== end) return;
  if (state.pendingAlert?.recoveryOpenTime === last.openTime) {
    await deliver(item, candles);
  } else if (state.lastProcessedOpenTime === last.openTime && Number.isFinite(last.basisRate)) {
    const reason = checkCloseRise(candles).reason;
    await cancel(symbol, state.early.messageId, last.basisRate, reason);
    delete state.early;
  }
  saveState();
}
