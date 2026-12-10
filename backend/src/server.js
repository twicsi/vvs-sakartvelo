import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pool } from './db.js';
import { verifyTelegramInitData, signToken, authMiddleware, isAdmin } from './auth.js';

const app = express();
app.use(helmet({crossOriginResourcePolicy:false}));
app.use(cors({origin:true}));
app.use(express.json({limit:'3mb'}));

app.get('/api/health', async (_req,res) => {
  try { await pool.query('SELECT 1'); res.json({ok:true, database:true}); }
  catch { res.status(503).json({ok:false, database:false}); }
});

app.post('/api/auth/telegram', async (req,res) => {
  try {
    const tg = verifyTelegramInitData(req.body?.initData, process.env.BOT_TOKEN);
    if (!tg.id) return res.status(400).json({error:'Не удалось определить Telegram ID'});
    const owner = String(tg.id) === String(process.env.OWNER_TELEGRAM_ID);
    const result = await pool.query(
      `INSERT INTO users(telegram_id,telegram_username,full_name,role,approved)
       VALUES($1,$2,$3,$4,$5)
       ON CONFLICT(telegram_id) DO UPDATE SET telegram_username=EXCLUDED.telegram_username
       RETURNING *`,
      [tg.id,tg.username || null,[tg.first_name,tg.last_name].filter(Boolean).join(' '),owner?'owner':'pilot',owner]
    );
    const user = result.rows[0];
    res.json({token:signToken(user), user});
  } catch(e) { res.status(401).json({error:e.message || 'Ошибка авторизации'}); }
});

app.use('/api', authMiddleware);
app.get('/api/me', async (req,res) => {
 const r=await pool.query('SELECT id,telegram_id,telegram_username,full_name,callsign,game_nick,rank,role,wing,preferred_aircraft,language,approved,activity_status,coins FROM users WHERE id=$1',[req.user.id]);
 if(!r.rowCount) return res.status(404).json({error:'Профиль не найден'});
 res.json(r.rows[0]);
});
app.patch('/api/me/language', async(req,res)=>{
 const lang=req.body?.language;
 if(!['ru','uk','en'].includes(lang)) return res.status(400).json({error:'Недопустимый язык'});
 await pool.query('UPDATE users SET language=$1,updated_at=now() WHERE id=$2',[lang,req.user.id]);
 res.json({ok:true,language:lang});
});
app.get('/api/squadron', async(_req,res)=>{
 const [s,u]=await Promise.all([pool.query('SELECT * FROM squadron_settings WHERE id=1'),pool.query("SELECT id,full_name,callsign,game_nick,rank,role,wing,preferred_aircraft FROM users WHERE approved=true ORDER BY rank,callsign")]);
 res.json({settings:s.rows[0],pilots:u.rows});
});
app.patch('/api/admin/squadron', async(req,res)=>{
 if(!isAdmin(req.user.role)) return res.status(403).json({error:'Недостаточно прав'});
 const {name,logoUrl}=req.body || {};
 if(typeof name!=='string' || !name.trim()) return res.status(400).json({error:'Укажите название'});
 await pool.query('UPDATE squadron_settings SET squadron_name=$1,logo_url=$2,updated_at=now() WHERE id=1',[name.trim(),logoUrl || null]);
 await pool.query('INSERT INTO admin_log(actor_id,action,details) VALUES($1,$2,$3)',[req.user.id,'Изменены данные эскадрильи',{name:name.trim()}]);
 res.json({ok:true});
});
app.get('/api/articles',async(_req,res)=>{
 const r=await pool.query(`SELECT a.id,a.title,a.body,a.created_at,u.callsign,u.rank,u.full_name
 FROM articles a JOIN users u ON u.id=a.author_id ORDER BY a.created_at DESC`);
 res.json(r.rows);
});
app.post('/api/articles',async(req,res)=>{
 const {title,body}=req.body||{};
 if(!title?.trim()||!body?.trim()) return res.status(400).json({error:'Нужны заголовок и текст'});
 const r=await pool.query('INSERT INTO articles(author_id,title,body) VALUES($1,$2,$3) RETURNING *',[req.user.id,title.trim(),body.trim()]);
 res.status(201).json(r.rows[0]);
});
app.patch('/api/articles/:id',async(req,res)=>{
 const r=await pool.query('UPDATE articles SET title=$1,body=$2,updated_at=now() WHERE id=$3 AND (author_id=$4 OR $5) RETURNING *',[req.body.title,req.body.body,req.params.id,req.user.id,isAdmin(req.user.role)]);
 if(!r.rowCount) return res.status(404).json({error:'Публикация не найдена или нет прав'});
 res.json(r.rows[0]);
});
app.delete('/api/articles/:id',async(req,res)=>{
 const r=await pool.query('DELETE FROM articles WHERE id=$1 AND (author_id=$2 OR $3) RETURNING id',[req.params.id,req.user.id,isAdmin(req.user.role)]);
 if(!r.rowCount) return res.status(404).json({error:'Публикация не найдена или нет прав'});
 res.json({ok:true});
});

const port=process.env.API_PORT||3001;
app.listen(port,()=>console.log(`APS API listening on ${port}`));
