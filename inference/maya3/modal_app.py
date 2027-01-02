
import base64
import binascii
import hmac
import io
import json
import os
import re

import modal
import soundfile as sf

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import Response

app = modal.App("talkingbird-maya3")

image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("git", "libsndfile1")
    .run_commands(
        'pip install "maya3[server] @ '
        'git+https://github.com/MayaResearch/maya2-native" '
        '--extra-index-url https://download.pytorch.org/whl/cu128'
    )
    .pip_install("soundfile", "fastapi")
)

volume = modal.Volume.from_name(
    "talkingbird-maya3-cache-v2",
    create_if_missing=True,
    version=2,
)


# Registered voices live in GPU memory only, so keep a copy on the volume.
VOICE_DIR = "/root/.cache/huggingface/tb_voices"


@app.cls(
    image=image,
    gpu="H100",
    timeout=900,
    startup_timeout=900,
    scaledown_window=30,
    max_containers=1,
    volumes={
        "/root/.cache/huggingface": volume,
    },
    secrets=[
        modal.Secret.from_name("talkingbirdapi"),
    ],
)
class Maya3Service:

    @modal.enter()
    def load_model(self):
        from maya3 import Maya3TTS

        print("Loading Maya3...")

        self.tts = Maya3TTS.from_pretrained(
            "maya-research/maya2-native",
            max_seats=1,
        )

        self.restore_voices()
        volume.commit()

        print("Maya3 ready!")

    def restore_voices(self):
        os.makedirs(VOICE_DIR, exist_ok=True)

        for name in os.listdir(VOICE_DIR):
            if not name.endswith(".json"):
                continue

            voice_id = name[:-5]

            try:
                with open(f"{VOICE_DIR}/{name}", encoding="utf-8") as file:
                    meta = json.load(file)

                waveform, sample_rate = sf.read(
                    f"{VOICE_DIR}/{voice_id}.audio", dtype="float32"
                )

                self.tts.register_voice(
                    voice_id, ref_audio=(waveform, sample_rate), **meta
                )
            except Exception as exc:
                print(f"Could not restore voice {voice_id}: {exc}")

    def authenticate(self, authorization: str):
        expected = os.environ["API_TOKEN"]

        supplied = authorization.removeprefix(
            "Bearer "
        ).strip()

        if not hmac.compare_digest(supplied, expected):
            raise HTTPException(401, "Unauthorized")

    @modal.asgi_app()
    def web_app(self):

        api = FastAPI(
            title="Talkingbirds Maya3 API",
            version="1.0.0",
        )

        supported_languages = {
            "as", "bn", "en", "gu", "hi", "kn",
            "ml", "mr", "or", "pa", "ta", "te",
        }

        voice_id_pattern = re.compile(
            r"^tb_[A-Za-z0-9_-]{8,60}$"
        )

        @api.get("/health")
        async def health():
            return {
                "status": "ok",
                "model": "maya3",
            }

        # -----------------------------------------
        # Text to speech
        # -----------------------------------------

        @api.post("/generate")
        async def generate(
            request: Request,
            authorization: str = Header(default=""),
        ):

            self.authenticate(authorization)

            data = await request.json()

            text = data.get("text", "")
            lang = data.get("lang", "bn")
            voice = data.get("voice", "Ahana")

            if not isinstance(text, str) or not text.strip():
                raise HTTPException(400, "Text cannot be empty")

            if len(text) > 3000:
                raise HTTPException(400, "Text too long")

            if lang not in supported_languages:
                raise HTTPException(400, "Unsupported language")

            if not isinstance(voice, str):
                raise HTTPException(400, "Invalid voice")

            try:
                audio = self.tts.generate(
                    text,
                    lang=lang,
                    voice=voice,
                    normalize=True,
                )

                buffer = io.BytesIO()

                sf.write(
                    buffer,
                    audio,
                    24000,
                    format="WAV",
                    subtype="PCM_16",
                )

                return Response(
                    content=buffer.getvalue(),
                    media_type="audio/wav",
                    headers={
                        "Content-Disposition":
                            'inline; filename="speech.wav"',
                    },
                )

            except Exception as exc:
                print(f"Maya3 generation error: {exc}")

                raise HTTPException(
                    500,
                    "Audio generation failed",
                )

        # -----------------------------------------
        # List registered custom voices
        # -----------------------------------------

        @api.get("/voices")
        async def list_voices(
            authorization: str = Header(default=""),
        ):

            self.authenticate(authorization)

            return {
                "voices": [
                    voice_id
                    for voice_id in self.tts.voices
                    if voice_id.startswith("tb_")
                ],
            }

        # -----------------------------------------
        # Register voice
        # -----------------------------------------

        @api.post("/voices/register")
        async def register_voice(
            request: Request,
            authorization: str = Header(default=""),
        ):

            self.authenticate(authorization)

            data = await request.json()

            voice_id = data.get("voice_id")
            audio_b64 = data.get("ref_audio_b64")
            ref_text = data.get("ref_text")
            lang = data.get("lang")
            mode = data.get("mode", "icl_spk")

            if (
                not isinstance(voice_id, str)
                or not voice_id_pattern.fullmatch(voice_id)
            ):
                raise HTTPException(400, "Invalid voice ID")

            if not isinstance(audio_b64, str):
                raise HTTPException(400, "Reference audio is required")

            if lang not in supported_languages:
                raise HTTPException(400, "Unsupported reference language")

            if mode not in {"icl_spk", "icl", "spk"}:
                raise HTTPException(400, "Unsupported cloning mode")

            if mode in {"icl_spk", "icl"}:
                if not isinstance(ref_text, str) or not ref_text.strip():
                    raise HTTPException(400, "Exact transcript is required")

            try:
                audio_bytes = base64.b64decode(
                    audio_b64,
                    validate=True,
                )
            except (binascii.Error, ValueError):
                raise HTTPException(400, "Invalid base64 audio")

            if len(audio_bytes) > 20 * 1024 * 1024:
                raise HTTPException(413, "Audio file is too large")

            try:
                audio_buffer = io.BytesIO(audio_bytes)

                audio_info = sf.info(audio_buffer)

                if audio_info.format not in {"WAV", "FLAC"}:
                    raise HTTPException(
                        400,
                        "Only WAV and FLAC are supported",
                    )

                if not 3 <= audio_info.duration <= 10:
                    raise HTTPException(
                        400,
                        "Reference audio must be 3-10 seconds",
                    )

                audio_buffer.seek(0)

                waveform, sample_rate = sf.read(
                    audio_buffer,
                    dtype="float32",
                    always_2d=False,
                )

            except HTTPException:
                raise

            except Exception:
                raise HTTPException(
                    400,
                    "Could not decode reference audio",
                )

            try:
                # Replace an existing custom voice if requested.
                if voice_id in self.tts.voices:
                    if not data.get("replace", False):
                        raise HTTPException(
                            409,
                            "Voice already exists",
                        )

                    self.tts.remove_voice(voice_id)

                self.tts.register_voice(
                    voice_id,
                    ref_audio=(waveform, sample_rate),
                    ref_text=ref_text,
                    lang=lang,
                    mode=mode,
                )

                with open(f"{VOICE_DIR}/{voice_id}.audio", "wb") as file:
                    file.write(audio_bytes)

                with open(
                    f"{VOICE_DIR}/{voice_id}.json", "w", encoding="utf-8"
                ) as file:
                    json.dump(
                        {"ref_text": ref_text, "lang": lang, "mode": mode}, file
                    )

                volume.commit()

                return {
                    "id": voice_id,
                    "status": "registered",
                    "mode": mode,
                    "language": lang,
                }

            except HTTPException:
                raise

            except Exception as exc:
                print(f"Voice registration error: {exc}")

                raise HTTPException(
                    500,
                    "Voice registration failed",
                )

        # -----------------------------------------
        # Delete custom voice
        # -----------------------------------------

        @api.post("/voices/delete")
        async def delete_voice(
            request: Request,
            authorization: str = Header(default=""),
        ):

            self.authenticate(authorization)

            data = await request.json()
            voice_id = data.get("voice_id")

            if (
                not isinstance(voice_id, str)
                or not voice_id_pattern.fullmatch(voice_id)
            ):
                raise HTTPException(400, "Invalid voice ID")

            if voice_id not in self.tts.voices:
                raise HTTPException(404, "Voice not found")

            try:
                self.tts.remove_voice(voice_id)

                for suffix in ("json", "audio"):
                    path = f"{VOICE_DIR}/{voice_id}.{suffix}"
                    if os.path.exists(path):
                        os.remove(path)

                volume.commit()

                return {
                    "id": voice_id,
                    "deleted": True,
                }

            except Exception as exc:
                print(f"Voice deletion error: {exc}")

                raise HTTPException(
                    500,
                    "Voice deletion failed",
                )

        return api
