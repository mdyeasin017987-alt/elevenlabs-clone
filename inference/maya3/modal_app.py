
import io
import os
import hmac
import modal

from fastapi import Response, HTTPException, Header

app = modal.App("talkingbird-maya3")

# 1. Environment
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

# 2. Persistent model cache
volume = modal.Volume.from_name(
    "talkingbird-maya3-cache-v2",
    create_if_missing=True,
    version=2,
)

# 3. GPU service
@app.cls(
    image=image,
    gpu="H100",
    timeout=900,
    startup_timeout=900,
    scaledown_window=30,
    max_containers=1,
    volumes={
        "/root/.cache/huggingface": volume
    },
    secrets=[
        modal.Secret.from_name("talkingbirdapi")
    ],
)
class Maya3Service:

    # Load model once per container
    @modal.enter()
    def load_model(self):

        from maya3 import Maya3TTS

        print("Loading Maya3...")

        self.tts = Maya3TTS.from_pretrained(
            "maya-research/maya2-native",
            max_seats=1,
        )

        volume.commit()

        print("Maya3 ready!")

    # HTTP API
    @modal.fastapi_endpoint(method="POST")
    def generate(
        self,
        data: dict,
        authorization: str = Header(default=""),
    ):

        # API authentication
        expected = os.environ["API_TOKEN"]
        supplied = authorization.removeprefix(
            "Bearer "
        ).strip()

        if not hmac.compare_digest(supplied, expected):
            raise HTTPException(401, "Unauthorized")

        # Input validation
        text = data.get("text", "")
        lang = data.get("lang", "bn")
        voice = data.get("voice", "Ahana")

        if not isinstance(text, str) or not text.strip():
            raise HTTPException(400, "Text cannot be empty")

        if len(text) > 3000:
            raise HTTPException(400, "Text too long")

        if not isinstance(lang, str) or not isinstance(voice, str):
            raise HTTPException(400, "Invalid language or voice")

        try:
            import soundfile as sf

            # Generate audio
            audio = self.tts.generate(
                text,
                lang=lang,
                voice=voice,
                normalize=True,
            )

            # Convert to WAV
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
                        'inline; filename="speech.wav"'
                },
            )

        except Exception as e:
            print(f"Maya3 error: {e}")

            raise HTTPException(
                500,
                "Audio generation failed",
            )
