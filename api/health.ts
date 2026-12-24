import type { ApiReq, ApiRes } from './_shared.js';

export default function handler(_req: ApiReq, res: ApiRes): void {
  res.status(200).json({ ok: true, runtime: 'vercel-serverless' });
}
