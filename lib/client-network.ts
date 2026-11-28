export function clientIp(request: Request) {
  return request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

export function requestReference(request: Request) {
  return (request.headers.get('x-vercel-id') || '').replace(/[^a-zA-Z0-9:-]/g, '').slice(0, 80);
}
