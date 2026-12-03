/**
 * 密码哈希与安全校验：PBKDF2-SHA256（Workers 原生 WebCrypto，无 Node 依赖）
 * - 业务账号密码格式：pbkdf2$<iterations>$<saltBase64>$<hashBase64>
 * - env 管理员账号校验：SHA-256 摘要常量时间比较，杜绝时序侧信道
 */
const ITERATIONS = 100_000
const enc = new TextEncoder()

export const DUMMY_PASSWORD_HASH =
  'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='

const toB64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return btoa(s)
}

const fromB64 = (s: string) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0))

const toHex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')

async function derive(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export async function timingSafeEqualStr(a: string, b: string): Promise<boolean> {
  const [da, db] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ])
  return timingSafeEqualBytes(new Uint8Array(da), new Uint8Array(db))
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const bits = await derive(password, salt, ITERATIONS)
  return `pbkdf2$${ITERATIONS}$${toB64(salt)}$${toB64(bits)}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, saltB64, hashB64] = stored.split('$')
  if (scheme !== 'pbkdf2' || !iter || !saltB64 || !hashB64) return false
  const bits = new Uint8Array(await derive(password, fromB64(saltB64), Number(iter)))
  const expected = fromB64(hashB64)
  return timingSafeEqualBytes(bits, expected)
}

/** 校验环境变量配置的超级管理员账号与密码 */
export async function verifyEnvAdmin(
  username: string,
  password: string,
  envUsername?: string,
  envPassword?: string,
): Promise<boolean> {
  if (!envUsername || !envPassword) return false
  const [userOk, passOk] = await Promise.all([
    timingSafeEqualStr(username.trim(), envUsername.trim()),
    timingSafeEqualStr(password, envPassword),
  ])
  return userOk && passOk
}

/** 生成 env 管理员密码版本指纹（环境变量改密后旧 JWT 自动失效） */
export async function adminPasswordFingerprint(envPassword: string, jwtSecret: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${jwtSecret}:admin-ver:${envPassword}`))
  return toHex(digest).slice(0, 16)
}

/** IP 只存加盐哈希，满足限流与审计需求，不落库明文 */
export async function hashIp(ip: string, secret: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${secret}:${ip}`))
  return toB64(digest).slice(0, 22)
}
