import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function GET() {
  const logoPath = path.join(process.cwd(), '..', '..', 'logo.png');
  const body = await readFile(logoPath);

  return new Response(body, {
    headers: {
      'content-type': 'image/png',
      'cache-control': 'public, max-age=3600'
    }
  });
}
