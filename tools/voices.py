#!/usr/bin/env python3
"""Records the lines the game says, with the free Supertonic 3 voices. Needs ffmpeg and: pip install sherpa-onnx numpy

    node tools/lines.mjs > lines.json
    python3 tools/voices.py lines.json ar MODEL_FOLDER            records the lines that have no recording yet
    python3 tools/voices.py lines.json ar MODEL_FOLDER "id" "id"  records these again
    python3 tools/voices.py lines.json ar MODEL_FOLDER --all      records everything again

MODEL_FOLDER is the unpacked sherpa-onnx-supertonic-3-tts-int8-2026-05-11, from the releases of github.com/k2-fsa/sherpa-onnx.
When you change a translation, record its line again: the game cannot tell that the words are old.
"""
import json, os, subprocess, sys
import numpy as np, sherpa_onnx as S

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'voice')
# speaker: (voice of the model, speed). '' is the caller of the race, who also tells the story.
WHO = {'': (8, 1.08), 'tumo': (6, 0.92), 'brakk': (9, 0.98), 'nilo': (5, 1.0)}
OTHER = (2, 1.0)
# How a word is written for the voice when it reads the normal spelling wrongly: { language: { written: spoken } }
SPOKEN = {
    'en': {'2nd': 'second', '3rd': 'third', '4th': 'fourth', '5th': 'fifth', '6th': 'sixth'},
    'ar': {
        **{f'المرحلة {n}:': f'المرحلة {word}،' for n, word in {10: 'العاشرة', 1: 'الأولى', 2: 'التانية', 3: 'التالتة', 4: 'الرابعة', 5: 'الخامسة', 6: 'السادسة', 7: 'السابعة', 8: 'التامنة', 9: 'التاسعة'}.items()},
        'اللفة 1 من 3': 'اللفة الأولى من تلاتة', 'اللفة 2 من 3': 'اللفة التانية من تلاتة', 'الجزء 1 من 3': 'الجزء الأول من تلاتة', 'الجزء 2 من 3': 'الجزء التاني من تلاتة',
        'الـ 3 حشايش': 'التلات حشايش', '3 لولي': 'تلات لولي', '3': 'تلات', '4': 'أربع', '5': 'خمس', '6': 'ست', '7': 'سبع', '8': 'تمن', '9': 'تسع',
    },
    'fr': {'2e': 'deuxième', '3e': 'troisième', '4e': 'quatrième', '5e': 'cinquième', '6e': 'sixième'},
}


def model(folder):
    f = lambda n: os.path.join(folder, n)
    m = S.OfflineTtsSupertonicModelConfig(duration_predictor=f('duration_predictor.int8.onnx'), text_encoder=f('text_encoder.int8.onnx'), vector_estimator=f('vector_estimator.int8.onnx'), vocoder=f('vocoder.int8.onnx'), tts_json=f('tts.json'), unicode_indexer=f('unicode_indexer.bin'), voice_style=f('voice.bin'))
    return S.OfflineTts(S.OfflineTtsConfig(model=S.OfflineTtsModelConfig(supertonic=m, num_threads=1)))


def record(tts, text, lang, who, steps=10):
    for a, b in SPOKEN[lang].items():
        text = text.replace(a, b)
    c = S.GenerationConfig()
    c.sid, c.speed = WHO.get(who, OTHER)
    c.num_steps, c.extra = steps, {'lang': lang}
    a = tts.generate(text, c)
    x = np.array(a.samples, dtype=np.float32)
    loud = np.flatnonzero(np.abs(x) > 0.012 * max(1e-6, np.abs(x).max()) + 0.004)  # cut the silence at both ends
    if len(loud):
        x = x[max(0, loud[0] - a.sample_rate // 50):loud[-1] + a.sample_rate // 12]
    level = np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) if (np.abs(x) > 0.02).any() else 1
    x = np.tanh(x * 0.17 / level * 1.05)  # the same loudness for every line
    raw = (x * 32000).astype('<i2').tobytes()
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(a.sample_rate), '-ac', '1', '-i', '-', '-ar', '24000', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=raw, stdout=subprocess.PIPE, check=True).stdout


def main(listing, lang, folder, *again):
    lines = json.load(open(listing))[lang]
    index_file, sound_file = os.path.join(HERE, lang + '.json'), os.path.join(HERE, lang + '.mp3')
    clips = {}
    if os.path.exists(index_file) and '--all' not in again:
        data = open(sound_file, 'rb').read()
        if data[:3] == b'ID3':  # a label that some places put in front of an MP3
            data = data[10 + (data[6] << 21 | data[7] << 14 | data[8] << 7 | data[9]):]
        clips = {k: data[a:a + n] for k, (a, n) in json.load(open(index_file)).items()}
    tts = None
    for l in lines:
        if l['id'] in clips and l['id'] not in again:
            continue
        tts = tts or model(folder)
        clips[l['id']] = record(tts, l['text'], lang, l['who'])
        print(lang, l['id'][:60], len(clips[l['id']]), flush=True)
    index, at = {}, 0
    with open(sound_file, 'wb') as f:
        for l in lines:
            c = clips[l['id']]
            index[l['id']] = [at, len(c)]
            at += len(c)
            f.write(c)
    json.dump(index, open(index_file, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(lang, len(index), 'lines', at, 'bytes')


main(*sys.argv[1:])
