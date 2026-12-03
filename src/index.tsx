import { Hono } from 'hono'
import { csrf } from 'hono/csrf'
import { HTTPException } from 'hono/http-exception'
import { logger } from 'hono/logger'
import { secureHeaders } from 'hono/secure-headers'
import api from './routes/api'
import appRoute from './routes/app'
import auth from './routes/auth'
import type { AppEnv } from './types'

const app = new Hono<AppEnv>()

app.use(logger())
app.use(secureHeaders({ referrerPolicy: 'strict-origin-when-cross-origin' }))
// 表单 / Multipart POST 校验同源 Origin，防止跨站请求伪造
app.use(csrf())

app.route('/', auth)
app.route('/api', api)
app.route('/', appRoute)

app.notFound((c) => {
  if (c.req.path.startsWith('/api/')) return c.json({ error: 'not_found', message: '接口不存在' }, 404)
  return c.text('Not Found', 404)
})

app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse()
  console.error(err)
  if (c.req.path.startsWith('/api/')) return c.json({ error: 'internal_error', message: '服务器内部错误，请稍后重试' }, 500)
  return c.text('服务暂时不可用，请稍后再试', 500)
})

export default app
