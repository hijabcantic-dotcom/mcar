export function clientIp(request: Request) {
  const header =
    request.headers.get('x-vercel-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for') ||
    '';
  return header.split(',')[0]?.trim() || 'unknown';
}

export function requestReference(request: Request) {
  const header =
    request.headers.get('x-vercel-id') ||
    request.headers.get('x-request-id') ||
    request.headers.get('cf-ray') ||
    '';
  return header.replace(/[^a-zA-Z0-9:-]/g, '').slice(0, 80);
}
