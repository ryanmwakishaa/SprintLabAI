# SprintLabAI Local Voice Coach API

This backend connects the SprintLabAI React app to Ollama and Piper running on the same computer. It provides local coaching chat and local text-to-speech. Speech recognition will be added in a later phase.

## Requirements

- Windows 11
- Python 3.10 or newer
- Ollama installed and running
- The `qwen2.5:3b` model pulled in Ollama
- Piper TTS and an English voice model (installed in the steps below)

## Start the API

Open PowerShell in the repository root:

```powershell
cd "C:\Sprint Project\SprintLabAI\voice-coach"
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
New-Item -ItemType Directory -Force .\voices | Out-Null
Set-Location .\voices
py -m piper_tts.download_voices en_US-lessac-medium
Set-Location ..
py -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

If PowerShell blocks virtual-environment activation, run this once in the
current PowerShell window and activate again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Keep Ollama running. In a second PowerShell window, check the API:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
```

Test Piper speech synthesis from a second PowerShell window (the API must be running):

```powershell
$tts = @{ text = "SprintLabAI local voice test. Stay relaxed and run with quality." } | ConvertTo-Json
Invoke-WebRequest -Uri http://127.0.0.1:8000/api/tts -Method Post -ContentType "application/json" -Body $tts -OutFile .\piper-test.wav
Start-Process .\piper-test.wav
```

The Coach AI screen will request Piper audio automatically when it is available. If Piper is not installed or its voice model is missing, the browser voice remains the fallback.

Then send a test coaching message:

```powershell
$body = @{
  message = "Explain why I need full recovery between maximal acceleration sprints."
  athlete_context = @{
    event = "100m and 200m"
    equipment = @("resistance bands", "speed bands", "ankle weights")
    gym_access = $false
  }
  session_context = @{
    session_type = "acceleration"
    focus = "high-quality short sprints"
  }
} | ConvertTo-Json -Depth 6

Invoke-RestMethod -Uri http://127.0.0.1:8000/api/chat -Method Post -ContentType "application/json" -Body $body
```

Interactive API documentation is available at
[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

## Configuration

Optional environment variables:

- `OLLAMA_BASE_URL`: defaults to `http://127.0.0.1:11434`
- `OLLAMA_MODEL`: defaults to `qwen2.5:3b`
- `OLLAMA_TIMEOUT_SECONDS`: defaults to `120`
- `PIPER_MODEL_PATH`: defaults to `voice-coach/voices/en_US-lessac-medium.onnx`

## Safety and network scope

The development server binds to `127.0.0.1`, so it is only reachable from
this computer. Do not change this to `0.0.0.0` or expose port 8000 to the
internet. The current endpoint is a local prototype and does not yet include
user authentication or production-grade rate limiting.

The API does not save athlete data. The frontend integration will explicitly
pass only the context needed for each coaching request.
