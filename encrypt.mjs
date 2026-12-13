#!/usr/bin/env node
/**
 * src/index.html 을 AES-256-GCM (PBKDF2-HMAC-SHA256)으로 암호화하여
 * GitHub Pages 배포용 단일 index.html 을 생성합니다.
 *
 * 사용법:
 *   - 권장: .\build.ps1 실행 (비밀번호 숨김 입력)
 *   - 직접: $env:TRIP_PASSWORD="비밀번호"; node encrypt.mjs
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INPUT_PATH = path.join(__dirname, "src", "index.html");
const OUTPUT_PATH = path.join(__dirname, "index.html");
const ITERATIONS = 600_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

function encryptHtml(plaintext, password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  const iv = crypto.randomBytes(IV_BYTES);
  const key = crypto.pbkdf2Sync(
    Buffer.from(password, "utf8"),
    salt,
    ITERATIONS,
    32,
    "sha256"
  );
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(plaintext, "utf8")),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  const payload = Buffer.concat([encrypted, tag]);

  return {
    v: 1,
    iter: ITERATIONS,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    data: payload.toString("base64"),
  };
}

function verifyRoundTrip(bundle, password, expectedPlaintext) {
  const salt = Buffer.from(bundle.salt, "base64");
  const iv = Buffer.from(bundle.iv, "base64");
  const combined = Buffer.from(bundle.data, "base64");
  const ciphertext = combined.subarray(0, combined.length - 16);
  const tag = combined.subarray(combined.length - 16);

  const key = crypto.pbkdf2Sync(
    Buffer.from(password, "utf8"),
    salt,
    bundle.iter,
    32,
    "sha256"
  );
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");

  if (decrypted !== expectedPlaintext) {
    throw new Error("복호화 검증 실패: 복호화 결과가 원본과 일치하지 않습니다.");
  }
}

function buildLockHtml(bundle) {
  const bundleJson = JSON.stringify(bundle);
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>여행 일정 확인</title>
  <link rel="preconnect" href="https://cdn.jsdelivr.net" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
  <style>
    :root {
      --bg: #F6F4EF;
      --surface: #FFFFFF;
      --border: #E5E0D6;
      --ink: #1C1B18;
      --ink-secondary: #5A564E;
      --ink-muted: #8A847A;
      --accent: #B83B2A;
      --accent-hover: #9E3021;
      --accent-soft: #FBECE9;
      --error: #B42318;
      --error-bg: #FEF3F2;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: var(--bg);
      color: var(--ink);
      font-family: 'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif;
      line-height: 1.5;
    }
    .card {
      width: 100%;
      max-width: 400px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 32px 26px 28px;
      box-shadow: 0 12px 32px rgba(28, 27, 24, 0.06);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      font-size: 0.78rem;
      font-weight: 700;
      margin-bottom: 14px;
    }
    h1 {
      font-size: 1.35rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin-bottom: 6px;
    }
    .desc {
      font-size: 0.9rem;
      color: var(--ink-secondary);
      margin-bottom: 22px;
    }
    .field {
      position: relative;
      margin-bottom: 14px;
    }
    input[type="password"],
    input[type="text"] {
      width: 100%;
      padding: 13px 46px 13px 14px;
      border: 1.5px solid var(--border);
      border-radius: 12px;
      font-size: 1rem;
      font-family: inherit;
      color: var(--ink);
      background: #FFFEFC;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    input:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(184, 59, 42, 0.12);
    }
    .toggle-btn {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      border: none;
      background: transparent;
      color: var(--ink-muted);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      padding: 6px;
    }
    .remember {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.86rem;
      color: var(--ink-secondary);
      margin-bottom: 18px;
      cursor: pointer;
      user-select: none;
    }
    .remember input {
      width: 16px;
      height: 16px;
      accent-color: var(--accent);
    }
    .submit-btn {
      width: 100%;
      padding: 13px 16px;
      border: none;
      border-radius: 12px;
      background: var(--accent);
      color: #FFFFFF;
      font-size: 0.98rem;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s ease, opacity 0.15s ease;
    }
    .submit-btn:hover { background: var(--accent-hover); }
    .submit-btn:disabled { opacity: 0.65; cursor: wait; }
    .msg {
      display: none;
      margin-top: 14px;
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 0.85rem;
      background: var(--error-bg);
      color: var(--error);
    }
    .msg.show { display: block; }
    .hint {
      margin-top: 18px;
      font-size: 0.78rem;
      color: var(--ink-muted);
      text-align: center;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">🔒 멤버 전용 일정</div>
    <h1>비밀번호를 입력해 주세요</h1>
    <p class="desc">여행 멤버에게 공유된 비밀번호를 입력하면 일정 페이지가 열립니다.</p>
    <form id="unlockForm" autocomplete="off">
      <div class="field">
        <input
          id="pwInput"
          type="password"
          placeholder="비밀번호 입력"
          enterkeyhint="go"
          autocomplete="current-password"
          required
          autofocus
        />
        <button type="button" id="togglePw" class="toggle-btn" aria-label="비밀번호 표시 전환">보기</button>
      </div>
      <label class="remember">
        <input type="checkbox" id="rememberChk" checked />
        이 기기에서 비밀번호 기억하기
      </label>
      <button type="submit" id="submitBtn" class="submit-btn">일정 열기</button>
      <div id="errorMsg" class="msg" role="alert"></div>
    </form>
    <p class="hint">내용은 AES-256으로 암호화되어 브라우저에서만 복호화됩니다.</p>
  </main>

  <script>
    (function () {
      const BUNDLE = ${bundleJson};
      const STORAGE_KEY = "trip_unlock_key_" + BUNDLE.salt.slice(0, 12);

      const form = document.getElementById("unlockForm");
      const pwInput = document.getElementById("pwInput");
      const togglePw = document.getElementById("togglePw");
      const rememberChk = document.getElementById("rememberChk");
      const submitBtn = document.getElementById("submitBtn");
      const errorMsg = document.getElementById("errorMsg");

      function showError(text) {
        errorMsg.textContent = text;
        errorMsg.classList.add("show");
      }

      function clearError() {
        errorMsg.textContent = "";
        errorMsg.classList.remove("show");
      }

      function b64ToBytes(b64) {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
      }

      function bytesToB64(bytes) {
        let bin = "";
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin);
      }

      async function deriveKey(password) {
        const enc = new TextEncoder();
        const baseKey = await crypto.subtle.importKey(
          "raw",
          enc.encode(password),
          "PBKDF2",
          false,
          ["deriveKey"]
        );
        return crypto.subtle.deriveKey(
          {
            name: "PBKDF2",
            salt: b64ToBytes(BUNDLE.salt),
            iterations: BUNDLE.iter,
            hash: "SHA-256",
          },
          baseKey,
          { name: "AES-GCM", length: 256 },
          true,
          ["decrypt"]
        );
      }

      async function decryptWithKey(aesKey) {
        const plainBuf = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: b64ToBytes(BUNDLE.iv) },
          aesKey,
          b64ToBytes(BUNDLE.data)
        );
        return new TextDecoder("utf-8").decode(plainBuf);
      }

      function renderUnlocked(html) {
        document.open();
        document.write(html);
        document.close();
      }

      togglePw.addEventListener("click", function () {
        const showing = pwInput.type === "text";
        pwInput.type = showing ? "password" : "text";
        togglePw.textContent = showing ? "보기" : "숨김";
        pwInput.focus();
      });

      if (!window.crypto || !window.crypto.subtle) {
        showError("보안 연결(HTTPS)에서만 열 수 있습니다. GitHub Pages 링크(https://...)로 접속해 주세요.");
        submitBtn.disabled = true;
        return;
      }

      // 이 기기에 저장된 복호화 키가 있으면 자동 열기 시도
      (async function tryAutoUnlock() {
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (!saved) return;
          submitBtn.disabled = true;
          submitBtn.textContent = "여는 중...";
          const rawKey = b64ToBytes(saved);
          const aesKey = await crypto.subtle.importKey(
            "raw",
            rawKey,
            { name: "AES-GCM" },
            false,
            ["decrypt"]
          );
          const html = await decryptWithKey(aesKey);
          renderUnlocked(html);
        } catch (_err) {
          try { localStorage.removeItem(STORAGE_KEY); } catch (_e) {}
          submitBtn.disabled = false;
          submitBtn.textContent = "일정 열기";
        }
      })();

      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        clearError();
        const password = pwInput.value;
        if (!password) {
          showError("비밀번호를 입력해 주세요.");
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = "확인 중...";
        try {
          const aesKey = await deriveKey(password);
          const html = await decryptWithKey(aesKey);
          if (rememberChk.checked) {
            try {
              const raw = new Uint8Array(await crypto.subtle.exportKey("raw", aesKey));
              localStorage.setItem(STORAGE_KEY, bytesToB64(raw));
            } catch (_e) {}
          } else {
            try { localStorage.removeItem(STORAGE_KEY); } catch (_e) {}
          }
          renderUnlocked(html);
        } catch (_err) {
          showError("비밀번호가 올바르지 않습니다. 다시 확인해 주세요.");
          pwInput.select();
          submitBtn.disabled = false;
          submitBtn.textContent = "일정 열기";
        }
      });
    })();
  </script>
</body>
</html>
`;
}

function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    console.error(`원본 파일을 찾을 수 없습니다: ${INPUT_PATH}`);
    process.exit(1);
  }
  const password = process.env.TRIP_PASSWORD || "";
  if (!password) {
    console.error("TRIP_PASSWORD 환경 변수가 비어 있습니다. .\\build.ps1 을 실행해 비밀번호를 입력해 주세요.");
    process.exit(1);
  }

  const plaintext = fs.readFileSync(INPUT_PATH, "utf8");
  const bundle = encryptHtml(plaintext, password);
  verifyRoundTrip(bundle, password, plaintext);

  const outputHtml = buildLockHtml(bundle);
  fs.writeFileSync(OUTPUT_PATH, outputHtml, "utf8");
  console.log(`암호화 완료: ${OUTPUT_PATH} (${outputHtml.length.toLocaleString()} bytes)`);
  console.log("원본(src/index.html) 복호화 일치 검증 통과.");
}

main();
