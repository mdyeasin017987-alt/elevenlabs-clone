
import modal
import subprocess

# App name
app = modal.App("vocalis-maya3")

# Build Python environment and install Maya3
image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("git")
    .run_commands(
        "git clone https://github.com/MayaResearch/maya2-native /opt/maya3"
        " && cd /opt/maya3"
        " && pip install -e '.[server]'"
        " --extra-index-url https://download.pytorch.org/whl/cu128"
    )
)

# Deploy Maya3 server on GPU
@app.function(
    image=image,
    gpu="L4",
    timeout=3600,
    startup_timeout=1200,
    scaledown_window=300,
    max_containers=1,
)
@modal.web_server(
    port=8080,
    startup_timeout=1200,
    requires_proxy_auth=True,
)
def maya3_server():

    subprocess.Popen([
        "python",
        "-m",
        "maya3.server",
        "--ckpt",
        "maya-research/maya2-native",
        "--host",
        "0.0.0.0",
        "--port",
        "8080",
        "--max-seats",
        "1",
    ])
  
