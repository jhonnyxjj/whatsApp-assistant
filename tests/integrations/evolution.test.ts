import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeEvolutionUpsert } from '../../src/integrations/evolution.js';

const allowed = {
  instance: 'fixture-instance', group: '120363000000000000@g.us', owner: '15550000000@s.whatsapp.net'
};

const fixture = {
  event: 'messages.upsert',
  instance: allowed.instance,
  sender: 'ignored',
  apikey: 'fixture-provider-key',
  data: {
    key: { id: '3EB0FIXTURE', remoteJid: allowed.group, participant: allowed.owner, fromMe: false },
    messageType: 'conversation',
    message: { conversation: 'olá' }
  }
};

test('normalizes only fields needed by WhatsApp ingress', () => {
  assert.deepEqual(normalizeEvolutionUpsert(fixture, allowed), {
    eventId: '3EB0FIXTURE', groupId: allowed.group, actorId: allowed.owner, fromMe: false, text: 'olá'
  });
});

test('rejects other events, instances, groups, participants and alternate identity fallback', () => {
  const key = fixture.data.key;
  for (const payload of [
    { ...fixture, event: 'MESSAGES_UPSERT' },
    { ...fixture, event: 'messages.update' },
    { ...fixture, instance: 'other' },
    { ...fixture, data: [{ ...fixture.data }] },
    ...[
      { ...key, remoteJid: '15550000000@s.whatsapp.net' },
      { ...key, remoteJid: '120363000000000001@g.us' },
      { ...key, participant: '15550000001@s.whatsapp.net' },
      { ...key, participant: '123456789@lid', participantAlt: allowed.owner },
      { ...key, participant: undefined, participantAlt: allowed.owner },
      { ...key, fromMe: true },
      { ...key, fromMe: 'false' },
      { ...key, id: 'a'.repeat(101) }
    ].map(changed => ({ ...fixture, sender: allowed.owner, data: { ...fixture.data, key: changed } }))
  ]) assert.equal(normalizeEvolutionUpsert(payload, allowed), undefined);
});

test('rejects non-conversation content, ambiguous content and invalid text', () => {
  for (const data of [
    { ...fixture.data, messageType: 'imageMessage' },
    { ...fixture.data, message: { extendedTextMessage: { text: 'olá' } } },
    { ...fixture.data, message: { conversation: 'olá', imageMessage: {} } },
    { ...fixture.data, message: { conversation: '  ' } },
    { ...fixture.data, message: { conversation: 'a'.repeat(12_001) } },
    { ...fixture.data, message: { conversation: 'a\0b' } }
  ]) assert.equal(normalizeEvolutionUpsert({ ...fixture, data }, allowed), undefined);
});
