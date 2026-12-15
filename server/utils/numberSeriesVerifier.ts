export type FormulaType = 'polynomial' | 'alternating' | 'prime_jump';

export interface FormulaParams {
  // polynomial: a*n^3 + b*n^2 + c*n + d (1-indexed n = 1..k)
  a?: number;
  b?: number;
  c?: number;
  d?: number;
  // alternating: even-position (0,2,4..) start + stepE * idx, odd-position (1,3,5..) startO + stepO * idx
  startEven?: number;
  stepEven?: number;
  startOdd?: number;
  stepOdd?: number;
  // prime_jump: start + cumulative primes starting from primeOffset (0 => +2, 1 => +3, 2 => +5...)
  start?: number;
  primeOffset?: number;
  sign?: 1 | -1;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

/**
 * Pure TypeScript math evaluator for Gemini-generated number series.
 * Never uses eval() or new Function().
 * Verifies that the sequence tokens match the stated formula and that
 * options[answerIndex] equals the exact missing term.
 */
export function verifyNumberSeriesMath(params: {
  sequence: string[];
  options: string[];
  answerIndex: number;
  formulaType?: FormulaType;
  formulaParams?: FormulaParams;
}): boolean {
  const { sequence, options, answerIndex, formulaType, formulaParams } = params;
  if (!Array.isArray(sequence) || sequence.length < 5) return false;
  if (!Array.isArray(options) || options.length !== 4) return false;
  if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) return false;
  if (!formulaType || !formulaParams || typeof formulaParams !== 'object') return false;

  const missingIdx = sequence.findIndex((s) => String(s).trim() === '?');
  if (missingIdx < 0) return false;

  const expectedAnswer = Number(options[answerIndex]);
  if (!Number.isFinite(expectedAnswer)) return false;

  const generateTerm = (idx0: number): number | null => {
    const n = idx0 + 1;
    if (formulaType === 'polynomial') {
      const a = Number(formulaParams.a ?? 0);
      const b = Number(formulaParams.b ?? 0);
      const c = Number(formulaParams.c ?? 0);
      const d = Number(formulaParams.d ?? 0);
      if (![a, b, c, d].every(Number.isFinite)) return null;
      return a * n * n * n + b * n * n + c * n + d;
    }

    if (formulaType === 'alternating') {
      const se = Number(formulaParams.startEven);
      const de = Number(formulaParams.stepEven);
      const so = Number(formulaParams.startOdd);
      const do_ = Number(formulaParams.stepOdd);
      if (![se, de, so, do_].every(Number.isFinite)) return null;
      if (idx0 % 2 === 0) {
        return se + de * (idx0 / 2);
      }
      return so + do_ * Math.floor(idx0 / 2);
    }

    if (formulaType === 'prime_jump') {
      const start = Number(formulaParams.start);
      const offset = Number(formulaParams.primeOffset ?? 0);
      const sign = formulaParams.sign === -1 ? -1 : 1;
      if (!Number.isFinite(start) || !Number.isInteger(offset) || offset < 0) return null;
      let val = start;
      for (let k = 0; k < idx0; k++) {
        const p = PRIMES[offset + k];
        if (p === undefined) return null;
        val += sign * p;
      }
      return val;
    }

    return null;
  };

  for (let i = 0; i < sequence.length; i++) {
    const computed = generateTerm(i);
    if (computed === null) return false;
    if (i === missingIdx) {
      if (computed !== expectedAnswer) return false;
    } else {
      const tokenVal = Number(sequence[i]);
      if (!Number.isFinite(tokenVal) || tokenVal !== computed) return false;
    }
  }

  return true;
}
