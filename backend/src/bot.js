import 'dotenv/config';
import { Telegraf } from 'telegraf';
const token=process.env.BOT_TOKEN;
if(!token){ console.error('BOT_TOKEN is not configured'); process.exit(1); }
const bot=new Telegraf(token);
bot.start(ctx=>{
 const url=process.env.WEBAPP_URL;
 if(url) return ctx.reply('Добро пожаловать в ВВС Сакартвело. Откройте приложение:',{reply_markup:{inline_keyboard:[[{text:'Открыть Mini App',web_app:{url}}]]}});
 return ctx.reply('Бот ВВС Сакартвело запущен. Сначала настройте WEBAPP_URL в .env.');
});
bot.command('app',ctx=>ctx.reply('Открыть приложение',{reply_markup:{inline_keyboard:[[{text:'Запустить',web_app:{url:process.env.WEBAPP_URL}}]]}}));
bot.launch().then(()=>console.log('APS bot started'));
process.once('SIGINT',()=>bot.stop('SIGINT'));
process.once('SIGTERM',()=>bot.stop('SIGTERM'));
