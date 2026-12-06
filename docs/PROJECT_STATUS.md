# SprintLabAI Project Status

_Last updated: 2026-12-06_

This is the working source of truth for the project's current state, decisions, limitations and next steps. Update it whenever a meaningful implementation change, test result, bug, or product decision is made.

## 1. Project overview

SprintLabAI is an athlete-focused sprint training and development application. The longer-term goal is an adaptive voice coach that understands an athlete's training history, readiness, goals, available equipment and feedback.

The current AI voice-coach work is being developed locally first to avoid per-request hosted AI and speech costs. The eventual goal is to investigate running as much as possible on an athlete's phone, but the current prototype is PC-hosted.

## 2. Current development environment

| Component | Current state |
| --- | --- |
| Frontend | React, TypeScript and Vite |
| Main app backend/data | Supabase |
| Deployment | Vercel |
| Local AI backend | FastAPI in `voice-coach/main.py` |
| Local language model | Ollama, using `qwen2.5:3b` |
| Current local TTS | Piper, using `en_US-lessac-medium` |
| TTS endpoint | `POST /api/tts` on the local FastAPI service |
| Ollama endpoint | `http://127.0.0.1:11434` |
| Local voice backend | `http://127.0.0.1:8000` |
| Development machine | Intel Core i7-1195G7, 16 GB RAM, Intel Iris Xe integrated graphics |

Model and voice files are local assets and should not be committed to Git. Keep secrets and private credentials out of the repository.

## 3. Implemented and tested so far

### Voice-coach prototype

- Local FastAPI service is present in `voice-coach/`.
- Ollama is used for local language-model responses.
- Piper TTS is integrated and has successfully generated playable speech.
- The frontend can request generated speech from the local `/api/tts` endpoint.
- A browser speech-synthesis fallback exists when the local Piper service is unavailable.
- A voice on/off control is present in the coach interface.
- Text cleanup was added to prevent Markdown characters and formatting markers, such as asterisks, from being spoken aloud.
- Speech output was adjusted to split text into sentence/phrase chunks and insert pauses between sentences and sections.
- The coaching prompt was adjusted to produce shorter, more conversational, speakable instructions.

### Existing application

The repository README documents athlete profiles, sprint plans, session tracking, readiness, performance results, recovery and nutrition tracking, and Supabase integration. The app is deployed on Vercel.

## 4. Current limitations and unverified areas

These are known limitations or areas that still need testing. Do not treat an untested item as a confirmed bug.

### Voice quality and latency

- Piper currently works, but its voice does not yet meet the desired human-like conversational quality.
- The current implementation may wait for a complete generated audio response before playback. This can make the coach feel slow even when text generation has already finished. Streaming or incremental speech playback has not yet been implemented/verified.
- End-to-end latency has not yet been benchmarked by stage. We need separate timings for LLM response generation, TTS synthesis and time-to-first-audio.
- The CPU and memory available on the development laptop may constrain model size and synthesis speed. Actual performance must be measured rather than assumed.

### Device and deployment

- The current local backend listens on the development PC. A phone cannot reach that PC through its own `127.0.0.1` address.
- The Vercel frontend reaching the local backend on the same PC does not mean the backend is accessible from a separate phone or from the public internet.
- A secure hosting/networking approach is still required for multi-device testing.
- Fully on-device iPhone inference remains a research and optimisation task, not an implemented capability.

### Coaching behaviour

- Two-way voice conversation and speech recognition are not yet complete.
- Live, time-aware coaching during a workout is not yet complete.
- AI-generated workouts must always respect the athlete's actual equipment. In particular, do not assume gym access when the athlete has reported having none.
- Training recommendations need validation against athlete context, training load and safety rules before being saved or delivered.

## 5. Model and voice decisions

| Technology | Role | Status |
| --- | --- | --- |
| Ollama + Qwen2.5 3B | Local text generation | In use |
| Piper | Current text-to-speech engine | Integrated; voice quality needs improvement |
| Kokoro-82M / Kokoro-ONNX | Candidate replacement or alternative TTS engine | Proposed for local CPU audition; not yet installed or benchmarked |
| Speech recognition (e.g. Whisper family) | Future athlete speech input | Not started |

Kokoro is being considered because it is a relatively small open-weight TTS model and can be tested locally. It must be installed alongside Piper first. Do not remove Piper or make Kokoro the default until identical test phrases have been compared for naturalness, pronunciation, latency and CPU usage.

No voice has yet been selected as the preferred Kokoro voice. The voice direction still needs to be chosen for the first audition.

## 6. Current priority

**Priority 1: Improve the naturalness of the spoken voice.**

Do not move on to speech recognition, live conversation or additional coaching features until the voice quality has been evaluated and accepted.

Suggested evaluation sequence:

1. Keep Piper working as the baseline.
2. Install Kokoro in parallel, without replacing Piper.
3. Generate the same short coaching samples with both engines.
4. Compare voice naturalness, pronunciation, pacing, responsiveness and resource use on the development laptop.
5. Choose whether to adopt Kokoro, keep Piper, or test another engine based on the results.

## 7. Next actions

- [ ] Confirm the preferred voice direction for the first Kokoro audition.
- [ ] Install Kokoro-ONNX alongside Piper in the local voice-coach environment.
- [ ] Add a way to audition the same fixed sample with both TTS engines.
- [ ] Measure time-to-first-audio and total synthesis time for both engines.
- [ ] Record the user's voice-quality verdict before changing the default engine.
- [ ] Investigate incremental audio generation/playback after voice quality is addressed.
- [ ] Revisit speech recognition and live coaching only after the voice milestone.

## 8. Working rules for future changes

For every meaningful change, update this document with:

- Date and concise description of what changed.
- Files or components affected.
- Test performed and its result.
- New limitations, regressions or unresolved questions.
- Relevant commit SHA or link when available.

Keep these categories distinct:
- **Implemented:** code exists.
- **Tested:** behaviour was actually exercised and the result recorded.
- **Planned:** agreed direction, not implemented.
- **Unverified:** needs testing; do not claim it works.

Do not silently change model defaults, remove a working engine, or expand scope before the current priority is validated.
