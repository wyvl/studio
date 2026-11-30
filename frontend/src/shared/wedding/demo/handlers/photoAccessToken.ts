// Ported from the former Cloud Functions backend (photos.ts).
import { DemoRequest, json, methodNotAllowed } from '../http';

export async function photoAccessToken(req: DemoRequest): Promise<Response> {
  if (req.method !== 'GET') {
    return methodNotAllowed();
  }
  return json(200, { access_token: 'demo-access-token', expires_in: 3600, token_type: 'Bearer' });
}
