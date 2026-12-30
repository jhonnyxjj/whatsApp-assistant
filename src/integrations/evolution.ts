type AllowedInstance = { instance: string; group: string; owner: string };

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

// Evolution 2.3.8 Baileys. Only project fields from an already authenticated webhook.
export function normalizeEvolutionUpsert(body: unknown, allowed: AllowedInstance) {
  if (!allowed.instance || !/^\d+(?:-\d+)?@g\.us$/.test(allowed.group) ||
      !/^\d+@s\.whatsapp\.net$/.test(allowed.owner)) return;

  const event = record(body);
  if (event?.event !== 'messages.upsert' || event.instance !== allowed.instance) return;
  const data = record(event.data);
  const key = record(data?.key);
  if (!key || key.fromMe !== false || key.remoteJid !== allowed.group ||
      key.participant !== allowed.owner || typeof key.id !== 'string' ||
      !/^[A-Za-z0-9_-]{1,100}$/.test(key.id)) return;

  if (data?.messageType !== 'conversation') return;
  const message = record(data.message);
  if (!message || Object.keys(message).some(field => field !== 'conversation' && field !== 'messageContextInfo')) return;
  const text = message.conversation;
  if (typeof text !== 'string' || text.length > 12_000 || !text.trim() || text.includes('\0')) return;

  return { eventId: key.id, groupId: allowed.group, actorId: allowed.owner, fromMe: false, text };
}
