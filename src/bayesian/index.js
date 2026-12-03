/**
 * Phase 3.7 public facade — Bayesian process tracing.
 *
 * Method boundaries:
 * - Normalized joint posteriors require mutually exclusive, exhaustive hypotheses.
 * - Compatible hypotheses receive pairwise updates only.
 * - Conditional hypotheses are blocked until a conditioning model is supplied.
 * - Evidence must be EMPIRICAL_EVIDENCE; simulated events and candidate
 *   mechanisms cannot enter an empirical update.
 * - Conditional independence is a researcher assumption, not a software result.
 */

export * from './constants.js';
export * from './numeric.js';
export * from './hypothesis.js';
export * from './evidence.js';
export * from './likelihood.js';
export * from './update.js';
export * from './bayesFactor.js';
export * from './multievidence.js';
export * from './sensitivity.js';
export * from './vanEveraBayes.js';
export * from './adapters.js';
export * from './serialization.js';
