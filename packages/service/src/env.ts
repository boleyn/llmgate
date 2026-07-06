import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

const parseEnvFile = (filePath: string) => {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator < 0) continue;

    const key = trimmed.slice(0, separator).trim();
    const rawValue = trimmed.slice(separator + 1).trim();
    const value = rawValue.replace(/^['"]|['"]$/g, '');
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
};

const loadWorkspaceEnv = () => {
  let current = process.cwd();
  for (let depth = 0; depth < 6; depth += 1) {
    parseEnvFile(path.join(current, '.env.local'));
    parseEnvFile(path.join(current, '.env'));
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
};

loadWorkspaceEnv();

const envSchema = z.object({
  MONGODB_URI: z.string().optional(),
  API_KEY_PEPPER: z.string().default('llm-gate-dev-pepper'),
  API_KEY_ENCRYPTION_SECRET: z.string().optional(),
  SESSION_SECRET: z.string().default('llm-gate-dev-session-secret'),
  UPSTREAM_BASE_URL: z.string().url().default('http://10.21.8.6:13030'),
  FEISHU_CLIENT_ID: z.string().optional(),
  FEISHU_CLIENT_SECRET: z.string().optional(),
  FEISHU_REDIRECT_URI: z.string().optional(),
  FEISHU_DEFAULT_PASSWORD: z.string().min(8).default('llm-gate-feishu-default-password')
});

export const env = envSchema.parse({
  MONGODB_URI: process.env.MONGODB_URI,
  API_KEY_PEPPER: process.env.API_KEY_PEPPER,
  API_KEY_ENCRYPTION_SECRET: process.env.API_KEY_ENCRYPTION_SECRET,
  SESSION_SECRET: process.env.SESSION_SECRET,
  UPSTREAM_BASE_URL: process.env.UPSTREAM_BASE_URL,
  FEISHU_CLIENT_ID: process.env.FEISHU_CLIENT_ID,
  FEISHU_CLIENT_SECRET: process.env.FEISHU_CLIENT_SECRET,
  FEISHU_REDIRECT_URI: process.env.FEISHU_REDIRECT_URI,
  FEISHU_DEFAULT_PASSWORD: process.env.FEISHU_DEFAULT_PASSWORD
});
