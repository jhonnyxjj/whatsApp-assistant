export type Channel = "local" | "whatsapp";
export type TaskStatus = "pending" | "queued" | "running" | "completed" | "failed";
export type Actor = { channel: Channel; sessionId: string; actorId: string };
export type InboundMessage = Actor & { eventId: string; text: string; receivedAt: string; projectId?: string };
export type Project = { id: string; githubRepo?: string; vercelProjectId?: string; snapshotPath: string };
export type Proposal = { projectId: string; prompt: string; acceptance: string[] };
export type Task = Proposal & Actor & { id: string; status: TaskStatus; approvedAt?: string; result?: string; errorCode?: string; createdAt: string };
export type ModelUsage = { inputTokens?: number; outputTokens?: number; totalTokens?: number };
export type ChatResult = { answer: string; usage?: ModelUsage; proposal?: Proposal };
export type JobPayload = { id: string };
export type ReadResult = { source: "github"|"vercel"; summary: string; evidence: {label:string; ref:string}[]; truncated: boolean };
export type ExecutionResult = { summary: string; evidence: string[]; usage?: ModelUsage };
export interface ChatPort { chat(message: InboundMessage): Promise<ChatResult> }
export interface ReadPort { read(projectId: string, query: string): Promise<ReadResult> }
export interface ExecutorPort { execute(task: Task, signal: AbortSignal): Promise<ExecutionResult> }
export interface ChannelPort { send(actor: Actor, text: string): Promise<void> }
