import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROVIDERS, baseUrlFor, configProblem, emptyConfig, normalizeConfig, providerForBaseUrl, switchProvider, type AiConfig,
} from '../lib/ai';
import { chatUrl, requestHeaderNames } from '../lib/ai-providers';

const FAKE = 'test-key-not-real';
const cfg = (patch: Partial<AiConfig>): AiConfig => ({ ...emptyConfig(), ...patch });

test('every provider is complete and has a usable default', () => {
  const ids = new Set<string>();
  for (const p of PROVIDERS) {
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`);
    ids.add(p.id);
    assert.ok(['ok', 'blocked', 'unknown'].includes(p.browser), p.id);
    if (p.id === 'custom') continue;
    assert.match(p.baseUrl, /^https:\/\/[^\s]+[^/]$/, `${p.id} base URL`);
    assert.match(p.keyUrl, /^https:\/\//, `${p.id} key URL`);
    assert.ok(p.models.length > 0, `${p.id} has example models`);
    assert.ok(p.models.some(m => m.id === p.defaultModel), `${p.id} default model is listed`);
  }
  for (const id of ['anthropic', 'gemini', 'nvidia', 'opencode', 'openrouter', 'groq', 'openai', 'custom']) assert.ok(ids.has(id), id);
});

test('NVIDIA is marked as blocked in browsers', () => {
  assert.equal(PROVIDERS.find(p => p.id === 'nvidia')!.browser, 'blocked');
});

test('chat URLs and preflight headers match each API', () => {
  const anthropic = PROVIDERS.find(p => p.id === 'anthropic')!;
  const nvidia = PROVIDERS.find(p => p.id === 'nvidia')!;
  const openrouter = PROVIDERS.find(p => p.id === 'openrouter')!;
  assert.equal(chatUrl(anthropic), 'https://api.anthropic.com/v1/messages');
  assert.equal(chatUrl(nvidia), 'https://integrate.api.nvidia.com/v1/chat/completions');
  assert.ok(requestHeaderNames(anthropic).includes('anthropic-dangerous-direct-browser-access'));
  assert.deepEqual(requestHeaderNames(openrouter), ['authorization', 'content-type', 'http-referer', 'x-title']);
});

test('old OpenAI-compatible configs move to the matching named provider', () => {
  const old = (baseUrl: string) => normalizeConfig({ provider: 'openai', apiKey: FAKE, model: 'some-model', baseUrl });
  assert.equal(old('https://openrouter.ai/api/v1').provider, 'openrouter');
  assert.equal(old('https://api.groq.com/openai/v1/').provider, 'groq');
  assert.equal(old('https://generativelanguage.googleapis.com/v1beta/openai').provider, 'gemini');
  assert.equal(old('https://API.OPENAI.COM/v1').provider, 'openai');
  const m = old('https://integrate.api.nvidia.com/v1');
  assert.equal(m.provider, 'nvidia');
  assert.equal(m.apiKey, FAKE);
  assert.equal(m.model, 'some-model');
  assert.equal(m.v, 2);
  const c = old('https://llm.example.com/v1');
  assert.equal(c.provider, 'custom');
  assert.equal(c.baseUrl, 'https://llm.example.com/v1');
  assert.equal(old('').provider, 'custom');
});

test('old Anthropic configs keep their key and model', () => {
  const c = normalizeConfig({ provider: 'anthropic', apiKey: FAKE, model: 'claude-opus-5-5', baseUrl: 'https://api.openai.com/v1' });
  assert.equal(c.provider, 'anthropic');
  assert.equal(c.apiKey, FAKE);
  assert.equal(c.model, 'claude-opus-5-5');
  assert.equal(c.baseUrl, '');
});

test('junk or unknown providers reset to the empty config without a key', () => {
  assert.deepEqual(normalizeConfig(null), emptyConfig());
  assert.deepEqual(normalizeConfig('x'), emptyConfig());
  assert.deepEqual(normalizeConfig({ v: 2, provider: 'nope', apiKey: FAKE }), emptyConfig());
  assert.deepEqual(normalizeConfig({ provider: 'mystery', apiKey: FAKE }), emptyConfig());
});

test('a current config round-trips through JSON', () => {
  const c = switchProvider(cfg({ apiKey: FAKE }), 'groq');
  assert.deepEqual(normalizeConfig(JSON.parse(JSON.stringify(c))), c);
});

test('switching providers keeps each key apart and restores it', () => {
  let c = cfg({ apiKey: 'anthropic-' + FAKE, model: 'claude-opus-5-5' });
  c = switchProvider(c, 'gemini');
  assert.equal(c.provider, 'gemini');
  assert.equal(c.apiKey, '', 'the Anthropic key is not carried to Gemini');
  assert.equal(c.model, 'gemini-2.5-flash');
  c = { ...c, apiKey: 'gemini-' + FAKE };
  c = switchProvider(c, 'custom');
  assert.equal(c.apiKey, '');
  c = { ...c, baseUrl: 'https://llm.example.com/v1', apiKey: 'custom-' + FAKE, model: 'm1' };
  c = switchProvider(c, 'anthropic');
  assert.equal(c.apiKey, 'anthropic-' + FAKE);
  assert.equal(c.model, 'claude-opus-5-5');
  assert.equal(c.saved.anthropic, undefined);
  c = switchProvider(c, 'custom');
  assert.equal(c.baseUrl, 'https://llm.example.com/v1');
  assert.equal(c.model, 'm1');
  c = switchProvider(c, 'gemini');
  assert.equal(c.apiKey, 'gemini-' + FAKE);
  assert.equal(c.baseUrl, '');
});

test('base URLs: named providers use their own, custom uses the typed one', () => {
  assert.equal(baseUrlFor(cfg({ provider: 'groq', baseUrl: 'https://evil.example.com' })), 'https://api.groq.com/openai/v1');
  assert.equal(baseUrlFor(cfg({ provider: 'custom', baseUrl: ' https://llm.example.com/v1/ ' })), 'https://llm.example.com/v1');
  assert.equal(providerForBaseUrl('https://api.anthropic.com/v1'), 'custom', 'Anthropic is not OpenAI-compatible');
});

test('validation catches missing, mismatched and malformed settings', () => {
  assert.match(configProblem(cfg({}))!, /API key/);
  assert.match(configProblem(cfg({ apiKey: FAKE, model: ' ' }))!, /model/);
  assert.match(configProblem(cfg({ apiKey: 'abc def' }))!, /space/);
  assert.equal(configProblem(cfg({ apiKey: FAKE })), null);
  // A key that plainly belongs to another provider is not sent to the selected one.
  assert.match(configProblem(cfg({ provider: 'gemini', apiKey: 'sk-ant-' + FAKE, model: 'gemini-2.5-flash' }))!, /Anthropic/);
  assert.match(configProblem(cfg({ provider: 'openai', apiKey: 'nvapi-' + FAKE, model: 'gpt-4o-mini' }))!, /NVIDIA/);
  assert.match(configProblem(cfg({ provider: 'openai', apiKey: 'sk-or-' + FAKE, model: 'gpt-4o-mini' }))!, /OpenRouter/);
  assert.equal(configProblem(cfg({ provider: 'openrouter', apiKey: 'sk-or-' + FAKE, model: 'openai/gpt-4o-mini' })), null);
  assert.equal(configProblem(cfg({ provider: 'nvidia', apiKey: 'nvapi-' + FAKE, model: 'meta/llama-3.3-70b-instruct' })), null, 'blocked providers stay selectable');
  // Custom needs a full https base URL.
  const custom = (baseUrl: string) => configProblem(cfg({ provider: 'custom', apiKey: FAKE, model: 'm', baseUrl }));
  assert.match(custom('')!, /https/);
  assert.match(custom('http://llm.example.com/v1')!, /https/);
  assert.match(custom('https://')!, /https/);
  assert.equal(custom('https://llm.example.com/v1'), null);
});
