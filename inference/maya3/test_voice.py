
import os
import time
import requests
import wave
from dotenv import load_dotenv

load_dotenv(override=True)

BASE_URL = os.getenv("MAYA3_URL", "").rstrip("/")
TOKEN_ID = os.getenv("MODAL_PROXY_TOKEN_ID")
TOKEN_SECRET = os.getenv("MODAL_PROXY_TOKEN_SECRET")

if not all([BASE_URL, TOKEN_ID, TOKEN_SECRET]):
    raise RuntimeError("Missing required environment variables.")

HEADERS = {
    "Modal-Key": TOKEN_ID,
    "Modal-Secret": TOKEN_SECRET,
}

session = requests.Session()

print("Checking Maya3 server...")

for attempt in range(120):
    try:
        response = session.get(
            f"{BASE_URL}/health",
            headers=HEADERS,
            timeout=30,
        )

        if response.status_code == 200:
            print("Maya3 is ready!")
            print(response.text)
            break

        if response.status_code in (401, 403):
            raise RuntimeError(
                f"Modal authentication failed: HTTP {response.status_code}"
            )

        print(f"Waiting for model... {response.status_code}")

    except requests.RequestException as error:
        print("Connecting...", error)

    time.sleep(10)

else:
    raise RuntimeError("Maya3 failed to start.")

print("\nGenerating Bengali voice...")

payload = {
    "model": "maya3",
    "input": "আসসালামু আলাইকুম। আমি ভোকালিস এআই। এটি বাংলা টেক্সট টু স্পিচ পরীক্ষার নমুনা।",
    "language": "bn",
    "voice": "Ahana",
    "response_format": "wav",
    "normalize": True,
}

response = session.post(
    f"{BASE_URL}/v1/audio/speech",
    headers=HEADERS,
    json=payload,
    timeout=600,
)

response.raise_for_status()

audio = response.content

if not audio.startswith(b"RIFF") or audio[8:12] != b"WAVE":
    raise RuntimeError(f"Invalid WAV response: {audio[:100]!r}")

output_file = "bangla_test.wav"

with open(output_file, "wb") as file:
    file.write(audio)

with wave.open(output_file, "rb") as wav:
    print("\nSUCCESS!")
    print("Audio saved:", output_file)
    print("Sample rate:", wav.getframerate())
    print("Channels:", wav.getnchannels())
    print("Duration:", round(
        wav.getnframes() / wav.getframerate(), 2
    ), "seconds")
