export type PitchEstimate = {
  hz: number;
  clarity: number;
};

export type YinOptions = {
  minimumHz?: number;
  maximumHz?: number;
  threshold?: number;
  minimumClarity?: number;
  minimumRms?: number;
};

const defaults = {
  minimumHz: 65,
  maximumHz: 500,
  threshold: 0.15,
  minimumClarity: 0.58,
  minimumRms: 0.012,
} as const;

export function rootMeanSquare(samples: Float32Array): number {
  if (samples.length === 0) return 0;

  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.sqrt(sum / samples.length);
}

/**
 * Estimate the fundamental frequency of one mono PCM frame with a YIN-style
 * cumulative mean normalized difference function.
 */
export function estimatePitchYin(
  samples: Float32Array,
  sampleRate: number,
  options: YinOptions = {},
): PitchEstimate | null {
  const minimumHz = options.minimumHz ?? defaults.minimumHz;
  const maximumHz = options.maximumHz ?? defaults.maximumHz;
  const threshold = options.threshold ?? defaults.threshold;
  const minimumClarity = options.minimumClarity ?? defaults.minimumClarity;
  const minimumRms = options.minimumRms ?? defaults.minimumRms;

  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new RangeError("sampleRate must be a positive finite number");
  }
  if (minimumHz <= 0 || maximumHz <= minimumHz) {
    throw new RangeError("frequency bounds must satisfy 0 < minimumHz < maximumHz");
  }
  if (samples.length < 32 || rootMeanSquare(samples) < minimumRms) return null;

  const minimumTau = Math.max(2, Math.floor(sampleRate / maximumHz));
  const maximumTau = Math.min(
    Math.floor(sampleRate / minimumHz),
    Math.floor(samples.length / 2),
  );
  if (maximumTau <= minimumTau) return null;

  const difference = new Float64Array(maximumTau + 1);
  const cmnd = new Float64Array(maximumTau + 1);

  for (let tau = 1; tau <= maximumTau; tau += 1) {
    let sum = 0;
    const comparisonLength = samples.length - tau;
    for (let index = 0; index < comparisonLength; index += 1) {
      const delta = samples[index] - samples[index + tau];
      sum += delta * delta;
    }
    difference[tau] = sum;
  }

  cmnd[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maximumTau; tau += 1) {
    runningSum += difference[tau];
    cmnd[tau] = runningSum === 0 ? 1 : (difference[tau] * tau) / runningSum;
  }

  let bestTau = -1;
  for (let tau = minimumTau; tau <= maximumTau; tau += 1) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 <= maximumTau && cmnd[tau + 1] < cmnd[tau]) tau += 1;
      bestTau = tau;
      break;
    }
  }

  if (bestTau < 0) {
    let bestValue = Number.POSITIVE_INFINITY;
    for (let tau = minimumTau; tau <= maximumTau; tau += 1) {
      if (cmnd[tau] < bestValue) {
        bestValue = cmnd[tau];
        bestTau = tau;
      }
    }
  }

  const clarity = Math.max(0, Math.min(1, 1 - cmnd[bestTau]));
  if (clarity < minimumClarity) return null;

  const left = bestTau > 1 ? cmnd[bestTau - 1] : cmnd[bestTau];
  const center = cmnd[bestTau];
  const right = bestTau < maximumTau ? cmnd[bestTau + 1] : cmnd[bestTau];
  const denominator = 2 * (2 * center - right - left);
  const adjustment = denominator === 0 ? 0 : (right - left) / denominator;
  const refinedTau = bestTau + Math.max(-0.5, Math.min(0.5, adjustment));
  const hz = sampleRate / refinedTau;

  return Number.isFinite(hz) && hz >= minimumHz && hz <= maximumHz
    ? { hz, clarity }
    : null;
}
