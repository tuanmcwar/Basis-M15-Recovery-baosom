
import { Agent } from "node:https";
import axios from "axios";
import FormData from "form-data";
import { config, log } from "./config.js";

const telegram = axios.create({
  baseURL:
    `https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}`,

  httpsAgent: new Agent({
    keepAlive: true,
    maxSockets: 2
  }),

  timeout: config.TELEGRAM_TIMEOUT_MS
});

let queue = Promise.resolve();

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

// ==========================================
// PHOTO CAPTION
// ==========================================

export function getCaption(symbol, strategy) {
  const timeframe = config.TIMEFRAME.toUpperCase();

  if (strategy === "EXTREME") {
    return `💰 ${symbol}.P || BASIS PUMP ${timeframe}`;
  }

  return `💰 ${symbol}.P || FUTURES VS INDEX ${timeframe}` + (strategy === "EARLY" ? " ( BÁO SỚM )" : "");
}

// ==========================================
// COPY SYMBOL BUTTONS
// ==========================================

function getReplyMarkup(symbol) {
  return {
    inline_keyboard: [
      [
        {
          text: `📋 ${symbol}`,
          copy_text: {
            text: symbol
          }
        },
        {
          text: `📋 ${symbol}.P`,
          copy_text: {
            text: `${symbol}.P`
          }
        }
      ]
    ]
  };
}

// ==========================================
// SEND PHOTO
// ==========================================

export async function sendPhoto(
  symbol,
  imageBuffer,
  strategy = "RECOVERY", replyId, deadline = Infinity
) {
  const queuedAt = Date.now();

  const task = queue.then(async () => {
    log(`[TELEGRAM WAIT] ${symbol} | ${Date.now()-queuedAt}ms | PNG: ${imageBuffer.length} bytes`);

    for (let attempt = 0; attempt < config.TELEGRAM_MAX_ATTEMPTS; attempt++) {
      if (Date.now() >= deadline) return null;
      const form = new FormData();
      if (replyId) form.append("reply_parameters", JSON.stringify({
        message_id: replyId, allow_sending_without_reply: true
      }));

      form.append(
        "chat_id",
        config.TELEGRAM_CHAT_ID
      );

      form.append(
        "photo",
        imageBuffer,
        {
          filename: `${symbol}-basis.png`,
          contentType: "image/png"
        }
      );

      form.append(
        "caption",
        getCaption(symbol, strategy)
      );

      // COPY SYMBOL BUTTONS
      form.append(
        "reply_markup",
        JSON.stringify(getReplyMarkup(symbol))
      );

      try {
        const uploadStarted = Date.now();

        const { data } = await telegram.post(
          "/sendPhoto",
          form,
          {
            headers: form.getHeaders(),
            maxBodyLength: Infinity
          }
        );

        if (!data.ok) {
          throw new Error(
            data.description ||
            "Telegram gửi ảnh thất bại"
          );
        }

        log(`[TELEGRAM] Đã gửi ảnh ${symbol} | Upload: ${Date.now()-uploadStarted}ms`);

        return data.result;

      } catch (error) {
        const retryAfter =
          error.response?.data?.parameters?.retry_after;

        if (
          error.response?.status === 429 &&
          retryAfter &&
          attempt + 1 < config.TELEGRAM_MAX_ATTEMPTS
        ) {
          if (Date.now() + (Number(retryAfter) + 1)*1000 >= deadline) return null;
          await sleep(
            (Number(retryAfter) + 1) * 1000
          );

          continue;
        }

        throw error;
      }
    }
  });

  queue = task
    .catch(() => {})
    .then(() => sleep(config.TELEGRAM_SEND_GAP_MS));

  return task;
}

export async function cancelEarly(symbol, messageId, basis, reason = "") {
  const {data} = await telegram.post("/sendMessage", {
    chat_id: config.TELEGRAM_CHAT_ID,
    text: `❌ ${symbol}.P || HỦY BÁO SỚM • Basis đóng nến ${basis.toFixed(2)}%` + (reason ? "\n" + reason : ""),
    reply_parameters: {message_id: messageId, allow_sending_without_reply: true}
  });
  if (!data.ok) throw new Error("Không gửi được thông báo hủy");
}
