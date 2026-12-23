'use strict';
// Mocked tests. They never contact a provider and never read a real key.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { main, providers } = require('./generate-image.cjs');

globalThis.fetch = () => assert.fail('A test tried to use the real network');
const project = path.join(__dirname, '..'), root = fs.mkdtempSync(path.join(os.tmpdir(), 'alamanac-image-'));
const folder = path.join(root, 'design', 'generated'), saved = () => fs.existsSync(folder) ? fs.readdirSync(folder).sort() : [];
const key = 'not-a-real-key';
const fake = text => Buffer.from(`\x89PNG${text}`, 'latin1'), png = fake('final'), interim = fake('interim');
const replies = {
  openai: { model: 'served-openai', data: [{ b64_json: png.toString('base64') }], usage: { output_tokens: 1132 } },
  gemini: {
    id: 'interaction-1', model: 'served-gemini', status: 'completed', usage: { total_output_tokens: 1120 },
    steps: [
      { type: 'thought', summary: [{ type: 'image', data: interim.toString('base64') }] },
      { type: 'model_output', content: [{ type: 'text', text: 'Done.' }, { type: 'image', mime_type: 'image/png', data: png.toString('base64') }] },
      { type: 'user_input', content: [{ type: 'image', data: interim.toString('base64') }] }
    ]
  }
};
// Runs the tool with everything outside it replaced, and reports what it tried to do.
async function run(provider, extra = [], { reply = replies[provider], status = 200, headers, fail, env } = {}) {
  const sent = [], lines = [];
  const fetch = async (url, init) => {
    sent.push({ url, init, body: JSON.parse(init.body) });
    if (fail) throw fail;
    return new Response(typeof reply === 'string' ? reply : JSON.stringify(reply), { status, headers });
  };
  const error = await main(['--provider', provider, '--model', 'some-model', '--name', `${provider}-cell`, '--prompt', ' A plant cell ', ...extra],
    { env: env ?? { [providers[provider]?.key]: key }, fetch, root, log: line => lines.push(line) }).then(() => null, reason => reason);
  const text = [...lines, error?.message].join('\n');
  assert(!text.includes(key), 'The key must never be printed');
  return { sent, error, text };
}

(async () => {
  const untouchable = new Proxy({}, { get: () => assert.fail('A dry run must not look for a key') });
  for (const provider of Object.keys(providers)) {
    const { key: variable, options, url } = providers[provider];

    // Without --send: show the request, touch nothing.
    const dry = await run(provider, ['--set', `${options[0]}=x`], { env: untouchable });
    assert.equal(dry.error, null); assert.equal(dry.sent.length, 0); assert.deepEqual(saved(), []);
    for (const part of [url, `$${variable}`, 'A plant cell', 'some-model', options[0], 'Nothing was sent']) assert(dry.text.includes(part), `Dry run omits ${part}`);

    // Mistakes stop before anything is sent. Several would cost money or write outside the folder.
    for (const [extra, reason, env] of [
      [['--send'], variable, {}], [['--send', '--set', 'n=4'], options[0]], [['--send', '--set', options[0]], options[0]],
      [['--send', '--name', '../escape'], '--name'], [['--send', '--prompt', ' '], 'Usage'], [['--send', '--model', ''], 'Usage']
    ]) {
      const stopped = await run(provider, extra, { env });
      assert(stopped.text.includes(reason), `${extra}: ${stopped.text}`); assert(stopped.error); assert.equal(stopped.sent.length, 0);
    }
    assert.deepEqual(saved(), []);

    // Failures: one attempt, no retry, nothing saved, and an echoed key is removed.
    for (const [options, reason] of [
      [{ status: 429, reply: { error: { code: 'rate_limit_exceeded', message: `Slow down, ${key}` } } }, '429 rate_limit_exceeded: Slow down, [key]'],
      [{ status: 502, reply: '<html>' }, '502'], [{ fail: new TypeError(`Bad header ${key}`) }, 'may still have been billed'],
      [{ reply: { status: 'incomplete' } }, 'No image came back'], [{ reply: 'not JSON' }, 'No image came back'],
      [{ reply: JSON.parse(JSON.stringify(replies[provider]).replaceAll(png.toString('base64'), Buffer.from('<svg/>').toString('base64'))) }, 'No image came back']
    ]) {
      const failed = await run(provider, ['--send'], options);
      assert(failed.error && failed.text.includes(reason), `Expected "${reason}" in: ${failed.text}`);
      assert.equal(failed.sent.length, 1); assert.deepEqual(saved(), []);
    }

    // Success: the final image and a record that starts as unreviewed.
    const done = await run(provider, ['--send', '--set', `${options[0]}=x`], { headers: { 'x-request-id': 'request-1' } });
    assert.equal(done.error, null); assert.equal(done.sent.length, 1);
    const [{ url: target, init, body }] = done.sent;
    assert.equal(target, url); assert.equal(new URL(target).protocol, 'https:'); assert.equal(init.method, 'POST');
    assert.equal(init.redirect, 'error', 'A redirect could forward the key'); assert(init.signal, 'A call needs a time limit');
    assert(JSON.stringify(init.headers).includes(key) && !target.includes(key) && !init.body.includes(key), 'The key belongs in a header only');
    assert.equal(body.model, 'some-model'); assert.equal(body.prompt ?? body.input, 'A plant cell');
    assert.deepEqual(saved(), [`${provider}-cell.json`, `${provider}-cell.png`]);
    assert.deepEqual(fs.readFileSync(path.join(folder, `${provider}-cell.png`)), png);
    const recordText = fs.readFileSync(path.join(folder, `${provider}-cell.json`), 'utf8'), record = JSON.parse(recordText);
    assert(!recordText.includes(key) && !recordText.includes(png.toString('base64')));
    assert.equal(record.sha256, createHash('sha256').update(png).digest('hex')); assert.deepEqual(record.request, body);
    assert.equal(record.servedModel, `served-${provider}`); assert.equal(record.requestId, 'request-1'); assert.deepEqual(record.usage, replies[provider].usage);
    assert.equal(record.aiGenerated, true); assert.equal(record.review.status, 'pending'); assert(!Number.isNaN(Date.parse(record.createdAt)));

    // A repeated name stops before paying again.
    const repeat = await run(provider, ['--send']);
    assert(repeat.error && repeat.text.includes('already')); assert.equal(repeat.sent.length, 0);
    fs.rmSync(folder, { recursive: true });
  }
  assert.equal(providers.openai.body('m', 'p', {}).n, 1); assert.equal(providers.gemini.body('m', 'p', {}).store, false);
  assert((await run('constructor')).text.includes('Usage'));

  // The student app stays separate: no served file mentions the tool, a provider or a key.
  const served = fs.readFileSync(path.join(project, 'preview.py'), 'utf8').match(/PUBLIC = set\("""([^"]+)"""/)[1].trim().split(/\s+/);
  assert(served.includes('index.html') && !served.some(file => file.includes('/')));
  const forbidden = ['generate-image', ...Object.values(providers).flatMap(p => [new URL(p.url).host, p.key])];
  for (const file of served) {
    const text = fs.readFileSync(path.join(project, file), 'utf8');
    for (const word of forbidden) assert(!text.includes(word), `${file} mentions ${word}`);
  }
  assert(fs.readFileSync(path.join(project, '.gitignore'), 'utf8').split(/\r?\n/).includes('design/'), 'Drafts must stay out of git');
  console.log('PASS: image adapter with a mocked network. No provider was contacted and no image was generated.');
})().finally(() => fs.rmSync(root, { recursive: true, force: true }));
