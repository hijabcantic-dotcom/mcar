import { after } from 'next/server';
import { handle } from '../../../lib/server';

export const dynamic='force-dynamic';
export const runtime='nodejs';

type Context={params:Promise<{path:string[]}>};
const loopback=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;

function externalUrl(request:Request) {
  const url=new URL(request.url);
  const host=request.headers.get('host')?.toLowerCase();
  const behindProxy=process.env.VERCEL==='1' || process.env.CRM_TRUST_PROXY==='1';
  if (behindProxy) {
    const configured=process.env.CRM_PUBLIC_ORIGIN;
    if (!configured) return null;
    let canonical:URL;
    try { canonical=new URL(configured); } catch { return null; }
    if (canonical.protocol!=='https:' || canonical.username || canonical.password ||
        canonical.pathname!=='/' || canonical.search || canonical.hash || host!==canonical.host) return null;
    url.protocol=canonical.protocol;
    url.hostname=canonical.hostname;
    url.port=canonical.port;
  } else if (host && loopback.test(host) && loopback.test(url.host)) {
    url.host=host;
  }
  return url;
}

async function route(request:Request,context:Context) {
  const url=externalUrl(request);
  if (!url) return Response.json({error:'ORIGIN_REJECTED'},{status:421,headers:{'Cache-Control':'no-store'}});
  const {path}=await context.params;
  return handle(url.href===request.url?request:new Request(url,request),path.join('/'),after);
}
export const GET=route;
export const POST=route;
export const PATCH=route;
export const DELETE=route;
