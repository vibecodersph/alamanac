'use strict';
// Offline authoring only: drafts one concept image for a person to review. The app never loads this file or its output.
// Without --send it prints the request and stops. No key is read and nothing leaves this computer.
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

const usage = 'Usage: node tools/generate-image.cjs --provider openai|gemini --model ID --name file-name --prompt "..." [--set key=value] [--send]';
// Request and reply shapes follow the official docs as read on 2026-12-23. See tools/README.md for links.
const providers = {
  openai: {
    key: 'OPENAI_API_KEY',
    pricing: 'https://developers.openai.com/api/docs/pricing',
    url: 'https://api.openai.com/v1/images/generations',
    headers: key => ({ Authorization: `Bearer ${key}` }),
    options: ['size', 'quality', 'background'],
    body: (model, prompt, options) => ({ model, prompt, n: 1, output_format: 'png', ...options }),
    image: reply => reply.data?.[0]?.b64_json
  },
  gemini: {
    key: 'GEMINI_API_KEY',
    pricing: 'https://aistudio.google.com/docs/pricing',
    url: 'https://generativelanguage.googleapis.com/v1beta/interactions',
    headers: key => ({ 'x-goog-api-key': key, 'Api-Revision': '2026-05-20' }),
    options: ['aspect_ratio', 'image_size'],
    // Google keeps interactions by default. store: false opts out.
    body: (model, prompt, options) => ({ model, input: prompt, store: false, response_format: { type: 'image', mime_type: 'image/png', ...options } }),
    // Thought steps can hold interim drafts, so only model output counts.
    image: reply => reply.steps?.filter(step => step.type === 'model_output').flatMap(step => step.content ?? []).findLast(block => block.type === 'image')?.data
  }
};

async function main(argv, { env = process.env, fetch = globalThis.fetch, root = path.join(__dirname, '..'), log = console.log } = {}) {
  const { values } = parseArgs({ args: argv, options: {
    provider: { type: 'string', default: '' }, model: { type: 'string' }, name: { type: 'string' }, prompt: { type: 'string' },
    set: { type: 'string', multiple: true, default: [] }, send: { type: 'boolean' }
  } });
  const { model, name } = values, prompt = values.prompt?.trim();
  const provider = Object.hasOwn(providers, values.provider) && providers[values.provider];
  if (!provider || !model || !name || !prompt) throw new Error(usage);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new Error('--name takes lowercase letters, digits and hyphens.');
  const options = Object.fromEntries(values.set.map(pair => pair.split('=')));
  for (const [option, value] of Object.entries(options))
    if (!provider.options.includes(option) || !value) throw new Error(`--set takes ${provider.options.map(o => `${o}=value`).join(' or ')} for ${values.provider}.`);
  const body = provider.body(model, prompt, options);
  if (!values.send) {
    log(JSON.stringify({ method: 'POST', url: provider.url, headers: provider.headers(`$${provider.key}`), body }, null, 2));
    log(`Dry run. Nothing was sent and no key was read. Adding --send makes one paid request. Prices: ${provider.pricing}`);
    return;
  }

  const key = env[provider.key]?.trim();
  if (!key) throw new Error(`--send needs ${provider.key} in your shell environment. Never save a key in this repository.`);
  const folder = path.join(root, 'design', 'generated');
  fs.mkdirSync(folder, { recursive: true });
  if (fs.readdirSync(folder).some(file => path.parse(file).name === name)) throw new Error(`design/generated already holds "${name}". Choose another --name.`);
  const hide = text => text.replaceAll(key, '[key]');
  let response;
  try {
    response = await fetch(provider.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...provider.headers(key) },
      body: JSON.stringify(body),
      redirect: 'error', // A redirect would hand a custom key header to another host.
      signal: AbortSignal.timeout(300_000)
    });
  } catch (error) {
    throw new Error(hide(`No reply from ${values.provider}: ${error.message}. The request may still have been billed. Check your usage page before sending it again.`));
  }
  const reply = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(hide(`${values.provider} answered ${response.status} ${reply.error?.code ?? ''}: ${reply.error?.message ?? 'no details'}`));
  const bytes = Buffer.from(provider.image(reply) ?? '', 'base64'), start = bytes.toString('hex', 0, 4);
  const type = start === '89504e47' ? 'png' : start.startsWith('ffd8ff') ? 'jpg' : null;
  if (!type) throw new Error(`No image came back${reply.status ? ` (status: ${reply.status})` : ''}. Nothing was saved, but the request may have been billed.`);

  const file = `${name}.${type}`;
  fs.writeFileSync(path.join(folder, file), bytes, { flag: 'wx' });
  fs.writeFileSync(path.join(folder, `${name}.json`), JSON.stringify({
    file, sha256: createHash('sha256').update(bytes).digest('hex'), aiGenerated: true, createdAt: new Date().toISOString(),
    provider: values.provider, endpoint: provider.url, request: body,
    servedModel: reply.model, requestId: response.headers.get('x-request-id') ?? reply.id, usage: reply.usage,
    review: { status: 'pending', reviewer: '', date: '', scienceChecked: '', approvedUse: '' }
  }, null, 2) + '\n', { flag: 'wx' });
  log(`Saved design/generated/${file} and its record. This is an unreviewed draft. Follow the review steps in tools/README.md before using it.`);
}

module.exports = { main, providers };
if (require.main === module) main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
