import mongoose, { Schema } from 'mongoose';
import type {
  ApiKeyRecord,
  ModelRecord,
  QuotaRecord,
  UsageDailyRecord,
  UsageEventInput,
  UserRecord
} from '@llm-gate/global';
import { env } from '../env';
import type { CreateApiKeyInput, Store } from './types';

let connectPromise: Promise<typeof mongoose> | null = null;

export const hasMongo = () => Boolean(env.MONGODB_URI);

export const connectMongo = async () => {
  if (!env.MONGODB_URI) return null;
  connectPromise ??= mongoose.connect(env.MONGODB_URI);
  return connectPromise;
};

const userSchema = new Schema<UserRecord>(
  {
    account: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], required: true },
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
    passwordHash: { type: String, required: true },
    feishuOpenId: { type: String, sparse: true, unique: true },
    feishuUnionId: String,
    feishuUserId: String,
    tenantKey: String,
    mobile: String,
    avatarUrl: String
  },
  { timestamps: true, collection: 'users' }
);

const apiKeySchema = new Schema<ApiKeyRecord>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    prefix: { type: String, required: true },
    hash: { type: String, required: true, unique: true },
    encryptedKey: { type: String, required: true },
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
    usageLimit: Number,
    remark: String,
    usedCount: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    promptTokens: { type: Number, default: 0 },
    completionTokens: { type: Number, default: 0 },
    expiresAt: Date,
    lastUsedAt: Date
  },
  { timestamps: true, collection: 'api_keys' }
);
apiKeySchema.index({ userId: 1, status: 1 });

const modelSchema = new Schema<ModelRecord>(
  {
    modelId: { type: String, required: true, unique: true },
    displayName: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    sort: { type: Number, default: 0 },
    lastSyncedAt: Date
  },
  { collection: 'models' }
);

const quotaSchema = new Schema<QuotaRecord>(
  {
    userId: { type: String, required: true, unique: true },
    dailyTokenLimit: { type: Number, required: true },
    dailyRequestLimit: { type: Number, required: true },
    modelAllowlist: { type: [String], default: [] }
  },
  { collection: 'quotas' }
);

const usageDailySchema = new Schema<UsageDailyRecord>(
  {
    date: { type: String, required: true },
    userId: { type: String, required: true },
    model: { type: String, required: true },
    totalTokens: { type: Number, default: 0 },
    promptTokens: { type: Number, default: 0 },
    completionTokens: { type: Number, default: 0 },
    requestCount: { type: Number, default: 0 }
  },
  { collection: 'usage_daily' }
);
usageDailySchema.index({ date: 1, userId: 1, model: 1 }, { unique: true });

const usageEventSchema = new Schema<UsageEventInput>(
  {
    userId: { type: String, required: true },
    apiKeyId: { type: String, required: true },
    model: { type: String, required: true },
    channel: String,
    totalTokens: Number,
    promptTokens: Number,
    completionTokens: Number,
    httpStatus: Number,
    latencyMs: Number,
    upstreamRequestId: String,
    status: { type: String, enum: ['success', 'upstream_error', 'usage_missing'] }
  },
  { timestamps: true, collection: 'usage_events' }
);
usageEventSchema.index({ userId: 1, createdAt: -1 });
usageEventSchema.index({ apiKeyId: 1, createdAt: -1 });
usageEventSchema.index({ model: 1, createdAt: -1 });

const auditSchema = new Schema(
  {
    actorUserId: String,
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: String,
    detail: Schema.Types.Mixed
  },
  { timestamps: true, collection: 'admin_audit_logs' }
);
auditSchema.index({ createdAt: -1 });

const UserModel = mongoose.models.User ?? mongoose.model('User', userSchema);
const ApiKeyModel = mongoose.models.ApiKey ?? mongoose.model('ApiKey', apiKeySchema);
const ModelModel = mongoose.models.ModelCatalog ?? mongoose.model('ModelCatalog', modelSchema);
const QuotaModel = mongoose.models.Quota ?? mongoose.model('Quota', quotaSchema);
const UsageDailyModel = mongoose.models.UsageDaily ?? mongoose.model('UsageDaily', usageDailySchema);
const UsageEventModel = mongoose.models.UsageEvent ?? mongoose.model('UsageEvent', usageEventSchema);
const AuditModel = mongoose.models.AdminAuditLog ?? mongoose.model('AdminAuditLog', auditSchema);

const hasToObject = <T>(value: unknown): value is { toObject: () => T } =>
  typeof value === 'object' &&
  value !== null &&
  'toObject' in value &&
  typeof (value as { toObject?: unknown }).toObject === 'function';

const clean = <T extends { _id?: unknown; id?: unknown }>(doc: T | null): T | null => {
  if (!doc) return null;
  const value = hasToObject<T>(doc) ? doc.toObject() : doc;
  return { ...value, id: String(value._id ?? value.id) };
};

const getUniqueAccount = async (account: string, openId: string) => {
  const existing = await UserModel.findOne({ account });
  if (!existing) return account;
  const existingUser = clean<UserRecord>(existing);
  if (existingUser?.feishuOpenId === openId) return account;
  return `${account}-${openId.slice(-6)}`;
};

export const mongoStore: Store = {
  async getUserByAccount(account) {
    await connectMongo();
    return clean<UserRecord>(await UserModel.findOne({ account }));
  },
  async getUserById(userId) {
    await connectMongo();
    return clean<UserRecord>(await UserModel.findById(userId));
  },
  async getUserByFeishuOpenId(openId) {
    await connectMongo();
    return clean<UserRecord>(await UserModel.findOne({ feishuOpenId: openId }));
  },
  async listUsers() {
    await connectMongo();
    return (await UserModel.find().sort({ createdAt: -1 })).map((doc) => clean<UserRecord>(doc)!);
  },
  async createUser(input) {
    await connectMongo();
    const created = await UserModel.create({ ...input, status: 'active' });
    const user = clean<UserRecord>(created)!;
    await QuotaModel.updateOne(
      { userId: user.id },
      { $setOnInsert: { dailyTokenLimit: 100000, dailyRequestLimit: 1000, modelAllowlist: [] } },
      { upsert: true }
    );
    return user;
  },
  async upsertFeishuUser(input) {
    await connectMongo();
    const account = await getUniqueAccount(input.account, input.openId);
    await UserModel.updateOne(
      { feishuOpenId: input.openId },
      {
        $setOnInsert: {
          account,
          role: 'user',
          status: 'active',
          passwordHash: input.passwordHash
        },
        $set: {
          name: input.name,
          feishuOpenId: input.openId,
          feishuUnionId: input.unionId,
          feishuUserId: input.userId,
          tenantKey: input.tenantKey,
          mobile: input.mobile,
          avatarUrl: input.avatarUrl
        }
      },
      { upsert: true }
    );
    const user = clean<UserRecord>(await UserModel.findOne({ feishuOpenId: input.openId }))!;
    await QuotaModel.updateOne(
      { userId: user.id },
      { $setOnInsert: { dailyTokenLimit: 100000, dailyRequestLimit: 1000, modelAllowlist: [] } },
      { upsert: true }
    );
    return user;
  },
  async getApiKeyByHash(hash) {
    await connectMongo();
    return clean<ApiKeyRecord>(await ApiKeyModel.findOne({ hash }));
  },
  async getApiKeyById(apiKeyId) {
    await connectMongo();
    return clean<ApiKeyRecord>(await ApiKeyModel.findById(apiKeyId));
  },
  async listApiKeysByUser(userId) {
    await connectMongo();
    return (await ApiKeyModel.find({ userId }).sort({ createdAt: -1 })).map((doc) => clean<ApiKeyRecord>(doc)!);
  },
  async createApiKey(input: CreateApiKeyInput) {
    await connectMongo();
    return clean<ApiKeyRecord>(
      await ApiKeyModel.create({
        ...input,
        usedCount: 0,
        totalTokens: 0,
        promptTokens: 0,
        completionTokens: 0
      })
    )!;
  },
  async updateApiKey(apiKeyId, userId, input) {
    await connectMongo();
    const $set: Record<string, unknown> = {};
    const $unset: Record<string, 1> = {};
    if (input.name !== undefined) $set.name = input.name;
    if (input.usageLimit !== undefined) {
      if (input.usageLimit === null) {
        $unset.usageLimit = 1;
      } else {
        $set.usageLimit = input.usageLimit;
      }
    }
    if (input.remark !== undefined) $set.remark = input.remark;
    if (input.status !== undefined) $set.status = input.status;

    const update: Record<string, unknown> = {};
    if (Object.keys($set).length > 0) update.$set = $set;
    if (Object.keys($unset).length > 0) update.$unset = $unset;
    if (Object.keys(update).length === 0) return clean<ApiKeyRecord>(await ApiKeyModel.findOne({ _id: apiKeyId, userId }));

    await ApiKeyModel.updateOne({ _id: apiKeyId, userId }, update);
    return clean<ApiKeyRecord>(await ApiKeyModel.findOne({ _id: apiKeyId, userId }));
  },
  async deleteApiKey(apiKeyId, userId) {
    await connectMongo();
    const result = await ApiKeyModel.deleteOne({ _id: apiKeyId, userId });
    return result.deletedCount > 0;
  },
  async touchApiKey(apiKeyId) {
    await connectMongo();
    await ApiKeyModel.updateOne({ _id: apiKeyId }, { $set: { lastUsedAt: new Date() } });
  },
  async incrementApiKeyUsage(apiKeyId, input) {
    await connectMongo();
    await ApiKeyModel.updateOne(
      { _id: apiKeyId },
      {
        $inc: {
          usedCount: input.usedCount,
          totalTokens: input.totalTokens,
          promptTokens: input.promptTokens,
          completionTokens: input.completionTokens
        },
        $set: { lastUsedAt: input.lastUsedAt }
      }
    );
  },
  async getQuotaByUserId(userId) {
    await connectMongo();
    return clean<QuotaRecord>(await QuotaModel.findOne({ userId }));
  },
  async upsertQuota(quota) {
    await connectMongo();
    await QuotaModel.updateOne({ userId: quota.userId }, { $set: quota }, { upsert: true });
    return clean<QuotaRecord>(await QuotaModel.findOne({ userId: quota.userId }))!;
  },
  async listModels() {
    await connectMongo();
    return (await ModelModel.find().sort({ sort: 1, modelId: 1 })).map((doc) => clean<ModelRecord>(doc)!);
  },
  async upsertModels(modelIds) {
    await connectMongo();
    await Promise.all(
      modelIds.map((modelId, index) =>
        ModelModel.updateOne(
          { modelId },
          {
            $setOnInsert: { modelId, displayName: modelId, enabled: true, sort: index },
            $set: { lastSyncedAt: new Date() }
          },
          { upsert: true }
        )
      )
    );
    return this.listModels();
  },
  async setModelEnabled(modelId, enabled) {
    await connectMongo();
    await ModelModel.updateOne(
      { modelId },
      {
        $setOnInsert: { modelId, displayName: modelId, sort: 0 },
        $set: { enabled, lastSyncedAt: new Date() }
      },
      { upsert: true }
    );
    return clean<ModelRecord>(await ModelModel.findOne({ modelId }))!;
  },
  async getUsageDaily({ userId, date, model }) {
    await connectMongo();
    return (await UsageDailyModel.find({ userId, date, ...(model ? { model } : {}) })).map(
      (doc) => clean<UsageDailyRecord>(doc)!
    );
  },
  async incrementUsageDaily(input) {
    await connectMongo();
    await UsageDailyModel.updateOne(
      { date: input.date, userId: input.userId, model: input.model },
      {
        $inc: {
          totalTokens: input.totalTokens,
          promptTokens: input.promptTokens,
          completionTokens: input.completionTokens,
          requestCount: 1
        }
      },
      { upsert: true }
    );
  },
  async createUsageEvent(input) {
    await connectMongo();
    await UsageEventModel.create(input);
  },
  async createAuditLog(input) {
    await connectMongo();
    await AuditModel.create(input);
  }
};
