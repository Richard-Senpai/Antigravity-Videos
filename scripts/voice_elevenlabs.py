#!/usr/bin/env python3
"""Narration + exact word timings via ElevenLabs TTS (/with-timestamps).

Replaces Kokoro + Whisper for a single project while producing the exact files
expected by the ai-antigravity-video-skill pipeline:
  - data/narration.wav  (48 kHz mono 16-bit PCM WAV, read by tools/mix.py)
  - data/lines.json     ({duration, voice, model, speed, lines: [{i, text, start, end}]})
  - data/words.json     ([{w, line, s, e}])
  - data/words.txt      (human-readable timing dump)

Usage:
  python3 scripts/voice_elevenlabs.py <project_dir>
  python3 scripts/voice_elevenlabs.py <project_dir> --dry-run
  python3 scripts/voice_elevenlabs.py <project_dir> --voice 21m00Tcm4TlvDq8ikWAM --model eleven_flash_v2_5

Never prints, logs, or commits any API key. Sends `xi-api-key` from
ELEVENLABS_API_KEY if present in the environment; otherwise lets Antigravity's
Network Secret proxy attach it on outbound requests to api.elevenlabs.io.
"""
import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path

DEFAULT_VOICE = 'JBFqnCBsd6RMkjVDRZzb'   # George (storyteller)
FEMALE_VOICE = '21m00Tcm4TlvDq8ikWAM'    # Rachel (female narrator)
DEFAULT_MODEL = 'eleven_v4'
OUTPUT_FORMAT = 'mp3_44100_128'
SR = 48000

norm = lambda w: re.sub(r'[^a-z0-9]+', '', w.lower())


def cache_key(payload_meta: dict) -> str:
    raw = json.dumps(payload_meta, sort_keys=True, ensure_ascii=False).encode('utf-8')
    return hashlib.sha256(raw).hexdigest()


def call_elevenlabs(text: str, voice_id: str, model_id: str,
                    previous_text: str | None, next_text: str | None) -> dict:
    url = f'https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format={OUTPUT_FORMAT}'
    body: dict = {
        'text': text,
        'model_id': model_id,
    }
    if previous_text:
        body['previous_text'] = previous_text
    if next_text:
        body['next_text'] = next_text

    headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    }
    api_key = (os.environ.get('PH_ELEVENLABS_API_KEY') or os.environ.get('ELEVENLABS_API_KEY') or '').strip()
    if api_key:
        headers['xi-api-key'] = api_key

    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode('utf-8'),
        headers=headers,
        method='POST',
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            return json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        err_body = ''
        try:
            err_body = e.read().decode('utf-8', errors='replace')
        except Exception:
            pass
        # Scrub anything that could resemble a secret just in case, though ElevenLabs doesn't echo keys
        snippet = err_body[:500].strip()
        if e.code in (401, 402, 403):
            if 'detected_unusual_activity' in snippet:
                raise SystemExit(
                    'ERROR: ElevenLabs returned HTTP 401 (detected_unusual_activity — Free-tier cloud IP block).\n'
                    'Stopping without retrying or falling back to Kokoro.\n'
                    'Upload a single browser-generated MP3 to /home/antigravity/upload/<file>.mp3 and run:\n'
                    '  SKILL/scripts/py SKILL/scripts/words.py <project> --audio /home/antigravity/upload/<file>.mp3'
                )
            raise SystemExit(
                f'ERROR: ElevenLabs API failed with HTTP {e.code} (check API key, plan tier, or remaining credits).\n'
                f'Details: {snippet}\n'
                'Stopping without retrying or falling back to Kokoro.'
            )
        raise SystemExit(f'ERROR: ElevenLabs HTTP {e.code}: {snippet}')
    except urllib.error.URLError as e:
        raise SystemExit(f'ERROR: Could not reach api.elevenlabs.io: {e.reason}')


def alignment_to_words(alignment: dict | None) -> list[tuple[str, float, float]]:
    """Group ElevenLabs character-level alignment arrays into [(word, s, e), ...]."""
    if not alignment:
        return []
    chars = alignment.get('characters') or []
    starts = alignment.get('character_start_times_seconds') or []
    ends = alignment.get('character_end_times_seconds') or []
    n = min(len(chars), len(starts), len(ends))
    words: list[tuple[str, float, float]] = []
    cur_chars: list[str] = []
    cur_s: float | None = None
    cur_e: float | None = None
    for i in range(n):
        ch = chars[i]
        s = float(starts[i])
        e = float(ends[i])
        if ch.isspace():
            if cur_chars and cur_s is not None and cur_e is not None:
                tok = ''.join(cur_chars)
                if norm(tok):
                    words.append((tok, cur_s, cur_e))
            cur_chars, cur_s, cur_e = [], None, None
        else:
            if cur_s is None:
                cur_s = s
            cur_e = max(cur_e if cur_e is not None else e, e)
            cur_chars.append(ch)
    if cur_chars and cur_s is not None and cur_e is not None:
        tok = ''.join(cur_chars)
        if norm(tok):
            words.append((tok, cur_s, cur_e))
    return words


def align_words(script_words: list[str], heard: list[tuple[str, float, float]],
                t0: float, t1: float) -> list[tuple[float, float]]:
    """Align script tokens to ElevenLabs word spans, filling any unmatched gaps by length."""
    a = [norm(w) for w in script_words]
    b = [norm(h[0]) for h in heard]
    times: list[tuple[float, float] | None] = [None] * len(a)
    for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (heard[blk.b + k][1], heard[blk.b + k][2])
    i = 0
    while i < len(a):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(a) and times[j] is None:
            j += 1
        lo = times[i - 1][1] if i > 0 and times[i - 1] is not None else t0
        hi = times[j][0] if j < len(a) and times[j] is not None else t1
        if hi <= lo:
            hi = lo + 0.05 * (j - i)
        lengths = [max(1, len(a[k])) for k in range(i, j)]
        tot = sum(lengths)
        cur = lo
        for k, length in zip(range(i, j), lengths):
            dur = (hi - lo) * length / tot
            times[k] = (cur, cur + dur * 0.92)
            cur += dur
        i = j
    return [(s, e) for s, e in times]  # type: ignore[misc]


def decode_mp3_to_wav(mp3_bytes: bytes, wav_path: Path) -> float:
    """Decode ElevenLabs MP3 bytes into 48 kHz mono 16-bit PCM WAV and return exact duration."""
    mp3_path = wav_path.with_suffix('.mp3')
    mp3_path.write_bytes(mp3_bytes)
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-i', str(mp3_path), '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', str(wav_path)],
        check=True,
    )
    mp3_path.unlink(missing_ok=True)
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(wav_path)],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    return float(out)


def make_silence_wav(dur_s: float, wav_path: Path) -> None:
    dur_s = max(0.0, float(dur_s))
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'anullsrc=r={SR}:cl=mono',
         '-t', f'{dur_s:.6f}', '-c:a', 'pcm_s16le', str(wav_path)],
        check=True,
    )


def main() -> None:
    ap = argparse.ArgumentParser(description='Generate ElevenLabs narration + word timings for a Tall Tale / Faceless Shorts project.')
    ap.add_argument('project', help='Path to project folder containing script.json')
    ap.add_argument('--voice', help=f'ElevenLabs voice ID (default: {DEFAULT_VOICE})')
    ap.add_argument('--female', action='store_true', help=f'Use female narrator voice ({FEMALE_VOICE})')
    ap.add_argument('--model', help=f'ElevenLabs model_id (default: {DEFAULT_MODEL})')
    ap.add_argument('--max-chars', type=int, default=1000, help='Abort before calling API if total chars exceed this limit (default: 1000)')
    ap.add_argument('--dry-run', action='store_true', help='Validate script.json and print character count without calling ElevenLabs')
    args = ap.parse_args()

    proj = Path(args.project).resolve()
    script_path = proj / 'script.json'
    if not script_path.exists():
        raise SystemExit(f'ERROR: {script_path} not found')

    S = json.loads(script_path.read_text(encoding='utf-8'))
    lines_cfg = S.get('lines') or []
    if not lines_cfg:
        raise SystemExit('ERROR: script.json has no lines')

    voice_id = args.voice or (FEMALE_VOICE if args.female else S.get('voice_id') or S.get('elevenlabs_voice_id') or DEFAULT_VOICE)
    model_id = args.model or S.get('model_id') or S.get('elevenlabs_model_id') or DEFAULT_MODEL
    lead = float(S.get('lead', 0.4))
    outro = float(S.get('outro', 0.9))
    default_gap = float(S.get('gap', 0.25))

    total_chars = sum(len(ln['text'].strip()) for ln in lines_cfg)
    print(f'Project: {proj.name} | Lines: {len(lines_cfg)} | Total chars: {total_chars} | Voice: {voice_id} | Model: {model_id}')
    if total_chars > args.max_chars:
        raise SystemExit(
            f'ERROR: Script has {total_chars} characters, exceeding --max-chars={args.max_chars}. '
            'Trim the script or get explicit user confirmation before raising --max-chars.'
        )
    if args.dry_run:
        print('Dry run OK — no API calls made.')
        return

    cache_dir = proj / '.cache' / 'elevenlabs'
    cache_dir.mkdir(parents=True, exist_ok=True)
    data_dir = proj / 'data'
    data_dir.mkdir(parents=True, exist_ok=True)

    responses: list[dict] = []
    cached_hits = 0
    for i, ln in enumerate(lines_cfg):
        text = ln['text'].strip()
        prev_text = lines_cfg[i - 1]['text'].strip() if i > 0 else ''
        next_text = lines_cfg[i + 1]['text'].strip() if i < len(lines_cfg) - 1 else ''
        meta = {
            'text': text,
            'voice_id': voice_id,
            'model_id': model_id,
            'output_format': OUTPUT_FORMAT,
            'previous_text': prev_text,
            'next_text': next_text,
        }
        h = cache_key(meta)
        cfile = cache_dir / f'{h}.json'
        if cfile.exists():
            resp = json.loads(cfile.read_text(encoding='utf-8'))
            cached_hits += 1
            status = 'cached'
        else:
            resp = call_elevenlabs(text, voice_id, model_id, prev_text or None, next_text or None)
            if 'audio_base64' not in resp:
                raise SystemExit(f'ERROR: ElevenLabs response for line {i} missing audio_base64')
            cfile.write_text(json.dumps(resp), encoding='utf-8')
            status = 'fetched'
        responses.append(resp)
        print(f'  [{i:02d}/{len(lines_cfg) - 1:02d}] ({status}) {len(text):3d} chars: {text}', flush=True)

    print(f'ElevenLabs complete: {len(responses) - cached_hits} fetched, {cached_hits} from cache.')

    # Decode each line sequentially, assemble narration.wav with FFmpeg, and build lines.json + words.json
    with tempfile.TemporaryDirectory(prefix='el_tts_') as tmp:
        tmp_dir = Path(tmp)
        concat_parts: list[Path] = []
        cursor = 0.0

        if lead > 0:
            lead_wav = tmp_dir / 'lead.wav'
            make_silence_wav(lead, lead_wav)
            concat_parts.append(lead_wav)
            cursor += lead

        lines_out: list[dict] = []
        words_out: list[dict] = []

        for i, (ln, resp) in enumerate(zip(lines_cfg, responses)):
            text = ln['text'].strip()
            line_wav = tmp_dir / f'line_{i:03d}.wav'
            audio_bytes = base64.b64decode(resp['audio_base64'])
            dur = decode_mp3_to_wav(audio_bytes, line_wav)
            concat_parts.append(line_wav)

            l_start = cursor
            l_end = cursor + dur
            lines_out.append({
                'i': i,
                'text': text,
                'start': round(l_start, 3),
                'end': round(l_end, 3),
            })

            alignment = resp.get('alignment') or resp.get('normalized_alignment')
            heard_local = alignment_to_words(alignment)
            heard_abs = [(w, l_start + s, l_start + e) for w, s, e in heard_local]
            script_toks = [w for w in text.split() if norm(w)]
            aligned = align_words(script_toks, heard_abs, l_start, l_end)

            for tok, (ws, we) in zip(script_toks, aligned):
                ws_c = round(min(max(ws, l_start), l_end), 3)
                we_c = round(min(max(we, ws_c), l_end), 3)
                words_out.append({'w': tok, 'line': i, 's': ws_c, 'e': we_c})

            print(f'{i:2d} {l_start:6.2f}-{l_end:6.2f}  {text}')
            cursor = l_end

            if 'gap' in ln:
                gap_s = float(ln['gap'])
            elif re.search(r'[.?!]["\')]*$', text):
                gap_s = default_gap
            else:
                gap_s = 0.04
            if gap_s > 0:
                gap_wav = tmp_dir / f'gap_{i:03d}.wav'
                make_silence_wav(gap_s, gap_wav)
                concat_parts.append(gap_wav)
                cursor += gap_s

        if outro > 0:
            outro_wav = tmp_dir / 'outro.wav'
            make_silence_wav(outro, outro_wav)
            concat_parts.append(outro_wav)
            cursor += outro

        list_file = tmp_dir / 'concat.txt'
        list_file.write_text('\n'.join(f"file '{p.as_posix()}'" for p in concat_parts) + '\n', encoding='utf-8')
        out_wav = data_dir / 'narration.wav'
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(list_file),
             '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', str(out_wav)],
            check=True,
        )
        final_dur = float(subprocess.run(
            ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(out_wav)],
            capture_output=True, text=True, check=True,
        ).stdout.strip())

    (data_dir / 'lines.json').write_text(
        json.dumps({
            'duration': round(final_dur, 3),
            'voice': voice_id,
            'model': model_id,
            'speed': 1.0,
            'lines': lines_out,
        }, indent=1),
        encoding='utf-8',
    )
    (data_dir / 'words.json').write_text(json.dumps(words_out, indent=1), encoding='utf-8')
    (data_dir / 'words.txt').write_text(
        '\n'.join(f"{w['s']:7.2f} {w['e']:7.2f}  L{w['line']:<2d} {w['w']}" for w in words_out) + '\n',
        encoding='utf-8',
    )
    print(f'Wrote {out_wav} ({final_dur:.2f} s), data/lines.json ({len(lines_out)} lines), data/words.json ({len(words_out)} words), data/words.txt')


if __name__ == '__main__':
    main()
