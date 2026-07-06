import { getGatewayModels } from '@llm-gate/service/gateway/models';

export async function GET() {
  return Response.json(await getGatewayModels());
}
