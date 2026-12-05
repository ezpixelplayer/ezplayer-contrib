// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

/**
 * The jokes said out loud. Natural voices come from Piper (a free, open-source neural voice that runs on this computer,
 * no internet: https://github.com/rhasspy/piper), when its folder is there (by default <home>/ShowPlay/piper, with
 * piper.exe and a "voices" folder of .onnx voices); otherwise the computer's own voice (Windows: System.Speech; macOS:
 * say; Linux: espeak-ng, espeak or pico2wave), each character in its own kind of voice (a woman, a man, a girl, a boy, a deep Santa voice, an elf or a robot) and accent (American or British)
 * (a real man's voice when the computer has one; otherwise made from the voice it has, deeper or higher). All the lines
 * of a joke are made at once (one PowerShell on Windows, under a second), then put into ONE sound with each line where
 * its line starts on the lights, so the voice keeps time with the lights even when a sound takes a moment to start. The mouths follow the sound (as in sing).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { readWav, tempWav } from './audio.mjs';
import { plain } from './lights.mjs';

/**
 * the kinds of voice a character can have: a voice of that gender when the computer has one, and a pitch (1 = as it is;
 * <1 deeper, >1 higher). The pitch is changed by playing the sound faster or slower, so the voice is asked to speak
 * slower or faster to make up for it (the words keep their speed). With no voice of that gender (Windows often has only
 * Zira), a man is a woman's voice made deeper.
 */
export const VOICE_TYPES = {
    woman: { label: '👩 Woman', gender: 'Female', pitch: 1 },
    man: { label: '👨 Man', gender: 'Male', pitch: 1, other: 0.78 },
    girl: { label: '👧 Girl', gender: 'Female', pitch: 1.38 },
    boy: { label: '👦 Boy', gender: 'Male', pitch: 1.4, other: 1.25 },
    santa: { label: '🎅 Deep (Santa)', gender: 'Male', pitch: 0.82, other: 0.66 },
    elf: { label: '🧝 Elf (very high)', gender: 'Female', pitch: 1.7 },
    robot: { label: '🤖 Robot', gender: 'Male', pitch: 0.95, other: 0.85, robot: true },
};
export const VOICE_KEYS = Object.keys(VOICE_TYPES);

/** the accents a character can have, and Piper's woman's and man's voice for each */
export const ACCENTS = { us: { label: '🇺🇸 American', f: 'en_US-lessac-medium', m: 'en_US-ryan-medium' }, gb: { label: '🇬🇧 British', f: 'en_GB-jenny_dioco-medium', m: 'en_GB-northern_english_male-medium' } };
export const ACCENT_KEYS = Object.keys(ACCENTS);
/**
 * how Piper makes each kind of voice: from the woman's (f) or the man's (m) voice of the accent, and the pitch (a boy is
 * a man's voice made much higher, a girl a woman's a little higher, Santa a man's deeper and slower). Piper is asked to
 * speak slower by the same amount the pitch makes it quicker, so the words keep their speed.
 */
export const PIPER_VOICES = {
    woman: { sex: 'f', pitch: 1 },
    man: { sex: 'm', pitch: 1 },
    girl: { sex: 'f', pitch: 1.22 },
    boy: { sex: 'm', pitch: 1.42 },
    santa: { sex: 'm', pitch: 0.88, slow: 1.08 },
    elf: { sex: 'f', pitch: 1.38 },
    robot: { sex: 'm', pitch: 0.95, robot: true },
};
/** an older setting: "child" is now a girl or a boy */
export const kindOf = (type) => (type === 'child' ? 'girl' : Object.hasOwn(VOICE_TYPES, type) ? type : 'woman');

/** Piper's folder: { exe, voices: { name: model file } }, or null when it is not there */
export function findPiper(dir = '') {
    for (const d of [dir, path.join(os.homedir(), 'ShowPlay', 'piper')].filter(Boolean)) {
        const exe = path.join(d, process.platform === 'win32' ? 'piper.exe' : 'piper');
        if (!fs.existsSync(exe)) continue;
        const voices = {};
        for (const vd of [path.join(d, 'voices'), d]) {
            try { for (const f of fs.readdirSync(vd)) if (f.endsWith('.onnx') && fs.existsSync(path.join(vd, f + '.json'))) voices[f.slice(0, -5)] ??= path.join(vd, f); } catch (e) { /* no such folder */ }
        }
        if (Object.keys(voices).length) return { exe, voices };
    }
    return null;
}

/**
 * how Piper says a kind of voice in an accent here: { model, pitch, length, robot }, or null when it has no voice at all.
 * A voice that is not there: the same voice in the other accent, then the other voice of the accent, then any.
 */
export function piperPlan(type, piper, accent = 'us') {
    const t = PIPER_VOICES[kindOf(type)], a = ACCENTS[accent] ?? ACCENTS.us, other = accent === 'gb' ? ACCENTS.us : ACCENTS.gb, sex2 = t.sex === 'f' ? 'm' : 'f';
    const name = [a[t.sex], other[t.sex], a[sex2], other[sex2]].find((m) => piper?.voices[m]) ?? Object.keys(piper?.voices ?? {})[0];
    if (!name) return null;
    return { model: piper.voices[name], pitch: t.pitch, length: Math.round(t.pitch * (t.slow ?? 1) * 100) / 100, robot: !!t.robot };
}

/** the lines said by Piper: one Piper per voice (each loads its voice once and says all its lines) -> [{ rate, samples } or null] */
export async function speakPiper(lines, piper) {
    const out = lines.map(() => null), plans = lines.map((l) => piperPlan(l.type, piper, l.accent)), files = lines.map((_, i) => tempWav('piper' + i));
    const groups = new Map();
    plans.forEach((p, i) => { if (!p) return; const k = p.model + '|' + p.length; if (!groups.has(k)) groups.set(k, { p, idx: [] }); groups.get(k).idx.push(i); });
    await Promise.all([...groups.values()].map(({ p, idx }) => new Promise((done) => {
        let proc;
        try { proc = spawn(piper.exe, ['--model', p.model, '--json-input', '--length_scale', String(p.length), '--quiet'], { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true, cwd: path.dirname(piper.exe) }); }
        catch (e) { done(); return; }
        const t = setTimeout(() => proc.kill(), 60000);
        proc.on('error', () => { clearTimeout(t); done(); });
        proc.on('exit', () => { clearTimeout(t); done(); });
        proc.stdin.on('error', () => undefined);
        proc.stdin.end(idx.map((i) => JSON.stringify({ text: plain(lines[i].text).slice(0, 200), output_file: files[i] })).join('\n') + '\n');
    })));
    for (const [i, f] of files.entries()) {
        try {
            if (plans[i] && fs.existsSync(f)) {
                const w = readWav(f);
                let a = pitch(trim(w.mono(0, w.seconds), w.rate), plans[i].pitch);
                if (plans[i].robot) a = robot(a, w.rate);
                if (a.length > w.rate * 0.2) out[i] = { rate: w.rate, samples: a };
            }
        } catch (e) { out[i] = null; }
        fs.rm(f, () => undefined);
    }
    return out;
}
export const FPS = 20;   // mouth shapes a second
function run(cmd, args, ms = 30000) {
    return new Promise((ok) => {
        let p; try { p = spawn(cmd, args, { stdio: 'ignore', windowsHide: true }); } catch (e) { ok(false); return; }
        const t = setTimeout(() => p.kill(), ms);
        p.on('error', () => { clearTimeout(t); ok(false); });
        p.on('exit', (c) => { clearTimeout(t); ok(c === 0); });
    });
}
let installed = null;
/** this computer's voices [{ name, culture, gender }] (Windows only; elsewhere the default voice is used) */
export async function voicesHere() {
    if (installed) return installed;
    installed = [];
    if (process.platform !== 'win32') return installed;
    const file = tempWav('voices').replace(/\.wav$/, '.txt');
    // the older desktop voices (Microsoft Zira\u2026) and the newer ones (Microsoft Helia for Portuguese, any voice added in
    // Settings, Time & language, Speech): rt = a newer one, said through Windows.Media.SpeechSynthesis
    const ps = `$o = @(); try { Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; ` +
        `foreach ($v in $s.GetInstalledVoices()) { if ($v.Enabled) { $o += ($v.VoiceInfo.Name + '|' + $v.VoiceInfo.Culture.Name + '|' + $v.VoiceInfo.Gender + '|0') } }; $s.Dispose() } catch { }; ` +
        `try { Add-Type -AssemblyName System.Runtime.WindowsRuntime; [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime] | Out-Null; ` +
        `foreach ($v in [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices) { $o += ($v.DisplayName + '|' + $v.Language + '|' + $v.Gender + '|1') } } catch { }; ` +
        `$o | Set-Content -Encoding UTF8 '${file.replace(/'/g, "''")}'`;
    if (await run('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], 20000)) {
        try {
            const seen = new Set();
            installed = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.split('|')).filter((p) => p.length === 4)
                .map(([name, culture, gender, rt]) => ({ name, culture, gender, rt: rt === '1' })).filter((v) => !seen.has(v.name) && seen.add(v.name));
        } catch (e) { installed = []; }
    }
    fs.rm(file, () => undefined);
    return installed;
}

/** how a kind of voice is made here: { name (or ''), pitch, rate (-10..10, the voice's own speed), robot } */
export function voicePlan(type, lang, voices) {
    const t = VOICE_TYPES[kindOf(type)];
    const mine = voices.filter((v) => v.culture.toLowerCase().startsWith(String(lang || 'en').toLowerCase()));
    const fam = voices.filter((v) => v.culture.toLowerCase().startsWith(String(lang || 'en').slice(0, 2).toLowerCase()));
    const list = mine.length ? mine : fam.length ? fam : voices, same = list.find((v) => v.gender === t.gender), v = same ?? list[0];
    const pitch = same || t.other === undefined ? t.pitch : t.other;
    // a higher voice plays quicker: it is asked to speak slower (and a deeper one quicker)
    return { name: v?.name ?? '', rt: !!v?.rt, pitch, rate: Math.max(-10, Math.min(10, -Math.round(Math.log(pitch) / Math.log(1.1)))) || 0, robot: !!t.robot };
}

// the words as they are (accents too: "não", "é"), without what could break the command line
const clean = (s) => String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f"`$\\;|&<>(){}[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);

/**
 * the lines [{ text, type }] said out loud -> [{ rate, samples } or null] (null for every line: no voice here).
 * engine 'auto': Piper when its folder is there (the lines it could not say go to the computer's voice); 'system': the
 * computer's own voice only.
 */
export async function speakAll(lines, lang = 'en', engine = 'auto', piperDir = '') {
    const piper = engine === 'system' ? null : findPiper(piperDir);
    if (piper && (lang || 'en').toLowerCase().startsWith('en')) {
        const got = await speakPiper(lines, piper);
        const left = lines.map((l, i) => (got[i] ? null : i)).filter((i) => i !== null);
        if (!left.length) return got;
        const more = await speakSystem(left.map((i) => lines[i]), lang);
        left.forEach((i, k) => { got[i] = more[k]; });
        return got;
    }
    return speakSystem(lines, lang);
}

/** the lines said by the computer's own voice */
export async function speakSystem(lines, lang = 'en') {
    const files = lines.map((_, i) => tempWav('joke' + i)), out = lines.map(() => null);
    lang = /^[a-zA-Z-]{0,10}$/.test(lang) ? lang || 'en' : 'en';
    // the accent picks a voice of that country when the computer has one (en-GB, en-US)
    const voices = await voicesHere(), plans = lines.map((l) => voicePlan(l.type, /^en$/i.test(lang) && l.accent ? (l.accent === 'gb' ? 'en-GB' : 'en-US') : lang, voices));
    if (process.platform === 'win32') {
        // one PowerShell for the whole joke: starting it is the slow part
        const q = (x) => "'" + String(x).replace(/'/g, "''") + "'";
        const said = lines.map((l, i) => `@(${q(plans[i].name)},${plans[i].rate},${q(files[i])},${q(clean(l.text))},${plans[i].rt ? 1 : 0})`).join(',');
        // a newer voice (rt) through Windows.Media.SpeechSynthesis (its speed: 1.1 to the power of the rate), an older one through System.Speech
        const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $w = $null; ` +
            `foreach ($l in @(${said})) { if ($l[4] -eq 1) { try { ` +
            `if (-not $w) { Add-Type -AssemblyName System.Runtime.WindowsRuntime; [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime] | Out-Null; [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null; ` +
            `$at = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]; $w = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer }; ` +
            `$w.Voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -eq $l[0] } | Select-Object -First 1; ` +
            `try { $w.Options.SpeakingRate = [Math]::Max(0.5, [Math]::Min(3.0, [Math]::Pow(1.1, $l[1]))) } catch { }; ` +
            `$t = $at.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($w.SynthesizeTextToStreamAsync($l[3]))); $t.Wait(); $st = $t.Result; ` +
            `$r = New-Object Windows.Storage.Streams.DataReader($st.GetInputStreamAt(0)); $k = $at.MakeGenericMethod([UInt32]).Invoke($null, @($r.LoadAsync([UInt32]$st.Size))); $k.Wait(); ` +
            `$b = New-Object byte[] $st.Size; $r.ReadBytes($b); [IO.File]::WriteAllBytes($l[2], $b) } catch { } } else { ` +
            `if ($l[0]) { try { $s.SelectVoice($l[0]) } catch {} }; $s.Rate = $l[1]; $s.SetOutputToWaveFile($l[2]); $s.Speak($l[3]) } }; $s.Dispose()`;
        await run('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], 60000);
    } else {
        for (const [i, l] of lines.entries()) {
            const say = clean(l.text), f = files[i], wpm = String(Math.round(175 * 1.1 ** plans[i].rate));
            if (process.platform === 'darwin') await run('say', ['-r', wpm, '--data-format=LEI16@22050', '-o', f, say]);
            else await run('espeak-ng', ['-v', lang, '-s', wpm, '-w', f, say]) || await run('espeak', ['-v', lang, '-s', wpm, '-w', f, say]) || await run('pico2wave', ['-l', lang === 'en' ? 'en-US' : lang, '-w', f, say]);
        }
    }
    for (const [i, f] of files.entries()) {
        try {
            if (fs.existsSync(f)) {
                const w = readWav(f), p = plans[i];
                let a = pitch(trim(w.mono(0, w.seconds), w.rate), p.pitch);
                if (p.robot) a = robot(a, w.rate);
                out[i] = { rate: w.rate, samples: a };
            }
        } catch (e) { out[i] = null; }
        fs.rm(f, () => undefined);
    }
    return out;
}

/** a robot: the voice multiplied by a low hum (ring modulation) and a little rougher */
export function robot(a, rate) {
    const out = new Int16Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = Math.round((a[i] * (0.55 + 0.45 * Math.sin(i / rate * 2 * Math.PI * 55))) / 2048) * 2048 * 0.5 + a[i] * 0.5;
    return out;
}

/** the silence before and after the words taken off (the voice starts with the line) */
export function trim(a, rate) {
    let s = 0, e = a.length;
    while (s < e && Math.abs(a[s]) < 300) s++;
    while (e > s && Math.abs(a[e - 1]) < 300) e--;
    return a.subarray(Math.max(0, s - Math.floor(rate * 0.02)), Math.min(a.length, e + Math.floor(rate * 0.05)));
}

/** a higher (f > 1, also quicker) or deeper (f < 1, slower) voice, by playing the samples faster or slower */
export function pitch(a, f) {
    if (f === 1 || !a.length) return a;
    const n = Math.max(1, Math.floor(a.length / f)), out = new Int16Array(n);
    for (let i = 0; i < n; i++) { const x = i * f, k = Math.floor(x), t = x - k; out[i] = (a[k] ?? 0) * (1 - t) + (a[k + 1] ?? a[k] ?? 0) * t; }
    return out;
}

/** the lines' sounds placed at their times (seconds) -> one sound; all at the same rate (the first one's) */
export function jokeClip(parts) {
    const got = parts.filter((p) => p.v);
    if (!got.length) return null;
    const rate = got[0].v.rate, end = Math.max(...got.map((p) => p.at + p.v.samples.length / p.v.rate)), out = new Int16Array(Math.ceil((end + 0.2) * rate));
    for (const p of got) {
        const k = p.v.rate / rate, s0 = Math.floor(p.at * rate), n = Math.floor(p.v.samples.length / k);
        for (let i = 0; i < n && s0 + i < out.length; i++) out[s0 + i] = p.v.samples[Math.floor(i * k)];
    }
    return { rate, samples: out };
}

/** loudness and kind of sound, 20 times a second -> mouth shapes (as in sing) */
export function mouthTrack(rate, a) {
    const step = Math.max(1, Math.floor(rate / FPS)), rms = [], zcr = [];
    for (let i = 0; i + step <= a.length; i += step) {
        let s = 0, z = 0;
        for (let j = i; j < i + step; j++) { s += a[j] * a[j]; if (j > i && (a[j] >= 0) !== (a[j - 1] >= 0)) z++; }
        rms.push(Math.sqrt(s / step) / 32768); zcr.push(z / step);
    }
    if (!rms.length) return [];
    const top = [...rms].sort((x, y) => x - y)[Math.floor(rms.length * 0.95)] || 1e-9, gate = Math.max(0.008, top * 0.12);
    const shapes = rms.map((r, i) => {
        const z = zcr[i], lv = r < gate ? 0 : Math.min(1, (r - gate) / Math.max(1e-9, top - gate));
        return lv < 0.08 ? 'rest' : z > 0.18 ? (lv < 0.5 ? 'E' : 'etc') : lv < 0.35 ? (z > 0.08 ? 'E' : 'MBP') : lv < 0.7 ? 'AI' : z < 0.05 ? 'O' : 'AI';
    });
    return shapes.map((s, i) => (i > 0 && i < shapes.length - 1 && shapes[i - 1] === shapes[i + 1] && shapes[i - 1] !== s ? shapes[i - 1] : s));
}
