
import io
import modal

app = modal.App("dohnilabs-maya3")

# Install Maya3 and its dependencies
image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("git","libsndfile1")
    .run_commands(
        'pip install "maya3[server] @ '
        'git+https://github.com/MayaResearch/maya2-native" '
        '--extra-index-url https://download.pytorch.org/whl/cu128'
    )
    .pip_install("soundfile")
)

# Save downloaded model files between containers
volume = modal.Volume.from_name(
    "dohnilabs-maya3-cache-v2",
    create_if_missing=True,
    version=2,
)

# Reuse model while the container stays alive
tts = None


@app.function(
    image=image,
    gpu="H100",
    timeout=900,
    scaledown_window=300,
    volumes={
        "/root/.cache/huggingface": volume
    },
)
def generate(
    text: str,
    lang: str = "bn",
    voice: str = "Ahana",
):

    global tts

    import soundfile as sf

    if not text.strip():
        raise ValueError("Text cannot be empty")

    if len(text) > 3000:
        raise ValueError("Text is too long")

    # Load model only once per container
    if tts is None:
        from maya3 import Maya3TTS

        print("Loading Maya3...")

        tts = Maya3TTS.from_pretrained(
            "maya-research/maya2-native",
            max_seats=1,
        )

        volume.commit()

        print("Maya3 ready!")

    # Generate speech
    audio = tts.generate(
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

    buffer.seek(0)
    return buffer.getvalue()
