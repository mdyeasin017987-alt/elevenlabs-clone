
import os
import time
import requests

# Modal deployment URL
BASE_URL = os.environ["MAYA3_URL"].rstrip("/")

# Modal authentication
HEADERS = {
    "Modal-Key": os.environ["MODAL_PROXY_TOKEN_ID"],
    "Modal-Secret": os.environ["MODAL_PROXY_TOKEN_SECRET"],
}

session = requests.Session()

# Step 1: Check server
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

        print(f"Waiting for model... {response.status_code}")

    except requests.RequestException as error:
        print("Connecting...", error)

    time.sleep(10)

else:
    raise RuntimeError("Maya3 failed to start.")

# Step 2: Generate Bengali speech
print("\nGenerating Bengali voice...")

payload = {
    "model": "maya3",
    "input": (
        "আসসালামু আলাইকুম। "
        "আমি ভোকালিস এআই। "
        "এটি বাংলা টেক্সট টু স্পিচ পরীক্ষার একটি নমুনা।"
    ),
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

# Step 3: Save audio
audio = response.content

if not audio.startswith(b"RIFF"):
    raise RuntimeError("Invalid WAV response!")

with open("bangla_test.wav", "wb") as file:
    file.write(audio)

print("\nSUCCESS!")
print("Audio saved: bangla_test.wav")
print("Audio size:", len(audio), "bytes")
