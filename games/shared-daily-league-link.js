(() => {
  "use strict";
  const script = document.currentScript;
  const gameId = Number(new URL(script.src).searchParams.get("gameId"));
  const games = {
    1:{name:"Chess Arena",day:1,players:16,perMatch:2,payout:"70 / 30"},
    2:{name:"Backgammon",day:2,players:16,perMatch:2,payout:"70 / 30"},
    3:{name:"Hokm",day:3,players:32,perMatch:4,payout:"50 / 50"},
    4:{name:"Ludo",day:4,players:16,perMatch:4,payout:"70 / 30"},
    5:{name:"Snakes & Ladders",day:5,players:16,perMatch:2,payout:"70 / 30"},
    6:{name:"Eight Ball",day:6,players:16,perMatch:2,payout:"70 / 30"},
    7:{name:"Snooker",day:7,players:16,perMatch:2,payout:"70 / 30"}
  };
  const labels = {
    en:["Daily Leagues","Official daily tournament","Open the league centre","League format","Only official league matches qualify; practice and private rooms do not count.","Snooker is currently local practice only and is not yet eligible for an official online league match."],
    fa:["لیگ‌های روزانه","مسابقه رسمی روزانه","ورود به مرکز لیگ‌ها","ساختار لیگ","فقط مسابقات رسمی لیگ معتبرند؛ تمرین محلی و اتاق خصوصی محاسبه نمی‌شوند.","اسنوکر فعلاً فقط تمرین محلی است و تا اتصال سرویس آنلاین رسمی، وارد لیگ نمی‌شود."],
    ar:["الدوريات اليومية","البطولة اليومية الرسمية","افتح مركز الدوريات","نظام الدوري","تُحتسب مباريات الدوري الرسمية فقط؛ لا تُحتسب التدريبات والغرف الخاصة.","السنوكر متاح حالياً للتدريب المحلي فقط، ولم يصبح مؤهلاً لمباراة دوري رسمية عبر الإنترنت بعد."],
    tr:["Günlük Ligler","Resmî günlük turnuva","Lig merkezini aç","Lig formatı","Yalnızca resmî lig maçları sayılır; antrenman ve özel odalar sayılmaz.","Snooker şu anda yalnızca yerel antrenmandır; resmî çevrimiçi lig maçına henüz uygun değildir."],
    ru:["Ежедневные лиги","Официальный ежедневный турнир","Открыть центр лиг","Формат лиги","Учитываются только официальные матчи лиги; практика и приватные комнаты не засчитываются.","Снукер пока доступен только для локальной практики и не участвует в официальной онлайн-лиге."],
    zh:["每日联赛","官方每日赛事","打开联赛中心","联赛赛制","只有官方联赛比赛才计入；练习模式和私人房间不计入。","斯诺克目前仅支持本地练习，尚未接入官方在线联赛。"],
    es:["Ligas diarias","Torneo diario oficial","Abrir centro de ligas","Formato de liga","Solo cuentan las partidas oficiales de liga; la práctica y las salas privadas no cuentan.","El Snooker es actualmente solo para práctica local y aún no puede participar en una liga oficial en línea."],
    pt:["Ligas diárias","Torneio diário oficial","Abrir centro das ligas","Formato da liga","Só contam partidas oficiais da liga; treino e salas privadas não contam.","O Snooker está atualmente disponível apenas para treino local e ainda não está elegível para uma liga oficial online."]
  };
  const days = {
    en:["","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
    fa:["","دوشنبه","سه‌شنبه","چهارشنبه","پنج‌شنبه","جمعه","شنبه","یکشنبه"],
    ar:["","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"],
    tr:["","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"],
    ru:["","Понедельник","Вторник","Среда","Четверг","Пятница","Суббота","Воскресенье"],
    zh:["","星期一","星期二","星期三","星期四","星期五","星期六","星期日"],
    es:["","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"],
    pt:["","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado","Domingo"]
  };
  const cfg = games[gameId];
  if (!cfg) return;
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = "../shared-daily-league-link.css?v=daily-leagues-1";
  document.head.append(style);
  const card = document.createElement("section");
  card.className = "daily-league-game-shortcut";
  card.setAttribute("aria-label", "Daily Leagues");
  const lang = () => {
    const saved = localStorage.getItem("fit_lang") || localStorage.getItem("fi-game-language") || localStorage.getItem("fi-language") || "en";
    return labels[saved] ? saved : "en";
  };
  const title = document.createElement("h2");
  const eyebrow = document.createElement("div");
  eyebrow.className = "daily-league-game-eyebrow";
  const description = document.createElement("p");
  const link = document.createElement("a");
  link.className = "daily-league-game-link";
  link.href = "../daily-leagues/?gameId=" + gameId;
  function render() {
    const language = lang();
    const text = labels[language];
    title.textContent = text[0];
    eyebrow.textContent = text[1] + " · " + days[language][cfg.day];
    description.textContent = text[3] + ": " + cfg.players + (language === "fa" ? " بازیکن" : " players") + " · " + cfg.perMatch + (language === "fa" ? " نفر در هر مسابقه" : " per match") + " · " + cfg.payout + " · " + text[4] + (gameId === 7 ? " " + text[5] : "");
    link.textContent = text[2] + " →";
    card.dir = ["fa","ar"].includes(language) ? "rtl" : "ltr";
  }
  card.append(eyebrow,title,description,link);
  const hero = document.querySelector(".hero");
  if (hero) hero.after(card);
  document.addEventListener("fi-language-updated",render);
  document.getElementById("languageSelect")?.addEventListener("change",render);
  render();
})();