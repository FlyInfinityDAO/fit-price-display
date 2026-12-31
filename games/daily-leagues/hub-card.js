(() => {
  "use strict";
  if (!document.body.classList.contains("fi-games-hub")) return;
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
    const [title, description, action] = copy[language()];
    card.querySelector(".daily-leagues-hub-title").textContent = title;
    card.querySelector(".daily-leagues-hub-description").textContent = description;
    card.querySelector(".daily-leagues-hub-action span").textContent = action;
    card.dir = ["fa", "ar"].includes(language()) ? "rtl" : "ltr";
  }
  document.addEventListener("fi-language-updated", render);
  document.getElementById("languageSelect")?.addEventListener("change", render);
  render();
})();