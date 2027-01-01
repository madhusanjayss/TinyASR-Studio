# TinyASR Studio

A Windows desktop app for offline speech recognition, floating captions, and live visualizations of the [TinyASR](https://github.com/dkaraush/tinyasr) speech engine.

## Run on Windows

Download the Windows x64 ZIP from [Releases](../../releases), extract the entire folder, and open `TinyASR Studio.exe`. The app uses Microsoft Edge WebView2 Runtime and .NET Framework 4.8.

- **Microphone** transcribes your voice after you grant access.
- **System audio** captions speech from the default Windows playback device.
- **Floating captions** places animated blue text in the upper-right corner. The settings button controls the font, size, animation, and display time.
- **Inside TinyASR** displays the waveform, 2D spectrogram, interactive 3D surface, encoder activity, and predicted word pieces.

## Build the desktop app

The Windows build script uses Node.js, npm, and the .NET Framework C# compiler. Start by copying the `app` folder from the release into a local `build` folder. Copy the four managed DLLs and `WebView2Loader.dll` from the release root into `build`. Run `npm install` and `npm run build` from the source directory. The build copies the current UI source into `build/app` and compiles `build/TinyASR Studio.exe`.

To rebuild the speech engine, check out TinyASR commit `82df8aaa266baacd80f54f80459028dd24e55b31`, apply `Studio-trace.patch`, and build from its `web/wasm` folder with Rust targeting `wasm32-unknown-unknown` and `RUSTFLAGS="-C target-feature=+simd128,+relaxed-simd"`. Copy the resulting `tinyasr_web.wasm` to `build/app/tinyasr.wasm`. The release bundles the upstream English/Russian/Ukrainian, Hindi/Marathi/Urdu, Tamil/Telugu/Kannada/Malayalam, and Silero VAD model packs.

Third-party licenses and notices are in [licenses](licenses). See [About.txt](About.txt) for component details.
