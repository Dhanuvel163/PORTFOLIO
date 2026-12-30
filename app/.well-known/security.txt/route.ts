import { EMAIL } from '@/lib/contact'

/*
  /.well-known/security.txt (RFC 9116): where to report a security problem with the site. The standard asks for an
  expiry under a year away; this one is set a year from each build, so every deploy renews it.
*/
export const dynamic = 'force-static'

export function GET() {
  const expires = new Date(Date.now() + 364 * 24 * 60 * 60 * 1000).toISOString()
  const body = [
    `Contact: mailto:${EMAIL}`,
    `Expires: ${expires}`,
    'Preferred-Languages: en',
    'Canonical: https://www.dhanavel.com/.well-known/security.txt',
    '',
  ].join('\n')
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
