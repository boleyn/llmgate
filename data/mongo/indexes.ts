export const mongoIndexes = {
  users: [
    { keys: { account: 1 }, options: { unique: true } },
    { keys: { feishuOpenId: 1 }, options: { unique: true, sparse: true } }
  ],
  api_keys: [
    { keys: { hash: 1 }, options: { unique: true } },
    { keys: { userId: 1, status: 1 } }
  ],
  models: [{ keys: { modelId: 1 }, options: { unique: true } }],
  quotas: [{ keys: { userId: 1 }, options: { unique: true } }],
  usage_events: [
    { keys: { userId: 1, createdAt: -1 } },
    { keys: { apiKeyId: 1, createdAt: -1 } },
    { keys: { model: 1, createdAt: -1 } }
  ],
  usage_daily: [{ keys: { date: 1, userId: 1, model: 1 }, options: { unique: true } }],
  admin_audit_logs: [{ keys: { createdAt: -1 } }]
} as const;
