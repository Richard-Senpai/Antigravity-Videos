#!/usr/bin/env bash
# Reproducible remote environment setup for ai-antigravity-video-skill.
# Safe to re-run (idempotent) and paste into Project Settings -> Environment -> Setup script.
set -euo pipefail

# 1. Ensure ~/.local/bin is on PATH
mkdir -p "$HOME/.local/bin"
export PATH="$HOME/.local/bin:$PATH"

# 2. Install static Linux GPL ffmpeg + ffprobe into ~/.local/bin if missing
if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v ffprobe >/dev/null 2>&1; then
  ARCH="$(uname -m)"
  case "$ARCH" in
    aarch64|arm64) FF_ARCHIVE="ffmpeg-master-latest-linuxarm64-gpl.tar.xz" ;;
    x86_64|amd64)  FF_ARCHIVE="ffmpeg-master-latest-linux64-gpl.tar.xz" ;;
    *) echo "Unsupported architecture for BtbN static FFmpeg: $ARCH" >&2; exit 1 ;;
  esac
  TMPFF="$(mktemp -d)"
  trap 'rm -rf "$TMPFF"' EXIT
  curl -fSL "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/${FF_ARCHIVE}" -o "$TMPFF/ffmpeg.tar.xz"
  tar -xJf "$TMPFF/ffmpeg.tar.xz" -C "$TMPFF"
  cp "$TMPFF"/ffmpeg-*/bin/ffmpeg "$TMPFF"/ffmpeg-*/bin/ffprobe "$HOME/.local/bin/"
  chmod +x "$HOME/.local/bin/ffmpeg" "$HOME/.local/bin/ffprobe"
  rm -rf "$TMPFF"
  trap - EXIT
fi

# 3. Verify core prerequisites (Node 22+, Python 3.10-3.13, Chrome/Chromium)
NODE_MAJOR="$(node -v 2>/dev/null | sed 's/^v//' | cut -d. -f1 || true)"
if [ -z "$NODE_MAJOR" ] || [ "$NODE_MAJOR" -lt 22 ]; then
  echo "ERROR: Node.js 22+ is required (found: $(node -v 2>/dev/null || echo none))." >&2
  exit 1
fi

CHROME_BIN=""
for p in "${CHROME:-}" /usr/bin/google-chrome /usr/bin/google-chrome-stable /usr/bin/chromium /usr/bin/chromium-browser /snap/bin/chromium; do
  if [ -n "$p" ] && [ -x "$p" ]; then
    CHROME_BIN="$p"
    break
  fi
done
if [ -z "$CHROME_BIN" ]; then
  echo "ERROR: Chrome/Chromium not found. Install Chrome/Chromium or set CHROME=/path/to/chrome." >&2
  exit 1
fi
export CHROME="$CHROME_BIN"

# 4. Locate and run the video skill's setup.sh (builds ~/.faceless-shorts/venv + downloads Kokoro & Whisper)
SKILL_SETUP=""
SCRIPT_DIR=""
if [ -n "${BASH_SOURCE[0]:-}" ]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." 2>/dev/null && pwd || true)"
fi
for candidate in \
  "./.agents/skills/ai-antigravity-video-skill/scripts/setup.sh" \
  "${SCRIPT_DIR:+$SCRIPT_DIR/.agents/skills/ai-antigravity-video-skill/scripts/setup.sh}" \
  "$HOME"/Richard-Senpai/Antigravity-Videos/.agents/skills/ai-antigravity-video-skill/scripts/setup.sh \
  "$HOME"/*/*/.agents/skills/ai-antigravity-video-skill/scripts/setup.sh; do
  if [ -n "$candidate" ] && [ -f "$candidate" ]; then
    SKILL_SETUP="$candidate"
    break
  fi
done

if [ -z "$SKILL_SETUP" ]; then
  echo "ERROR: Could not find .agents/skills/ai-antigravity-video-skill/scripts/setup.sh" >&2
  exit 1
fi

bash "$SKILL_SETUP"
