#!/usr/bin/env python3
"""Records the Arabic lines in the Egyptian dialect with VoiceTut, a free voice trained on Egyptian speech (Apache-2.0).
Needs ffmpeg, a Python with torch, github.com/k2-fsa/OmniVoice, and: pip install voicetut-tts pyworld librosa

    node tools/lines.mjs > lines.json
    python3 tools/voices_ar.py lines.json MODEL_FOLDER [--all, or the ids of lines to record again]

MODEL_FOLDER is a copy of huggingface.co/mohammedaly22/VoiceTut-TTS. What the voice reads is in tools/arabic.txt, with tashkeel:
a new Arabic line needs a line there too.
"""
import json, os, sys
import numpy as np
import voices

SPOKEN = dict(l.rstrip('\n').split('|') for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arabic.txt')) if '|' in l and l[0] != '#')
CALLER = 'Karim'  # the race: excited
STORY = 'Karim'  # the story: the same man, calm
WHO = {'tumo': 'Ali', 'brakk': 'Shaker', 'nilo': 'Hassan'}
OTHER = 'Rana'


def excite(path, up=4, wide=1.3, fast=1.15):
    """A livelier copy of a voice for the model to follow: higher, faster, with a wider melody."""
    import librosa, pyworld as pw, soundfile as sf, tempfile
    x, rate = librosa.load(path, sr=24000, duration=9)
    x = x.astype(np.float64)
    f, t = pw.harvest(x, rate)
    envelope, air = pw.cheaptrick(x, f, t, rate), pw.d4c(x, f, t, rate)
    v = f > 0
    middle = np.median(np.log(f[v]))
    f[v] = np.exp(middle + up / 12 * np.log(2) + (np.log(f[v]) - middle) * wide)
    y = pw.synthesize(f, envelope, air, rate, 5.0 / fast)
    out = os.path.join(tempfile.mkdtemp(), 'excited.wav')
    sf.write(out, (y / np.abs(y).max() * 0.9).astype(np.float32), rate)
    return out


def model(folder):
    from voicetut_tts import VoiceTutTTS
    tts = VoiceTutTTS.from_pretrained(folder, device='cpu', dtype='bfloat16')
    voice = next(r for r in json.load(open(os.path.join(folder, 'reference_speakers', 'references.json'))) if r['speaker_name'] == CALLER)
    tts.excited = {'ref_audio': excite(os.path.join(folder, voice['audio_path'])), 'ref_text': voice['reference_text']}
    return tts


def record(tts, text, lang, who, steps=24, speed=1.0):
    spoken = SPOKEN[text]
    how = {'speaker': WHO.get(who, OTHER)} if who else {'speaker': STORY} if spoken.endswith('.') else tts.excited
    return voices.encode(tts.synthesize(spoken, num_step=steps, speed=speed, normalize=False, **how), 24000)


if __name__ == '__main__':
    voices.main(sys.argv[1], 'ar', sys.argv[2], *sys.argv[3:], model=model, record=record)
