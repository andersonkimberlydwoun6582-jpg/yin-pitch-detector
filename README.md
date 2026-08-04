# YIN Pitch Detector

A small, dependency-free TypeScript implementation of a YIN-style fundamental-frequency detector for mono PCM audio frames.

It is intended for browser audio experiments, voice tools, tuners, and educational projects that need a pitch estimate with a simple clarity value.

## Live demo

Try the detector in the browser with the [Voice Gender Test live demo](https://voicegendertest.com/). The demo reports acoustic measurements for one recording; it does not determine anyone's gender identity.

## What it returns

```ts
type PitchEstimate = {
  hz: number;
  clarity: number;
};
```

The detector returns `null` for frames that are silent, too quiet, outside the configured frequency range, or below the minimum clarity threshold.

## Development

```bash
git clone https://github.com/andersonkimberlydwoun6582-jpg/yin-pitch-detector.git
cd yin-pitch-detector
npm install
npm test
npm run build
```

## Usage

```ts
import { estimatePitchYin } from "./dist/index.js";

const estimate = estimatePitchYin(float32PcmFrame, audioContext.sampleRate);

if (estimate) {
  console.log(`${estimate.hz.toFixed(1)} Hz`);
  console.log(`clarity: ${estimate.clarity.toFixed(2)}`);
}
```

Pass a mono `Float32Array` such as a frame produced by the Web Audio API. A frame size of 2,048 to 4,096 samples is a practical starting point for speech at a 48 kHz sample rate.

### Options

```ts
estimatePitchYin(samples, sampleRate, {
  minimumHz: 65,
  maximumHz: 500,
  threshold: 0.15,
  minimumClarity: 0.58,
  minimumRms: 0.012,
});
```

## How it works

The implementation calculates a difference function over candidate periods, converts it to a cumulative mean normalized difference curve, selects a suitable local minimum, and refines the period with parabolic interpolation. The returned `clarity` is derived from the selected normalized-difference value.

For the product context, limitations, and acoustic interpretation, read the [Voice Gender Test methodology](https://voicegendertest.com/methodology/).

## Limitations

- It expects one short mono PCM frame, not a complete audio file.
- Background noise, clipping, breathiness, and multiple simultaneous voices can reduce reliability.
- Pitch is only one acoustic measurement and should not be used to infer identity or demographic attributes.
- This is an engineering utility, not a clinical instrument.

## License

[MIT](LICENSE)
