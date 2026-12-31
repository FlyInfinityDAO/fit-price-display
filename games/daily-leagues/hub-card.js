(() => {
  "use strict";
  if (!document.body.classList.contains("fi-games-hub")) return;
  const notice = {
    en: "Free practice and private games have no entry fee. Official daily leagues are separate and follow Network100 ownership, capacity and on-chain contract rules.",
    fa: "تمرین و بازی خصوصی رایگان است. لیگ‌های رسمی روزانه جداگانه و طبق مالکیت Network100، ظرفیت لازم و قوانین قرارداد آن‌چین اجرا می‌شوند.",
    ar: "التدريب والألعاب الخاصة مجانية. الدوريات اليومية الرسمية منفصلة وتخضع لملكية Network100 والسعة وقواعد العقد على السلسلة.",
    tr: "Antrenman ve özel oyunlar ücretsizdir. Resmî günlük ligler ayrıdır; Network100 sahipliği, kapasite ve zincir üstü sözleşme kurallarına tabidir.",
    ru: "Практика и частные игры бесплатны. Официальные ежедневные лиги проводятся отдельно по правилам Network100, вместимости и смарт-контракта.",
    zh: "练习和私人游戏免费。官方每日联赛单独运行，并遵循 Network100 所有权、人数要求及链上合约规则。",
    es: "La práctica y las partidas privadas son gratuitas. Las ligas diarias oficiales son independientes y siguen los requisitos de Network100, capacidad y contrato on-chain.",
    pt: "O treino e as partidas privadas são gratuitos. As ligas diárias oficiais são separadas e seguem os requisitos da Network100, capacidade e contrato on-chain."
  };
  const copy = {
    en: ["Daily Leagues", "Every day, two confirmed winners with USDT prizes of up to $300.", "Open Daily Leagues"],
    fa: ["لیگ‌های روزانه", "هر روز دو برنده قطعی با پاداش تتر تا سقف 300$", "ورود به لیگ‌های روزانه"],
    ar: ["الدوريات اليومية", "فائزان مؤكدان كل يوم مع جوائز USDT تصل إلى 300 دولار.", "افتح الدوريات اليومية"],
    tr: ["Günlük Ligler", "Her gün, 300$'a kadar USDT ödülüyle iki kesin kazanan.", "Günlük Ligleri Aç"],
    ru: ["Ежедневные лиги", "Каждый день — два подтверждённых победителя с призами USDT до 300 $.", "Открыть ежедневные лиги"],
    zh: ["每日联赛", "每天两位确定获奖者，USDT 奖励最高 300 美元。", "进入每日联赛"],
    es: ["Ligas diarias", "Cada día, dos ganadores confirmados con premios USDT de hasta 300 $.", "Abrir ligas diarias"],
    pt: ["Ligas diárias", "Todos os dias, dois vencedores confirmados com prémios USDT até 300 $.", "Abrir ligas diárias"]
  };
  let card;
  function language() {
    const saved = localStorage.getItem("fit_lang") || localStorage.getItem("fi-game-language") || localStorage.getItem("fi-language") || "en";
    return copy[saved] ? saved : "en";
  }
  function render() {
    if (!card) {
      card = document.createElement("section");
      card.className = "daily-leagues-hub-card";
      card.setAttribute("aria-label", "Daily Leagues");
      const icon = document.createElement("div");
      icon.className = "daily-leagues-hub-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "🏆";
      const text = document.createElement("div");
      text.className = "daily-leagues-hub-copy";
      const title = document.createElement("h2");
      title.className = "daily-leagues-hub-title";
      const description = document.createElement("p");
      description.className = "daily-leagues-hub-description";
      text.append(title, description);
      const link = document.createElement("a");
      link.className = "daily-leagues-hub-action";
      link.href = "./daily-leagues/";
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "→";
      link.append(document.createElement("span"), arrow);
      card.append(icon, text, link);
      const topbar = document.querySelector(".fi-games-hub .topbar");
      const hero = document.querySelector(".fi-games-hub .hero");
      if (topbar && hero) hero.before(card);
      else if (topbar) topbar.after(card);
    }
    const selectedLanguage = language();\n    const [title, description, action] = copy[selectedLanguage];\n    const noticeNode = document.querySelector(".hub-notice [data-i=\\"notice\\"]");\n    if (noticeNode) noticeNode.textContent = notice[selectedLanguage] || notice.en;
    card.querySelector(".daily-leagues-hub-title").textContent = title;
    card.querySelector(".daily-leagues-hub-description").textContent = description;
    card.querySelector(".daily-leagues-hub-action span").textContent = action;
    card.dir = ["fa", "ar"].includes(language()) ? "rtl" : "ltr";
  }
  document.addEventListener("fi-language-updated", render);
  document.getElementById("languageSelect")?.addEventListener("change", render);
  render();
})();