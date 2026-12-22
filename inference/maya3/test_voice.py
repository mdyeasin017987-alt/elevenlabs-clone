
import io
import wave
import modal

# Connect to deployed function
generate = modal.Function.from_name(
    "dohnilabs-maya3",
    "generate",
)

# Bengali test
text = """সকাল-সন্ধ্যা একটাই কাজ, ঘুম আর শুধু খাওয়া,
আল-আমিনের জীবন মানেই, ফুরফুরে সব হাওয়া।
প্ল্যান বানানোয় ওস্তাদ সে, কথায় ফোটায় ফুল,
কাজের বেলায় উধাও হয়ে, করেই বসে ভুল!
পকেটে তার পয়সা না থাক, ভাবটা পুরো নবাব,
চায়ের কাপে ঝড় তোলাটাই, আসল যে তার স্বভাব।
"কালকে থেকে সব বদলাবে"—রোজই করে পণ,
পরের দিনেই ভুলে গিয়ে, হাসায় সবার মন।
বন্ধু মহলে মধ্যমণি, আড্ডা জমানোর গুরু,
আল-আমিন না থাকলে যেন, আসর হয় না শুরু!"""

print("Generating audio...")

audio = generate.remote(
    text,
    lang="bn",
    voice="Ahana",
)

# Save WAV
with open("output.wav", "wb") as f:
    f.write(audio)

# Check audio
with wave.open(io.BytesIO(audio), "rb") as wav:
    duration = wav.getnframes() / wav.getframerate()

print("Success!")
print("File: output.wav")
print(f"Duration: {duration:.2f} seconds")
