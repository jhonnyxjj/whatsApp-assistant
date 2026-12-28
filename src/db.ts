import pg from 'pg';
export const db = new pg.Pool();
export const connection = {host: process.env.REDIS_HOST || 'redis', port:6379};
export async function init(){await db.query(`CREATE TABLE IF NOT EXISTS messages(id bigserial PRIMARY KEY, session text NOT NULL, role text NOT NULL, content text NOT NULL, created_at timestamptz DEFAULT now()); CREATE TABLE IF NOT EXISTS tasks(id uuid PRIMARY KEY, prompt text NOT NULL, status text NOT NULL, result text, created_at timestamptz DEFAULT now());`)}
