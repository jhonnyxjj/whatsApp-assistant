import type { Project, ReadPort, ReadResult } from '../../contracts/types.js';

type Source = ReadResult['source'];
type Projects = Readonly<Partial<Record<string, Project>>>;
type Transport = { token: string; fetch?: typeof fetch; timeoutMs?: number };
type Row = Record<string, unknown>;
type Evidence = ReadResult['evidence'];
const unavailable = 'Leitura do provedor indisponível.';

class ReadError extends Error {
  constructor(readonly status: number, message = unavailable) {
    super(message);
  }
}

function object(value: unknown): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ReadError(503);
  return value as Row;
}

function list(value: unknown): Row[] {
  if (!Array.isArray(value)) throw new ReadError(503);
  return value.map(object);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

async function get(url: string, source: Source, transport: Transport): Promise<unknown> {
  try {
    const response = await (transport.fetch ?? fetch)(url, {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(transport.timeoutMs ?? 5000),
      headers: {
        authorization: 'Bearer ' + transport.token,
        accept: source === 'github' ? 'application/vnd.github+json' : 'application/json',
        ...(source === 'github' && { 'x-github-api-version': '2026-03-10' })
      }
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      throw new ReadError([401, 403, 404, 429].includes(response.status) ? response.status : 503);
    }
    if (!response.body) throw new ReadError(503);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let body = '';
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1_048_576) {
        void reader.cancel().catch(() => {});
        throw new ReadError(503);
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode()) as unknown;
  } catch (error) {
    if (error instanceof ReadError) throw error;
    throw new ReadError(503);
  }
}

function issueQuery(query: string) {
  return /\b(?:issues?|chamados?)\b/i.test(query);
}

function logQuery(query: string) {
  return /\b(?:logs?|eventos?)\b/i.test(query);
}

export function makeReadPort(source: Source, projects: Projects, transport?: Transport): ReadPort {
  if (transport && !transport.token.trim()) throw new Error('Token de leitura ausente.');
  return {
    async read(projectId, query) {
      const project = Object.hasOwn(projects, projectId) ? projects[projectId] : undefined;
      const target = source === 'github' ? project?.githubRepo : project?.vercelProjectId;
      if (!target) throw new ReadError(403, 'Projeto fora da lista permitida.');
      const validTarget = source === 'github'
        ? /^[\w-]+\/[\w.-]+$/.test(target) && !/\/\.{1,2}$/.test(target)
        : /^[\w-]{1,100}$/.test(target);
      if (!validTarget) throw new ReadError(403, 'Recurso fora da lista permitida.');
      if (typeof query !== 'string' || query.length > 12_000 || /:\/\/|^\s*\/\//.test(query)) {
        throw new ReadError(400, 'Consulta inválida.');
      }

      const kind = source === 'github'
        ? (issueQuery(query) ? 'issues' : 'metadata')
        : (logQuery(query) ? 'logs' : 'deployment');
      if (!transport) {
        return { source, summary: `Resultado simulado de ${kind} para ${projectId}.`,
          evidence: [{ label: kind, ref: `fake:${source}/${encodeURIComponent(projectId)}/${kind}` }],
          truncated: false };
      }

      const { summary, evidence } = source === 'github'
        ? await readGitHub(target, kind === 'issues', transport)
        : await readVercel(target, kind === 'logs', transport);
      const safe = summary.replaceAll(transport.token, '[redigido]');
      return {
        source, summary: safe.slice(0, 12_000), truncated: safe.length > 12_000,
        evidence: evidence.map(({ label, ref }) => ({
          label, ref: ref.replaceAll(transport.token, '[redigido]')
        }))
      };
    }
  };
}

async function readGitHub(repo: string, issues: boolean, transport: Transport) {
  const base = 'https://api.github.com/repos/' + repo;
  const ref = 'https://github.com/' + repo;
  if (!issues) {
    const row = object(await get(base, 'github', transport));
    return { summary: [repo, text(row.description), text(row.default_branch)].filter(Boolean).join('\n'),
      evidence: [{ label: 'metadata', ref }] };
  }

  const rows = list(await get(base + '/issues?per_page=10', 'github', transport)).slice(0, 10);
  const evidence: Evidence = [];
  const titles: string[] = [];
  for (const row of rows) {
    const number = row.number;
    if ('pull_request' in row || typeof number !== 'number' || !Number.isSafeInteger(number) || number < 1) continue;
    const label = '#' + number;
    titles.push(label + ' ' + text(row.title));
    evidence.push({ label, ref: ref + '/issues/' + number });
  }
  return { summary: titles.join('\n') || 'Nenhuma issue retornada.', evidence };
}

async function readVercel(projectId: string, logs: boolean, transport: Transport) {
  const base = 'https://api.vercel.com';
  const listing = object(await get(base + '/v7/deployments?projectId=' + projectId + '&limit=1', 'vercel', transport));
  const deployment = list(listing.deployments)[0];
  if (!deployment) return { summary: 'Nenhum deployment retornado.', evidence: [] };
  const id = text(deployment.uid);
  if (deployment.projectId !== projectId || !/^dpl_[\w-]{1,100}$/.test(id)) throw new ReadError(503);

  if (!logs) {
    return { summary: [id, text(deployment.readyState ?? deployment.state)].filter(Boolean).join(' '),
      evidence: [{ label: 'deployment', ref: id }] };
  }
  const url = base + '/v3/deployments/' + id + '/events?limit=10&builds=1';
  const rows = list(await get(url, 'vercel', transport)).slice(0, 10);
  const lines = rows.map(row => object(row.payload)).map(payload => {
    if (payload.deploymentId !== id) throw new ReadError(503);
    return text(payload.text);
  });
  return { summary: lines.filter(Boolean).join('\n') || 'Nenhum log de build retornado.',
    evidence: [{ label: 'logs de build', ref: url }] };
}

export function makeProjectReadPort(github: ReadPort, vercel: ReadPort, projects: Projects): ReadPort {
  return {
    read(projectId, query) {
      const project = Object.hasOwn(projects, projectId) ? projects[projectId] : undefined;
      const useVercel = /\b(?:vercel|deployments?|implantaç(?:ão|ões))\b/i.test(query) ||
        logQuery(query) || (!project?.githubRepo && Boolean(project?.vercelProjectId));
      return (useVercel ? vercel : github).read(projectId, query);
    }
  };
}
