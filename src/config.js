import "dotenv/config";

function num(name, fallback) {
  const raw = process.env[name]?.trim();
  if (raw === undefined) return fallback;
  if (!raw || !Number.isFinite(Number(raw))) throw new Error(name + " phải là số");
  return Number(raw);
}
function bool(name, fallback) {
  const value = process.env[name]?.trim().toLowerCase();
  if (value === undefined) return fallback;
  if (!["true", "false"].includes(value)) throw new Error(name + " phải là true hoặc false");
  return value === "true";
}

export const config = {

  // ========================================
  // BINANCE API
  // ========================================

  BINANCE_BASE_URL: (
    process.env.BINANCE_BASE_URL ||
    "https://fapi.binance.com"
  ).replace(/\/+$/, ""),

  // ========================================
  // TELEGRAM
  // ========================================

  TELEGRAM_BOT_TOKEN:
    process.env.TELEGRAM_BOT_TOKEN,

  TELEGRAM_CHAT_ID:
    process.env.TELEGRAM_CHAT_ID,

  // ========================================
  // TIMEFRAME
  // ========================================

  TIMEFRAME:
    process.env.TIMEFRAME || "15m",

  TIMEZONE:
    process.env.TIMEZONE || "Asia/Ho_Chi_Minh",

  // ========================================
  // STRATEGY 1 - BASIS RECOVERY
  // ========================================

  BASIS_RECOVERY_ENABLED:
    bool("BASIS_RECOVERY_ENABLED", true),

  BASIS_TRIGGER_PERCENT:
    num("BASIS_TRIGGER_PERCENT", 2),

  BASIS_TRIGGER_MIN_CANDLES:
    num("BASIS_TRIGGER_MIN_CANDLES", 2),

  BASIS_TRIGGER_CONSECUTIVE:
    bool("BASIS_TRIGGER_CONSECUTIVE", true),

  BASIS_RECOVERY_PERCENT:
    num("BASIS_RECOVERY_PERCENT", 1.999999999),

  BASIS_DIRECTION:
    (process.env.BASIS_DIRECTION || "both")
      .toLowerCase(),

  ALERT_COOLDOWN_HOURS:
    num("ALERT_COOLDOWN_HOURS", 0),

  // ========================================
  // STRATEGY 2 - BASIS EXTREME
  // ========================================

  BASIS_EXTREME_ENABLED:
    bool("BASIS_EXTREME_ENABLED", false),

  BASIS_PUMP_SAME_SIGN: bool("BASIS_PUMP_SAME_SIGN", true),
  BASIS_PUMP_POSITIVE_PERCENT: num("BASIS_PUMP_POSITIVE_PERCENT", 5),
  BASIS_PUMP_NEGATIVE_PERCENT: num("BASIS_PUMP_NEGATIVE_PERCENT", 5),

  // ========================================
  // SCANNER
  // ========================================

  RECOVERY_EARLY_ENABLED: bool("RECOVERY_EARLY_ENABLED", true),
  RECOVERY_EARLY_SECONDS: num("RECOVERY_EARLY_SECONDS", 60),
  SCAN_DELAY_SECONDS:
    num("SCAN_DELAY_SECONDS", 10),

  SCAN_ON_START:
    bool("SCAN_ON_START", true),

  CONCURRENCY:
    num("CONCURRENCY", 10),

  // ========================================
  // API SETTINGS
  // ========================================

  API_TIMEOUT_MS:
    num("API_TIMEOUT_MS", 15000),

  API_RETRIES:
    num("API_RETRIES", 3),

  API_WEIGHT_PER_MINUTE:
    num("API_WEIGHT_PER_MINUTE", 1800),

  // ========================================
  // CHART SETTINGS
  // ========================================

  CHART_CANDLE_COUNT:
    num("CHART_CANDLE_COUNT", 20),

  CHART_GAP_PERCENT:
    num("CHART_GAP_PERCENT", 1),

  CHART_WIDTH:
    num("CHART_WIDTH", 1600),

  CHART_HEIGHT:
    num("CHART_HEIGHT", 900),

  // ========================================
  // CHART LAYOUT
  // ========================================

  CHART_HEADER_PERCENT:
    num("CHART_HEADER_PERCENT", 15),

  CHART_PRICE_PERCENT:
    num("CHART_PRICE_PERCENT", 70),

  CHART_FUNDING_PERCENT:
    num("CHART_FUNDING_PERCENT", 15),

  // ========================================
  // FUNDING RATE CHART
  // ========================================

  SHOW_FUNDING_CHART:
    bool("SHOW_FUNDING_CHART", true),

  FUNDING_DECIMALS:
    num("FUNDING_DECIMALS", 4),

  // ========================================
  // DATA STORAGE
  // ========================================

  DATA_DIR:
    process.env.DATA_DIR || "./data",

  // ========================================
  // FUNDING WEBSOCKET
  // ========================================

  FUNDING_WS_ENABLED:
    bool("FUNDING_WS_ENABLED", true),

  FUNDING_WS_URL:
    process.env.FUNDING_WS_URL ||
    "wss://fstream.binance.com/market/ws/!markPrice@arr@1s",

  FUNDING_WS_RECONNECT_SECONDS:
    num("FUNDING_WS_RECONNECT_SECONDS", 5),

  FUNDING_WS_STALE_SECONDS:
    num("FUNDING_WS_STALE_SECONDS", 30),

  MIN_CLOSE_RISE_PERCENT: num("MIN_CLOSE_RISE_PERCENT", 3),
  CHART_RED_BASIS_PERCENT: num("CHART_RED_BASIS_PERCENT", -3),
  CHART_DOT_RADIUS: num("CHART_DOT_RADIUS", 6),
  CHART_RED_DOT_RADIUS: num("CHART_RED_DOT_RADIUS", 14),
  RECOVERY_POLL_SECONDS: num("RECOVERY_POLL_SECONDS", 3),
  TELEGRAM_SEND_GAP_MS: num("TELEGRAM_SEND_GAP_MS", 3100),
  TELEGRAM_TIMEOUT_MS: num("TELEGRAM_TIMEOUT_MS", 60000),
  TELEGRAM_MAX_ATTEMPTS: num("TELEGRAM_MAX_ATTEMPTS", 3),
  FUNDING_FINALIZE_DELAY_MS: num("FUNDING_FINALIZE_DELAY_MS", 3000),
  FUNDING_WS_HANDSHAKE_MS: num("FUNDING_WS_HANDSHAKE_MS", 15000),
  SCHEDULER_RETRY_SECONDS: num("SCHEDULER_RETRY_SECONDS", 10),
  API_RETRY_DELAY_MS: num("API_RETRY_DELAY_MS", 1000),
};

// ========================================
// TIMEFRAME INTERVALS
// ========================================

config.FUNDING_HISTORY_LIMIT = num("FUNDING_HISTORY_LIMIT", config.CHART_CANDLE_COUNT);

const intervals = {
  "1m": 60 * 1000,
  "5m": 5 * 60 * 1000,
  "15m": 15 * 60 * 1000,
  "30m": 30 * 60 * 1000,
  "1h": 60 * 60 * 1000
};

config.INTERVAL_MS =
  Object.hasOwn(intervals, config.TIMEFRAME) ? intervals[config.TIMEFRAME] : undefined;

config.COOLDOWN_MS =
  config.ALERT_COOLDOWN_HOURS *
  60 * 60 * 1000;

// ========================================
// VALIDATE TELEGRAM
// ========================================

if (!config.TELEGRAM_BOT_TOKEN) {
  throw new Error("Thiếu TELEGRAM_BOT_TOKEN");
}

if (!config.TELEGRAM_CHAT_ID) {
  throw new Error("Thiếu TELEGRAM_CHAT_ID");
}

// ========================================
// VALIDATE TIMEFRAME
// ========================================

if (!config.INTERVAL_MS) {
  throw new Error("TIMEFRAME không hợp lệ");
}

// ========================================
// VALIDATE STRATEGIES
// ========================================

if (
  !config.BASIS_RECOVERY_ENABLED &&
  !config.BASIS_EXTREME_ENABLED
) {
  throw new Error(
    "Phải bật ít nhất một chiến lược Basis"
  );
}

// ========================================
// VALIDATE BASIS RECOVERY
// ========================================

if (config.BASIS_RECOVERY_ENABLED) {

  if (
    config.BASIS_RECOVERY_PERCENT <= 0 ||
    config.BASIS_RECOVERY_PERCENT >=
      config.BASIS_TRIGGER_PERCENT
  ) {
    throw new Error(
      "Cần 0 < BASIS_RECOVERY_PERCENT < BASIS_TRIGGER_PERCENT"
    );
  }

  if (
    !["both", "positive", "negative"].includes(
      config.BASIS_DIRECTION
    )
  ) {
    throw new Error(
      "BASIS_DIRECTION không hợp lệ"
    );
  }

  if (!Number.isInteger(config.BASIS_TRIGGER_MIN_CANDLES) ||
      config.BASIS_TRIGGER_MIN_CANDLES < 1 ||
      config.BASIS_TRIGGER_MIN_CANDLES >= config.CHART_CANDLE_COUNT)
    throw new Error("CHART_CANDLE_COUNT phải lớn hơn BASIS_TRIGGER_MIN_CANDLES >= 1");
  if (config.RECOVERY_EARLY_ENABLED &&
      (config.RECOVERY_EARLY_SECONDS <= 0 || config.RECOVERY_EARLY_SECONDS * 1000 > config.INTERVAL_MS))
    throw new Error("RECOVERY_EARLY_SECONDS phải dương và không vượt quá khung nến");
  if (config.BASIS_DIRECTION === "negative" && config.BASIS_TRIGGER_PERCENT > 100)
    throw new Error("BASIS_TRIGGER_PERCENT vượt quá 100% cho hướng âm");

  if (config.ALERT_COOLDOWN_HOURS < 0) {
    throw new Error(
      "ALERT_COOLDOWN_HOURS không hợp lệ"
    );
  }
}

// ========================================
// VALIDATE BASIS EXTREME
// ========================================

if (config.BASIS_EXTREME_ENABLED) {

  for (const key of ["BASIS_PUMP_POSITIVE_PERCENT", "BASIS_PUMP_NEGATIVE_PERCENT"]) {
    if (!Number.isFinite(config[key]) || config[key] <= 0) throw new Error(`${key} phải lớn hơn 0`);
  }
}

// ========================================
// VALIDATE SCANNER
// ========================================

if (!Number.isSafeInteger(config.CONCURRENCY) || config.CONCURRENCY < 1)
  throw new Error("CONCURRENCY phải là số nguyên dương");
if (!Number.isInteger(config.CHART_CANDLE_COUNT) || config.CHART_CANDLE_COUNT < 2 || config.CHART_CANDLE_COUNT > 500)
  throw new Error("CHART_CANDLE_COUNT phải là số nguyên từ 2 đến 500");
if (config.API_WEIGHT_PER_MINUTE < 20) throw new Error("API_WEIGHT_PER_MINUTE phải từ 20 trở lên");
if (config.SCAN_DELAY_SECONDS < 0 || config.SCAN_DELAY_SECONDS * 1000 >= config.INTERVAL_MS)
  throw new Error("SCAN_DELAY_SECONDS phải từ 0 đến dưới độ dài nến");

// ========================================
// VALIDATE CHART SIZE
// ========================================

if (
  !Number.isInteger(config.CHART_WIDTH) ||
  !Number.isInteger(config.CHART_HEIGHT) ||
  config.CHART_WIDTH < 800 ||
  config.CHART_HEIGHT < 600
) {
  throw new Error(
    "CHART_WIDTH tối thiểu 800, CHART_HEIGHT tối thiểu 600 (số nguyên)"
  );
}

// ========================================
// VALIDATE CHART LAYOUT
// ========================================

for (const key of ["TELEGRAM_TIMEOUT_MS","TELEGRAM_MAX_ATTEMPTS","FUNDING_WS_HANDSHAKE_MS",
    "API_TIMEOUT_MS","FUNDING_HISTORY_LIMIT","CHART_DOT_RADIUS","CHART_RED_DOT_RADIUS"]) {
  if (!Number.isSafeInteger(config[key]) || config[key] < 1) throw new Error(key + " phải là số nguyên dương");
}
for (const key of ["API_RETRIES","TELEGRAM_SEND_GAP_MS","FUNDING_FINALIZE_DELAY_MS","API_RETRY_DELAY_MS"]) {
  if (!Number.isSafeInteger(config[key]) || config[key] < 0) throw new Error(key + " phải là số nguyên không âm");
}
for (const key of ["SCHEDULER_RETRY_SECONDS","RECOVERY_POLL_SECONDS","FUNDING_WS_RECONNECT_SECONDS","FUNDING_WS_STALE_SECONDS"]) {
  if (config[key] < 0.1) throw new Error(key + " phải từ 0.1 giây trở lên");
}
if (config.MIN_CLOSE_RISE_PERCENT < 0) throw new Error("MIN_CLOSE_RISE_PERCENT phải >= 0");
if (config.CHART_RED_BASIS_PERCENT > 0 || config.CHART_RED_BASIS_PERCENT < -100)
  throw new Error("CHART_RED_BASIS_PERCENT phải từ -100 đến 0");
if (config.CHART_GAP_PERCENT < 0 || config.CHART_GAP_PERCENT >= config.CHART_PRICE_PERCENT)
  throw new Error("CHART_GAP_PERCENT không hợp lệ");
if (config.FUNDING_FINALIZE_DELAY_MS >= config.INTERVAL_MS)
  throw new Error("FUNDING_FINALIZE_DELAY_MS phải nhỏ hơn độ dài nến");
try { new Intl.DateTimeFormat("vi-VN", {timeZone:config.TIMEZONE}); }
catch { throw new Error("TIMEZONE không hợp lệ"); }
const chartTotalPercent =
  config.CHART_HEADER_PERCENT +
  config.CHART_PRICE_PERCENT +
  config.CHART_FUNDING_PERCENT;

if (
  config.CHART_HEADER_PERCENT <= 0 ||
  config.CHART_PRICE_PERCENT <= 0 ||
  config.CHART_FUNDING_PERCENT <= 0 ||
  Math.abs(chartTotalPercent - 100) > 0.000001
) {
  throw new Error(
    "CHART_HEADER_PERCENT, CHART_PRICE_PERCENT, CHART_FUNDING_PERCENT phải dương và tổng bằng 100%"
  );
}

// ========================================
// CALCULATE CHART HEIGHTS
// ========================================

config.CHART_HEADER_HEIGHT = Math.round(
  config.CHART_HEIGHT *
  config.CHART_HEADER_PERCENT / 100
);

config.CHART_PRICE_HEIGHT = Math.round(
  config.CHART_HEIGHT *
  config.CHART_PRICE_PERCENT / 100
);

config.FUNDING_CHART_HEIGHT =
  config.CHART_HEIGHT -
  config.CHART_HEADER_HEIGHT -
  config.CHART_PRICE_HEIGHT;

// ========================================
// VALIDATE FUNDING CHART
// ========================================

if (
  !Number.isInteger(config.FUNDING_DECIMALS) ||
  config.FUNDING_DECIMALS < 0 ||
  config.FUNDING_DECIMALS > 8
) {
  throw new Error(
    "FUNDING_DECIMALS không hợp lệ"
  );
}

if (
  config.SHOW_FUNDING_CHART &&
  config.FUNDING_CHART_HEIGHT < 120
) {
  throw new Error(
    "Chiều cao Funding Chart phải >= 120px"
  );
}

// ========================================
// FORMAT TIME
// ========================================

config.CHART_GAP_HEIGHT = config.SHOW_FUNDING_CHART
  ? Math.round(config.CHART_HEIGHT * config.CHART_GAP_PERCENT / 100) : 0;
if (config.CHART_PRICE_HEIGHT - config.CHART_GAP_HEIGHT < 100)
  throw new Error("CHART_GAP_PERCENT làm vùng giá quá nhỏ");
config.RECOVERY_LABEL = config.BASIS_DIRECTION === "both"
  ? `|Basis| < ${config.BASIS_RECOVERY_PERCENT}%`
  : config.BASIS_DIRECTION === "negative" ? `[-${config.BASIS_RECOVERY_PERCENT}, 0]%` : `[0, +${config.BASIS_RECOVERY_PERCENT}]%`;
config.TRIGGER_LABEL = config.BASIS_DIRECTION === "both" ? `|Basis| >= ${config.BASIS_TRIGGER_PERCENT}%`
  : config.BASIS_DIRECTION === "negative" ? `[-100, -${config.BASIS_TRIGGER_PERCENT}]%` : `Basis >= +${config.BASIS_TRIGGER_PERCENT}%`;
Object.freeze(config);

export function formatTime(
  timestamp = Date.now()
) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: config.TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hourCycle: "h23"
  }).format(new Date(timestamp));
}

// ========================================
// LOGGER
// ========================================

export function log(message) {
  console.log(
    `[${formatTime()}] ${message}`
  );
}