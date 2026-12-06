# SprintLabAI Local Voice Coach API

This is the first backend step for the self-hosted Voice Coach prototype. It
connects a local React development app to Ollama running on the same computer.
This phase provides text chat only; speech recognition and speech synthesis
will be added after the API is working.

## Requirements

- Windows 11
- Python 3.10 or newer
- Ollama installed and running
- The `qwen2.5:3b` model pulled in Ollama

## Start the API

Open PowerShell in the repository root:

```powershell
cd "C:\Sprint Project\SprintLabAI\voice-coach"
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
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

## Safety and network scope

The development server binds to `127.0.0.1`, so it is only reachable from
this computer. Do not change this to `0.0.0.0` or expose port 8000 to the
internet. The current endpoint is a local prototype and does not yet include
user authentication or production-grade rate limiting.

The API does not save athlete data. The frontend integration will explicitly
pass only the context needed for each coaching request.
