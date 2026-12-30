import { createHash, timingSafeEqual } from 'node:crypto';
import type { Actor, ChannelPort, ChatPort, InboundMessage, Proposal, Task } from '../../contracts/types.js';

type Identity = { group: string; owner: string };
type Inbox = { claim(message: InboundMessage): Promise<boolean> };
type Options = Identity & {
  secret: string;
  inbox: Inbox;
  channel: ChannelPort;
  chat: ChatPort['chat'];
  limit(actor: Actor): void;
  defaultProjectId?: string;
  tasks: {
    create(actor: Actor, proposal: Proposal, eventId?: string): Promise<Task>;
    approve(actor: Actor, id: string): Promise<{ id: string; status: 'queued' }>;
    get(actor: Actor, id: string): Promise<Task>;
  };
};

export class WhatsAppError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

const invalid = () => new WhatsAppError(400, 'INVALID_REQUEST', 'Evento ou comando inválido.');
const forbidden = () => new WhatsAppError(403, 'FORBIDDEN', 'Acesso negado.');
const digest = (text: string) => createHash('sha256').update(text).digest();
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit &&
    value.trim().length > 0 && !value.includes('\0');
}

function authorize(actor: Actor, { group, owner }: Identity) {
  if (actor.channel !== 'whatsapp' || actor.sessionId !== group || actor.actorId !== owner) {
    throw forbidden();
  }
}

export function makeFakeChannel(identity: Identity) {
  const sent: { actor: Actor; text: string }[] = [];
  return {
    sent,
    async send(actor: Actor, text: string) {
      authorize(actor, identity);
      const { channel, sessionId, actorId } = actor;
      sent.push({ actor: { channel, sessionId, actorId }, text: text.slice(0, 4000) });
    }
  } satisfies ChannelPort & { sent: typeof sent };
}

export function makeFakeInbox(): Inbox {
  const claimed = new Set<string>();
  return {
    async claim({ eventId }) {
      if (claimed.has(eventId)) return false;
      claimed.add(eventId);
      return true;
    }
  };
}

export function makePostgresInbox(db: {
  query(sql: string, values: string[]): Promise<{ rowCount: number | null }>;
}): Inbox {
  return {
    async claim({ eventId, sessionId, actorId, text }) {
      const result = await db.query(
        `INSERT INTO inbox (channel, event_id, session, actor_id, status, payload_hash)
         VALUES ('whatsapp', $1, $2, $3, 'claimed', $4)
         ON CONFLICT (channel, event_id) DO NOTHING`,
        [eventId, sessionId, actorId, digest(JSON.stringify([sessionId, actorId, text])).toString('hex')]
      );
      return result.rowCount === 1;
    }
  };
}

export function makeWhatsApp(options: Options) {
  if (!validText(options.secret, 1024) || !validText(options.group, 100) || !validText(options.owner, 100)) {
    throw new Error('Configuração do WhatsApp inválida.');
  }
  const secretHash = Uint8Array.from(digest(options.secret));
  const send = (actor: Actor, text: string) => options.channel.send(actor, text.slice(0, 4000));
  const notify = async (task: Task) => {
    const { channel, sessionId, actorId, id, status, result, errorCode } = task;
    const actor = { channel, sessionId, actorId };
    authorize(actor, options);
    const detail = result ?? errorCode;
    await send(actor, `${id} ${status}${detail ? '\n' + detail : ''}`);
  };

  return {
    notify,
    async receive(secret: unknown, body: unknown) {
      if (!validText(secret, 1024) || !timingSafeEqual(Uint8Array.from(digest(secret)), secretHash)) {
        throw new WhatsAppError(401, 'UNAUTHORIZED', 'Credencial inválida.');
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalid();
      const { eventId, groupId, actorId, fromMe, text } = body as Record<string, unknown>;
      if (fromMe === true) return;
      if (fromMe !== false || !validText(groupId, 100) || !validText(actorId, 100) ||
          !validText(eventId, 100) || !validText(text, 12_000)) throw invalid();
      const actor: Actor = { channel: 'whatsapp', sessionId: groupId, actorId };
      authorize(actor, options);

      const input = text.trim();
      const command = /^(\/task|\/approve|\/status)(?:\s+([\s\S]*))?$/.exec(input);
      const argument = command?.[2] ?? '';
      const proposal = command?.[1] === '/task' ? /^([^\s]{1,100})\s+(\S[\s\S]*)$/.exec(argument) : null;
      if (command && (command[1] === '/task' ? !proposal : !uuidV4.test(argument))) throw invalid();

      const message: InboundMessage = { ...actor, eventId, text, receivedAt: new Date().toISOString() };
      if (options.defaultProjectId !== undefined) message.projectId = options.defaultProjectId;
      if (!await options.inbox.claim(message)) return;
      // W2 chat applies its own limit. Commands use the shared gateway limiter directly.
      if (command) options.limit(actor);
      if (proposal) {
        const [, projectId, prompt] = proposal;
        const task = await options.tasks.create(actor, {
          projectId, prompt, acceptance: ['Atender ao pedido descrito na proposta.']
        }, eventId);
        await send(actor, `${task.id} ${task.status}. Use /approve ${task.id} para aprovar.`);
      } else if (command?.[1] === '/approve') {
        const { id, status } = await options.tasks.approve(actor, argument);
        await send(actor, `${id} ${status}`);
      } else if (command?.[1] === '/status') {
        await notify(await options.tasks.get(actor, argument));
      } else {
        await send(actor, (await options.chat(message)).answer);
      }
    }
  };
}
