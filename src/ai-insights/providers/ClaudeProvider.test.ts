import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import type { DiagnosticTelemetry } from '../../forensics/types.js';
import { ClaudeProvider } from './ClaudeProvider.js';

const telemetry = { testTitle: 'saves a form', testFile: 'form.spec.ts', error: 'boom' } as DiagnosticTelemetry;
const realFetch = globalThis.fetch;

function answerWith(body: unknown): void {
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status: 200 });
}

describe('ClaudeProvider', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('reads the answer that follows a thinking block', async () => {
    answerWith({
      stop_reason: 'end_turn',
      content: [
        { type: 'thinking', thinking: '' },
        { type: 'text', text: 'The save button moved.' },
      ],
    });

    const result = await new ClaudeProvider('test-key').analyzeFailure(telemetry, []);

    assert.equal(result.rootCause, 'The save button moved.');
    assert.equal(result.confidencePercent, 95);
  });

  it('falls back when the reply holds no answer text', async () => {
    answerWith({ stop_reason: 'refusal', content: [] });

    const result = await new ClaudeProvider('test-key').analyzeFailure(telemetry, []);

    assert.match(result.rootCause, /no answer text \(stop reason: refusal\)/);
    assert.equal(result.confidencePercent, 70);
  });
});
