# TinyASR Studio

Offline speech-to-text for Windows with floating desktop captions and live 2D and 3D views of speech recognition.

[**Download for Windows x64**](https://github.com/madhusanjayss/TinyASR-Studio/releases/latest/download/TinyASR-Studio-Windows-x64.zip) · [Releases](https://github.com/madhusanjayss/TinyASR-Studio/releases)

![Two blue captions float into view, one sentence at a time](docs/floating-captions.gif)

*Illustration of the Float animation using captions rendered by TinyASR Studio.*

## Quick start

1. Extract the full ZIP and open **TinyASR Studio.exe**. The app uses Microsoft Edge WebView2 Runtime and .NET Framework 4.8.
2. Select the spoken language and choose **Microphone** or **System audio**.
3. Click **Start microphone** or **Start captions**. Use **Play sample** to try the built-in English example.
4. Turn on **Floating captions** to see the current sentence in the upper-right corner of your screen.

**Microphone** captures your voice after you grant access. **System audio** captions speech playing through the default Windows output device. Recognition runs locally, and **Copy** or **Save TXT** exports the transcript. Protected or exclusive playback may be unavailable to system audio capture.

## Floating caption settings

The transparent, click-through overlay works while Studio is minimized. Open the gear beside **Floating captions** to choose a font, size, and display duration. Select **Preview on desktop** to try a style before starting capture.

| Animation | What it does |
| --- | --- |
| **Float** | Lifts the caption into place |
| **Pop** | Scales the text up with a small bounce |
| **Slide** | Brings the caption in from the right |
| **Fade** | Brings the text into view gradually |
| **None** | Shows the caption immediately |

![Caption settings with typeface, size, motion, and display duration controls](docs/caption-settings.png)

## Inside TinyASR

Switch to **Inside TinyASR** during capture or sample playback. The 2D heat map and draggable 3D surface can display sound frequencies or encoder activity. Freeze the charts to inspect a moment while transcription continues. The decoder panel shows first-pass word pieces as the model refines the transcript.

![Live speech waveform, 2D mel spectrogram, 3D sound energy surface, and decoder output](docs/live-processing.png)

**Bundled languages** include English, Hindi, Kannada, Malayalam, Marathi, Russian, Tamil, Telugu, Ukrainian, and Urdu.

## Build the desktop app

The Windows build script uses Node.js, npm, and the .NET Framework C# compiler. Start by copying the `app` folder from the release into a local `build` folder. Copy the four managed DLLs and `WebView2Loader.dll` from the release root into `build`. Run `npm install` and `npm run build` from the source directory. The build copies the current UI source into `build/app` and compiles `build/TinyASR Studio.exe`.

To rebuild the speech engine, check out TinyASR commit `82df8aaa266baacd80f54f80459028dd24e55b31`, apply `Studio-trace.patch`, and build from its `web/wasm` folder with Rust targeting `wasm32-unknown-unknown` and `RUSTFLAGS="-C target-feature=+simd128,+relaxed-simd"`. Copy the resulting `tinyasr_web.wasm` to `build/app/tinyasr.wasm`. The release bundles the upstream English/Russian/Ukrainian, Hindi/Marathi/Urdu, Tamil/Telugu/Kannada/Malayalam, and Silero VAD model packs.

Third-party licenses and notices are in [licenses](licenses). See [About.txt](About.txt) for component details.
