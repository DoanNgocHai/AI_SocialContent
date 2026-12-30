FROM python:3.11-slim-bookworm@sha256:239247b4474bd06f64928957080b8b3f0e6b889288c1d1c9cbe77ad489628254
RUN pip install --no-cache-dir --only-binary=:all: openvino-genai==2025.4.1.0 piper-tts==1.3.0 pillow==12.1.1
COPY media.py /media.py
USER 65534
CMD ["python","-B","/media.py"]
