import { randomUUID } from 'node:crypto';

const runtime = globalThis as typeof globalThis & { markdownSourceToken?: string };
export const markdownSourceToken = (runtime.markdownSourceToken ??= randomUUID());
