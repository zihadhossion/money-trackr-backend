export function extractBearerToken(request: any, cookieName: string): string | undefined {
  const cookieToken = request.cookies?.[cookieName];
  const authHeader = request.headers?.authorization;
  return cookieToken ?? (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);
}
