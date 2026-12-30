"""Run in the karaoke worker image with python3.11 -I. No account or network."""
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("words", "/app/scripts/word-subtitles.py")
words = importlib.util.module_from_spec(spec)
spec.loader.exec_module(words)


class Subtitles(unittest.TestCase):
    def test_no_model_and_no_voice(self):
        with tempfile.TemporaryDirectory() as temp:
            before = Path.cwd()
            try:
                os.chdir(temp)
                cues = [dict(ordinal=i, startMs=i*1000, durationMs=1000, voiced=bool(i),
                             narration=r"Xin chào {\pos(10,10)}\N thử chữ tiếng Việt.")
                        for i in range(2)]
                Path("cues.json").write_text(json.dumps(cues))
                Path("audio.raw").write_bytes(bytes(32000)+b"\x10\x40"*16000)
                words.board(Path("missing"))
                for i in range(2):
                    text = Path(f"shot-{i}.ass").read_text()
                    self.assertNotIn("43E7FF",text)
                    self.assertNotIn(r"\pos",text)
                    self.assertIn("Việt.",text)
                    self.assertIn("0:00:01.00",text)
            finally:
                os.chdir(before)

    def test_single_active_word_and_pause(self):
        audio = words.np.zeros(16000)
        audio[:9000] = .5
        rows = words.highlight(["Mặt","Trời"],[0,20,100],audio,0,100,[r"Mặt\NTrời"])
        self.assertEqual([x.count("43E7FF") for x in rows], [1,1,0])
        self.assertIn("}Mặt{", rows[0])
        self.assertIn("}Trời{", rows[1])
        self.assertIn("0:00:01.00",rows[2])

    def test_leading_pause(self):
        audio = words.np.zeros(16000)
        audio[3200:] = .4
        rows = words.highlight(["Tép","có"], [0,34,100], audio, 500,600, ["Tép có"])
        self.assertIn("0:00:05.00,0:00:05.20", rows[0])
        self.assertNotIn("43E7FF", rows[0])
        self.assertIn("0:00:05.20,0:00:05.34", rows[1])
        self.assertIn("}Tép{", rows[1])
        self.assertIn("0:00:05.34,0:00:06.00", rows[2])

    def test_text_preserved(self):
        text = "Mái hiên đã che khuất Mặt Trời, vậy ánh sáng xanh từ đâu đến mắt ta?"
        groups = list(words.phrases(text.split()))
        self.assertEqual(" ".join(t.replace(r"\N"," ") for _,_,t in groups),text)
        self.assertTrue(all(t.count(r"\N")<=1 for _,_,t in groups))


if __name__ == "__main__":
    unittest.main()
