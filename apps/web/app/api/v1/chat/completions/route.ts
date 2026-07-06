import { proxyChatCompletion } from '@llm-gate/service/gateway/chat';

export async function POST(request: Request) {
  return proxyChatCompletion(request);
}
