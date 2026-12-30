import assert from 'node:assert/strict';
import test from 'node:test';
import { makeReadPort } from '../../src/integrations/reads.js';

const projects = { pilot: { id: 'pilot', snapshotPath: 'pilot', githubRepo: 'acme/pilot', vercelProjectId: 'prj_pilot' } };

test('fake reads use the allowlist and identify synthetic evidence', async () => {
  const port = makeReadPort('github', projects);
  assert.match((await port.read('pilot', 'issues')).summary, /simulado/);
  await assert.rejects(port.read('https://example.test', 'issues'), { status: 403 });
  await assert.rejects(port.read('pilot', 'https://example.test'), { status: 400 });
});

test('GitHub uses a fixed GET and bounds untrusted evidence', async () => {
  const token = 'fixture-token';
  const port = makeReadPort('github', projects, { token, fetch: async (url, init) => {
    assert.equal(String(url), 'https://api.github.com/repos/acme/pilot/issues?per_page=10');
    assert.equal(init?.method, 'GET');
    assert.equal(init?.redirect, 'error');
    return Response.json([{ number: 4, title: token + 'x'.repeat(13_000), html_url: 'https://evil.test' }]);
  } });
  const result = await port.read('pilot', 'issues');
  assert.equal(result.truncated, true);
  assert.ok(result.summary.length <= 12_000);
  assert.ok(!result.summary.includes(token));
  assert.equal(result.evidence[0].ref, 'https://github.com/acme/pilot/issues/4');
});

test('Vercel obtains log scope from the project listing', async () => {
  const calls: string[] = [];
  const port = makeReadPort('vercel', projects, { token: 'fixture-secret', fetch: async url => {
    calls.push(String(url));
    return calls.length === 1
      ? Response.json({ deployments: [{ uid: 'dpl_fixture', projectId: 'prj_pilot' }] })
      : Response.json([{ payload: { deploymentId: 'dpl_fixture', text: 'build completed' } }]);
  } });
  assert.match((await port.read('pilot', 'logs')).summary, /build completed/);
  assert.deepEqual(calls, [
    'https://api.vercel.com/v7/deployments?projectId=prj_pilot&limit=1',
    'https://api.vercel.com/v3/deployments/dpl_fixture/events?limit=10&builds=1'
  ]);
});

for (const status of [401, 403, 404, 429]) {
  test(`provider HTTP ${status} returns a sanitized error`, async () => {
    const port = makeReadPort('github', projects, { token: 'fixture-secret', fetch: async () =>
      new Response('private provider body', { status }) });
    await assert.rejects(port.read('pilot', 'metadata'), { status, message: 'Leitura do provedor indisponível.' });
  });
}

test('provider timeout is sanitized', async () => {
  const port = makeReadPort('github', projects, { token: 'fixture-secret', timeoutMs: 10,
    fetch: async (_url, init) => {
      const signal = init!.signal!;
      await new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }));
      signal.throwIfAborted();
      throw new Error('unexpected');
    }
  });
  const keepAlive = setTimeout(() => {}, 1000);
  try {
    await assert.rejects(port.read('pilot', 'metadata'), { status: 503 });
  } finally {
    clearTimeout(keepAlive);
  }
});

test('Vercel rejects a deployment outside the listed project before looking up logs', async () => {
  let calls = 0;
  const port = makeReadPort('vercel', projects, { token: 'fixture-secret', fetch: async () => {
    calls += 1;
    return Response.json({ deployments: [{ uid: 'dpl_fixture', projectId: 'prj_other' }] });
  } });
  await assert.rejects(port.read('pilot', 'logs'), { status: 503 });
  assert.equal(calls, 1);
});

test('metadata and deployment reads return references from fixed endpoints', async () => {
  const github = makeReadPort('github', projects, { token: 'fixture-secret', fetch: async url => {
    assert.equal(String(url), 'https://api.github.com/repos/acme/pilot');
    return Response.json({ description: 'Projeto piloto', default_branch: 'main' });
  } });
  const vercel = makeReadPort('vercel', projects, { token: 'fixture-secret', fetch: async url => {
    assert.equal(String(url), 'https://api.vercel.com/v7/deployments?projectId=prj_pilot&limit=1');
    return Response.json({ deployments: [{ uid: 'dpl_fixture', projectId: 'prj_pilot', readyState: 'READY' }] });
  } });
  assert.match((await github.read('pilot', 'metadata')).summary, /Projeto piloto/);
  assert.deepEqual((await vercel.read('pilot', 'deployment')).evidence, [
    { label: 'deployment', ref: 'dpl_fixture' }
  ]);
});
