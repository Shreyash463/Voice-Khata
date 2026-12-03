# Voice Khata — *Bolo. Likho. Ho gaya.*

**Voice Khata** is a real-time, voice-driven agentic workflow for Indian kirana shops and MSME merchants, built for the **Build with Google Gemini** hackathon (*Hack2Skill × YourStory × Google Cloud*).

Shopkeepers speak naturally in **Hinglish, Hindi (हिन्दी), Marathi (मराठी), or English**—even correcting themselves mid-sentence over counter noise—and Voice Khata converts speech into verified udhaar ledger writes, inventory updates, supplier reorder drafts, and human-in-the-loop credit approvals.

---

## Routes

- `#/` — Cinematic scrolling landing page (Hero + Voice Orb, Problem, 6-step pinned How It Works, 9-card Capabilities bento grid, Interactive Languages showcase, Live ROI Calculator, Animated Architecture diagram with mobile vertical stack, Trust & Safety, Final CTA).
- `#/demo` — Single-screen desktop command center (`100dvh`, zero vertical page scroll at `1280×720`, `1366×768`, `1536×864`, and `1920×1080`):
  - **56px Top Bar**: Mode toggle (`Simulation` amber pill vs `Live` connecting/green), Language selector, Sound/Noise switches, Performance selector (`Auto` / `High` / `Lite`) in Settings menu, and `Reset` session.
  - **36px Judging Checklist Strip**: 10 event-driven telemetry chips (`Interruption`, `Spoken correction`, `Hinglish`, `Marathi`, `Noisy input`, `Multi-step workflow`, `Exception handled`, `Human approval`, `Undo`, `Latency visible`) with live `x/10` progress counter.
  - **Left Column (`26%`)**: Compact **Khata (Udhaar Ledger)** with `scaleX` credit bars & scrollable recent entries + **Inventory & Stock** with `scaleX` stock bars & scrollable reorder drafts.
  - **Center Column (`1fr`, min `420px`)**: Fluid `clamp(120px, 22vh, 220px)` **Voice Orb** + mic controls, smart auto-scrolling **Live Transcript** with `"Jump to latest"` pill, and fixed **4×2 Scenario Dock** + `"Type instead"` input.
  - **Right Column (`30%`)**: **Approval Card** (36px idle line expanding to pulsing amber card with 2.5s+ hold in full demo & 1.5s resolution banner), auto-scrolling **Action Timeline**, and combined **Latency + Metrics + Undo** card.
  - **Mobile / Tablet (`< 1100px`)**: `100dvh` layout with bottom-pinned `Voice | Actions | Data` tabs and a pulsing amber badge + toast alert when an approval arrives off-tab.

---

## How to Record the Demo

For a crisp 60-second end-to-end hackathon walkthrough on `#/demo` (`1920×1080` or `1366×768`):

1. Click **`Reset`** in the top bar (or verify seed state is clean and checklist reads `0/10`).
2. Click **`Run full demo`** in the bottom scenario dock.
3. Let the autonomous flow run cleanly without interrupting — it executes **`S1 → S2 → S3 → S4 → S5 → S7`**:
   - **S1**: Hinglish mid-sentence self-correction (`5 kg → 3 kg`) + read-back + sugar reorder draft.
   - **S2**: Over-limit credit guard triggers the amber **Approval Card** for >= 2.5 s before scripted voice approval (`"Haan approve kar do"`).
   - **S3**: Marathi (`मराठी`) ledger + inventory update for पाटील काका.
   - **S4**: Noisy shop recovery (`41%` confidence warning before writing).
   - **S5**: Duplicate guard catches repeated Sharma ji sugar entry within 120 seconds.
   - **S7**: Atomic **Undo** reverses the most recent write.
4. At completion, confirm all **`10/10`** chips in the **Judging Checklist** strip are lit.

---

## Setup & Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The app runs 100% locally via the deterministic built-in **Simulation Engine** with zero backend dependencies.

To connect a live FastAPI + Gemini Live API backend, set the WebSocket endpoint in `.env`:

```env
# Local backend
VITE_WS_URL=ws://localhost:8000/ws/live
# Or production Cloud Run backend
# VITE_WS_URL=wss://your-cloud-run-service.run.app/ws/live
```

Then flip the top bar mode switch from **Simulation** to **Live**.
- When running locally on `localhost` / `127.0.0.1` with `VITE_WS_URL` unset, it connects to `ws://localhost:8000/ws/live` and displays a fallback toast if no local server is listening.
- When deployed on a remote HTTPS host without `VITE_WS_URL` set, it avoids opening a local WebSocket connection (preventing browser local-network prompts), shows `"Live mode needs the backend. Using Simulation."`, and remains in **Simulation**.

---

## Performance Architecture

- **Shared `requestAnimationFrame` Scheduler (`src/engine/perf.ts`)**: Single master rAF loop drives `VoiceOrb`, `ParticleField`, `Waveform`, `NoiseWave`, `Counter`, `Cursor`, `MagneticButton`, `TiltCard`, and Lenis smooth scrolling; automatically pauses canvases off-screen (`IntersectionObserver`) and when `document.hidden` is true.
- **Zero React Re-renders on Pointer Move**: `Cursor`, `MagneticButton`, `TiltCard`, and `SpotlightCard` update transforms/CSS variables strictly via refs + shared rAF.
- **GPU Compositor Surfaces**: Card surfaces use opaque-gradient `.vk-card` with `contain: layout paint style` (no heavy `backdrop-filter` on cards; `backdrop-filter` reserved for sticky navbar/overlays), pre-rendered orb glow sprites, `devicePixelRatio` capped at `1.5`, `content-visibility: auto` (`.section-lazy`) on below-the-fold sections, `scaleX`/`scaleY` meter animations, and zero `mix-blend-mode`.
- **Sliced Store & Code Splitting**: `useSyncExternalStore` slice selectors + `React.memo` row/bubble/step components; `#/` and `#/demo` routes code-split via `React.lazy` + `Suspense`.
- **Adaptive Quality & FPS Meter**: 2-second startup probe switches to **Lite mode** automatically if measured average FPS drops below `45` (can also be toggled via `Performance: Auto / High / Lite` in the console settings menu or landing footer). Press **`F`** (or append `?fps=1`) to toggle the live bottom-left FPS meter.

---

## Demo Scenarios (`#/demo`)

| Short Label | Scenario | Demonstrated Judging Criteria |
| --- | --- | --- |
| **S1 Correction** | Hinglish + correction | Mid-sentence self-correction (`5 kg → 3 kg`), mandatory read-back, ledger + inventory sync, automatic 20 kg sugar reorder draft |
| **S2 Over-limit** | Over-limit credit → owner approval | Credit ceiling policy guard (`₹920 + ₹280 > ₹1,000`), human-in-the-loop Approval Queue card, voice/tap approve or reject |
| **S3 मराठी** | मराठी entry | Full Marathi speech & read-back for पाटील काका (`2 kg साखर`), deduplicated reorder draft check |
| **S4 Noisy** | Noisy shop · low confidence | Auto-enables Background Shop Noise, flags `41%` confidence (`<60%`), requests clarification before writing |
| **S5 Duplicate** | Duplicate entry caught | Self-contained duplicate guard: ensures a matching prior Sharma ji sugar entry exists, then flags the repeat inside the 120s window |
| **S6 Reorder** | Stock low → auto reorder draft | Stock inquiry (`Chai patti`) followed by a drafted 10 kg supplier order |
| **S7 Undo** | Undo last action | Atomically reverses the most recent ledger + inventory write and marks the entry **Undone** |
| **Run full demo** | Full video flow | Resets session cleanly, then runs `S1 → S2 → S3 → S4 → S5 → S7` once each and lights all 10 checklist chips |

---

## Real Backend WebSocket Contract (`src/engine/voiceClient.ts`)

### Client → Server
- **Binary frames**: Raw PCM16 (16-bit LE) mono `16 kHz` microphone audio chunks (`AudioWorklet` with `ScriptProcessorNode` fallback; echo cancellation, noise suppression, and auto gain control enabled).
- **JSON text frames**:
  - `{"type":"start_session","language":"auto|hinglish|hi|mr|en","noise_mode":true|false}`
  - `{"type":"approval_decision","approval_id":"string","decision":"approve|reject"}`
  - `{"type":"undo"}`
  - `{"type":"interrupt"}`
  - `{"type":"text_input","text":"string"}`
  - `{"type":"end_session"}`

### Server → Client
- **Binary frames**: Raw PCM16 mono `24 kHz` agent audio played via a gapless scheduled `AudioBufferSourceNode` queue (flushed immediately on `interrupted`).
- **JSON text frames** (all include `"ts"` in ms):
  - `session_state`, `orb_state`, `transcript`, `correction`, `tool_call`, `tool_result`, `approval_required`, `ledger_update`, `inventory_update`, `exception`, `latency`, `interrupted`, `metrics`.

---

## Folder Structure

```text
src/
  main.tsx
  App.tsx
  styles/globals.css
  hooks/
    useLenis.ts
    useMouseSpotlight.ts
    useReducedMotion.ts
    useScrollSpy.ts
  engine/
    perf.ts
    seed.ts
    rules.ts
    voiceClient.ts
    simulation.ts
    liveClient.ts
    store.ts
    rules.test.ts
    simulation.test.ts
  components/
    ui/       (Logo, MagneticButton, Ripple, TiltCard, SpotlightCard, Cursor, Counter, WordReveal, GlassCard, Toast, Switch, Badge, SparkBurst, FpsMeter)
    canvas/   (VoiceOrb, ParticleField, Waveform, NoiseWave)
    landing/  (LandingPage, Navbar, Hero, Problem, HowItWorks, Capabilities, Languages, RoiCalculator, Architecture, Trust, FinalCta, Footer)
    demo/     (DemoConsole, TopBar, JudgingChecklist, LedgerPanel, InventoryPanel, VoiceStage, TranscriptView, ScenarioBar, ApprovalCard, ActionTimeline, LatencyMetricsCard)
```
