/**
 * Test/back-compat facade. The deployable single file is index.ts, which
 * contains the implementation. This re-exports it so the pure-function tests
 * keep one import path and there is only one copy of the logic.
 */
export * from './index.ts';