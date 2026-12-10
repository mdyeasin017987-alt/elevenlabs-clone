
# pip install requests
import requests

poem_text = """
[excited] Shono shobai, asche ekhon boro businessman! 
Bongsho-te Chaudhari shahib, bhab-ta pure gentleman! 
Suit-boot pore bhai, chokhe kalo choshma, 
Kothay kothay bole shudhu, Amar kotir byabsha! 

[laughing] Ha ha! Shokal theke raat porjonto, phone-e kore meeting, 
Bole, Amar time nai bhai, shobai kore cheating! 
Kintu bhitore khobor holo, pocket ekdom faka, 
Cha-er dokane baki khay, nei ko kono taka! 

[whispering] Want to know a secret? [break] 
Dui taka labh korle bhai, party chay Gulshan-e, 
Bole, Amra Chaudhari bongsho, thaki high tension-e! 
Stock market-er gyan dey shey, nije kine shudhu loss, 
Tarpor bole, Market down, ami ekhono boss! 

[excited] Gari nai, bari nai, kintu attitude-ta royal, 
Bole, Koti takar project amar, cholche trial! 
Jotoi maruk ch চাপ ar jotoi koruk natokbaaji, 
Chaudhari businessman chara, jambe na ajker baaji!
"""

response = requests.post(
    "https://api.fish.audio/v1/tts",
    headers={
        "Authorization": "Bearer sk-fish-KxHxlBoy1qkIGqAGYcYOW0JbrMPyiVsSxrFYzf6qd2Y3nvPFx",
        "model": "s3-pro-free",
    },
    json={
        "text": poem_text.strip(),
        "reference_id": "933563129e564b19a115bedd57b7406a",
        "format": "mp3",
    },
)
response.raise_for_status()

with open("chaudhari_businessman.mp3", "wb") as f:
    f.write(response.content)

print("Audio saved successfully as chaudhari_businessman.mp3!")
