import type { Context } from 'hono'
import { html } from 'hono/html'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

export const renderHtml = (c: Context, node: unknown, status: ContentfulStatusCode = 200) =>
  c.html(html`<!DOCTYPE html>${node}`, status)

export const clientIp = (c: Context) => c.req.header('cf-connecting-ip') ?? '127.0.0.1'

export async function formValues(c: Context): Promise<Record<string, string>> {
  const body = await c.req.parseBody()
  return Object.fromEntries(Object.entries(body).map(([k, v]) => [k, typeof v === 'string' ? v : '']))
}
