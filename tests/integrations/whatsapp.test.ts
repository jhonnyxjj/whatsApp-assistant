import assert from 'node:assert/strict';
import test from 'node:test';
import { makeFakeChannel, makeFakeInbox, makeWhatsApp, makePostgresInbox } from '../../src/integrations/whatsapp.js';

const id = 'a042dfd3-9999-4444-a888-0123456789ab';
const identity = { group: 'group', owner: 'owner' };
const event = { eventId: 'evt', groupId: 'group', actorId: 'owner', fromMe: false, text: 'olá' };

function setup() {
  const channel = makeFakeChannel(identity);
  const calls: string[] = [];
  const task = { ...identity, channel: 'whatsapp' as const, sessionId: 'group', actorId: 'owner',
    id, projectId: 'pilot', prompt: 'descrição', acceptance: ['descrição'],
    status: 'completed' as const, result: 'x'.repeat(5000), createdAt: new Date().toISOString() };
  const handler = makeWhatsApp({
    ...identity, secret: 'fixture', inbox: makeFakeInbox(), channel,
    limit: () => {},
    chat: async () => { calls.push('chat'); return { answer: 'ok' }; },
    tasks: {
      create: async (_actor, proposal) => { calls.push(proposal.projectId); return { ...task, status: 'pending' }; },
      approve: async () => { calls.push('approve'); return { id, status: 'queued' }; },
      get: async () => { calls.push('status'); return task; }
    }
  });
  return { ...handler, channel, calls, task };
}

test('validates credential and identity, ignores fromMe, and claims concurrent deliveries once', async () => {
  const { receive, calls } = setup();
  await assert.rejects(receive('wrong', event), { status: 401 });
  await assert.rejects(receive('fixture', { ...event, groupId: 'other' }), { status: 403 });
  await assert.rejects(receive('fixture', { ...event, actorId: 'other' }), { status: 403 });
  await receive('fixture', { ...event, fromMe: true });
  assert.deepEqual(calls, []);
  await Promise.all([receive('fixture', event), receive('fixture', event)]);
  assert.deepEqual(calls, ['chat']);
});

test('dispatches explicit commands and returns bounded status to the task session', async () => {
  const { receive, notify, channel, calls, task } = setup();
  await assert.rejects(receive('fixture', { ...event, text: '/approve invalid' }), { status: 400 });
  for (const [eventId, text] of [['a', '/task pilot descrição'], ['b', '/approve ' + id],
    ['c', '/status ' + id], ['d', 'aprovar ' + id]]) {
    await receive('fixture', { ...event, eventId, text });
  }
  await notify(task);
  assert.deepEqual(calls, ['pilot', 'approve', 'status', 'chat']);
  assert.equal(channel.sent.length, 5);
  assert.equal(channel.sent[2].text.length, 4000);
  assert.ok(channel.sent.every(message => message.actor.sessionId === 'group'));
  await assert.rejects(notify({ ...task, sessionId: 'other' }), { status: 403 });
});

test('persistent inbox uses a single conflict-safe insert with a hash', async () => {
  const inbox = makePostgresInbox({
    async query(sql, values) {
      assert.match(sql, /ON CONFLICT \(channel, event_id\) DO NOTHING/);
      assert.deepEqual(values.slice(0, 3), ['evt', 'group', 'owner']);
      assert.match(values[3], /^[a-f0-9]{64}$/);
      return { rowCount: 0 };
    }
  });
  assert.equal(await inbox.claim({
    channel: 'whatsapp', sessionId: 'group', actorId: 'owner', eventId: 'evt',
    text: 'never persisted verbatim', receivedAt: new Date().toISOString()
  }), false);
});

test('the webhook route forwards only the configured credential and ACKs duplicates', async () => {
  const { makeWhatsAppRoutes } = await import('../../src/routes/whatsapp.js');
  const webhook = setup();
  const register = makeWhatsAppRoutes(webhook);
  const app = {
    post(path: string, handler: (request: object, reply: object) => Promise<void>) {
      assert.equal(path, '/webhooks/whatsapp');
      handle = handler;
    }
  };
  let handle: ((request: object, reply: object) => Promise<void>) | undefined;
  await register(app as unknown as Parameters<typeof register>[0], {});
  assert.ok(handle);
  let status = 0;
  let response: unknown;
  const reply = {
    code(value: number) { status = value; return this; },
    send(value: unknown) { response = value; }
  };
  const request = { id: 'fixture-request', headers: { authorization: 'fixture' }, body: event };
  await handle(request, reply);
  assert.equal(status, 401);
  assert.deepEqual(response, {
    error: { code: 'UNAUTHORIZED', message: 'Credencial inválida.' }, requestId: 'fixture-request'
  });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await handle({ ...request, headers: { 'x-webhook-secret': 'fixture' } }, reply);
    assert.equal(status, 202);
    assert.deepEqual(response, { accepted: true });
  }
  assert.deepEqual(webhook.calls, ['chat']);
});
