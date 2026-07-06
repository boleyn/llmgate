import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function GET() {
  const faviconPath = path.join(process.cwd(), '..', '..', 'favicon.ico');
  const body = await readFile(faviconPath);

  return new Response(body, {
    headers: {
      'content-type': 'image/x-icon',
      'cache-control': 'public, max-age=3600'
    }
  });
}
