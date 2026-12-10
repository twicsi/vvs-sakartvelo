import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

export function verifyTelegramInitData(initData, botToken) {
  if (!initData || !botToken) throw new Error('Telegram initData or bot token missing');
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) throw new Error('Missing Telegram hash');
  params.delete('hash');
  const dataCheckString = [...params.entries()].sort(([a],[b]) => a.localeCompare(b))
    .map(([k,v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calculated = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  const a = Buffer.from(calculated, 'hex'), b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a,b)) throw new Error('Invalid Telegram signature');
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now()/1000 - authDate > 86400) throw new Error('Telegram initData expired');
  return JSON.parse(params.get('user') || '{}');
}
export function authMiddleware(req,res,next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i,'');
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch { res.status(401).json({error:'Требуется авторизация'}); }
}
export const signToken = user => jwt.sign({id:user.id, telegram_id:String(user.telegram_id), role:user.role}, process.env.JWT_SECRET, {expiresIn:'7d'});
export const isAdmin = role => ['owner','admin','commander'].includes(role);
