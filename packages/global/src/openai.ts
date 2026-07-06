export interface OpenAIModel {
  id: string;
  object: 'model';
  created: number;
  owned_by: string;
}

export interface OpenAIModelList {
  object: 'list';
  data: OpenAIModel[];
}

export interface OpenAIErrorBody {
  error: {
    message: string;
    type: string;
    code: string;
  };
}

export interface ChatUsage {
  total_tokens?: number;
  prompt_tokens?: number;
  completion_tokens?: number;
  total_characters?: number;
  prompt_tokens_details?: {
    cached_tokens?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ChatCompletionResponse {
  id?: string;
  object?: string;
  model?: string;
  channel?: string;
  usage?: ChatUsage;
  [key: string]: unknown;
}

export const openAIError = (
  message: string,
  type: string,
  code: string
): OpenAIErrorBody => ({
  error: {
    message,
    type,
    code
  }
});

export const normalizeModels = (
  data: Array<{ id: string; created?: number; owned_by?: string }>
): OpenAIModelList => ({
  object: 'list',
  data: data.map((model) => ({
    id: model.id,
    object: 'model',
    created: model.created ?? 0,
    owned_by: model.owned_by ?? 'llm-gate'
  }))
});
