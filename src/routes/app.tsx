import { Hono } from 'hono'
import { renderHtml } from '../lib/http'
import { requirePageAuth } from '../lib/session'
import type { AppEnv } from '../types'
import { WorkspacePage } from '../views/workspace'

const appRoute = new Hono<AppEnv>()

appRoute.use('*', requirePageAuth)

appRoute.get('/', (c) => {
  const user = c.get('user')
  return renderHtml(c, <WorkspacePage user={user} />)
})

export default appRoute
