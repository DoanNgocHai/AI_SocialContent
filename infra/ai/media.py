import base64
import io
import json
import secrets
import wave
from http.server import BaseHTTPRequestHandler, HTTPServer

import openvino_genai as ov
from PIL import Image
from piper import PiperVoice

voice = PiperVoice.load("/models/vi_VN-vais1000-medium.onnx")
pipe = ov.Text2ImagePipeline("/models/lcm")
pipe.reshape(1, 512, 320, 1.0)
pipe.compile("CPU", INFERENCE_NUM_THREADS=4, NUM_STREAMS=1)


class LocalMedia(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        try:
            length = int(self.headers["Content-Length"])
            if not 0 < length <= 2048 or self.path not in ("/voice", "/image"):
                raise ValueError()
            text = json.loads(self.rfile.read(length))["text"]
            if not isinstance(text, str) or not 0 < len(text) <= 360:
                raise ValueError()
            output = io.BytesIO()
            if self.path == "/voice":
                with wave.open(output, "wb") as wav:
                    voice.synthesize_wav(text, wav)
            else:
                tensor = pipe.generate(text, width=320, height=512, num_inference_steps=4, guidance_scale=1.0, rng_seed=secrets.randbits(31))
                Image.fromarray(tensor.data[0]).save(output, format="JPEG", quality=94)
            payload = base64.b64encode(output.getvalue())
            self.send_response(200)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        except Exception as error:
            print(type(error).__name__, flush=True)
            self.send_error(422)


HTTPServer(("0.0.0.0", 8080), LocalMedia).serve_forever()
