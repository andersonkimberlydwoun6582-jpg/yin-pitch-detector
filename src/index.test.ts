import { describe, expect, it } from "vitest";
import { estimatePitchYin, rootMeanSquare } from "./index";

const sampleRate = 48_000;

function sineWave(
  frequency: number,
  length = 4_096,
  amplitude = 0.6,
): Float32Array {
  return Float32Array.from(
    { length },
    (_, index) => amplitude * Math.sin((2 * Math.PI * frequency * index) / sampleRate),
  );
}

describe("rootMeanSquare", () => {
  it("returns zero for an empty frame", () => {
    expect(rootMeanSquare(new Float32Array())).toBe(0);
  });

  it("measures frame energy", () => {
    expect(rootMeanSquare(new Float32Array([1, -1, 1, -1]))).toBeCloseTo(1);
  });
});

describe("estimatePitchYin", () => {
  it.each([110, 220, 330])("estimates a %i Hz sine wave", (frequency) => {
    const estimate = estimatePitchYin(sineWave(frequency), sampleRate);
    expect(estimate).not.toBeNull();
    expect(estimate?.hz).toBeCloseTo(frequency, 0);
    expect(estimate?.clarity).toBeGreaterThan(0.9);
  });

  it("rejects silence and very quiet frames", () => {
    expect(estimatePitchYin(new Float32Array(4_096), sampleRate)).toBeNull();
    expect(estimatePitchYin(sineWave(220, 4_096, 0.001), sampleRate)).toBeNull();
  });

  it("supports custom frequency bounds", () => {
    const estimate = estimatePitchYin(sineWave(330), sampleRate, {
      minimumHz: 300,
      maximumHz: 380,
    });
    expect(estimate?.hz).toBeCloseTo(330, 0);
  });

  it("rejects invalid sample rates and frequency ranges", () => {
    expect(() => estimatePitchYin(sineWave(220), 0)).toThrow(RangeError);
    expect(() =>
      estimatePitchYin(sineWave(220), sampleRate, { minimumHz: 500, maximumHz: 100 }),
    ).toThrow(RangeError);
  });
});
