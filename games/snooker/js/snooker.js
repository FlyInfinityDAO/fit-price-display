import {
  createFrameState,simulateShot,applyShotOutcome,placeCueBall,canPlaceCueBall,
  COLOR_ORDER,COLOR_SPOTS,TABLE,BALL_RADIUS,BAULK_X,BAULK_Y,D_RADIUS
} from "./snooker-engine.js";
import {displayPointToTable,getCanvasDimensions} from "./snooker-view.js";
import {traceAimPaths} from "./snooker-aim.js";

const $=id=>document.getElementById(id);
const canvas=$("snookerTable"),ctx=canvas.getContext("2d");
const portraitQuery=window.matchMedia("(max-width: 600px)");
const colorHex={
  white:"#f8f8ed",red:"#b5232e",yellow:"#f4d43b",green:"#187c4a",
  brown:"#8b4e2e",blue:"#2f70c7",pink:"#e98aac",black:"#161616"
};
const messages={
  en:{
    dashboard:"Games",eyebrow:"FLY INFINITY GAME 07 · SUNDAY",title:"Snooker",
    subtitle:"A classic frame on rich green baize. Build your break, alternate reds and colours, then clear the table.",
    format:"15 reds · 6 colours · 2 players · Frame scoring",localMode:"LOCAL PRACTICE",frameOne:"Frame 1",
    modeNote:"Pass & play on one device. Each player takes turns at the same table.",
    newFrame:"New frame",backToGames:"Games hub",playerOne:"Player 1",playerTwo:"Player 2",
    atTable:"AT THE TABLE",waiting:"WAITING",greenBaize:"GREEN BAIZE TABLE",tapAim:"Tap the table to aim",
    guideLegend:"White: cue · Gold: object ball",currentTurn:"CURRENT TURN",ballOn:"BALL ON",
    shotPower:"SHOT POWER",chooseColour:"CHOOSE A COLOUR",yellow:"Yellow",green:"Green",brown:"Brown",
    blue:"Blue",pink:"Pink",black:"Black",red:"Red",shoot:"Shoot",placeCue:"Place cue ball in D",
    rulesNote:"Reds and colours alternate. Colours are re-spotted until the reds are gone; then clear yellow through black. Fouls award at least four points to the opponent.",
    scoringTitle:"BALL VALUES",scoringHeading:"Know your colours",frameFlow:"FRAME FLOW",howToPlay:"How a frame works",
    stepOne:"Pot a red, then choose a colour.",stepTwo:"A potted colour returns to its spot while reds remain.",
    stepThree:"After the final red and its colour, clear yellow, green, brown, blue, pink and black.",
    footer:"Local practice · No entry fee · No token transfers · No financial rewards",
    anyColour:"Colour of choice",nextBall:"Next ball: {ball}",playerTurn:"{player} to play.",
    aimAndShoot:"Aim at the table, set your power and shoot.",placeCueHint:"Cue ball in hand: place the white inside the D.",
    invalidCuePosition:"The cue ball must be placed inside the D, away from other balls.",
    foulMessage:"Foul · {points} penalty points to the opponent.",scoreMessage:"Break +{points}. Keep your turn.",
    missMessage:"No ball potted. The turn passes to the opponent.",frameWon:"{player} wins the frame!",
    frameDraw:"The frame is tied.",resetConfirm:"Start a new frame and clear the current scores?",
    frameStarted:"New frame ready. Player 1 breaks.",breakShot:"Opening break · Reds are on.",
    gameOver:"FRAME COMPLETE",colorChoiceNeeded:"Choose the colour you intend to play first."
  },
  fa:{
    dashboard:"بازی‌ها",eyebrow:"بازی شماره ۷ فلای اینفینیتی · یکشنبه",title:"اسنوکر",
    subtitle:"یک فریم کلاسیک روی پارچهٔ سبز مخملی؛ توپ‌های قرمز و رنگی را به نوبت وارد پاکت کن و در پایان میز را پاک‌سازی کن.",
    format:"۱۵ توپ قرمز · ۶ توپ رنگی · دو بازیکن · امتیازدهی فریم",localMode:"تمرین دونفره محلی",frameOne:"فریم ۱",
    modeNote:"دو بازیکن روی یک دستگاه نوبتی بازی می‌کنند.",newFrame:"فریم جدید",backToGames:"فهرست بازی‌ها",
    playerOne:"بازیکن ۱",playerTwo:"بازیکن ۲",atTable:"نوبت بازی",waiting:"در انتظار",
    greenBaize:"میز پارچه سبز",tapAim:"برای نشانه‌گیری روی میز ضربه بزن",
    guideLegend:"سفید: توپ سفید · طلایی: مسیر توپ هدف",currentTurn:"نوبت فعلی",ballOn:"توپ مجاز",
    shotPower:"قدرت ضربه",chooseColour:"انتخاب توپ رنگی",yellow:"زرد",green:"سبز",brown:"قهوه‌ای",
    blue:"آبی",pink:"صورتی",black:"مشکی",red:"قرمز",shoot:"ضربه",placeCue:"قرار دادن توپ سفید داخل D",
    rulesNote:"توپ‌های قرمز و رنگی به نوبت بازی می‌شوند. تا وقتی قرمز باقی مانده، توپ رنگی واردشده به نقطه خود بازمی‌گردد؛ سپس توپ‌ها از زرد تا مشکی پاک‌سازی می‌شوند. خطا حداقل ۴ امتیاز به حریف می‌دهد.",
    scoringTitle:"ارزش توپ‌ها",scoringHeading:"امتیاز هر رنگ",frameFlow:"روند فریم",howToPlay:"روش بازی",
    stepOne:"ابتدا یک توپ قرمز وارد پاکت کن، سپس یک توپ رنگی انتخاب کن.",
    stepTwo:"تا وقتی توپ قرمز باقی مانده، توپ رنگی واردشده دوباره روی نقطه خود قرار می‌گیرد.",
    stepThree:"پس از آخرین قرمز و توپ رنگی نوبتش، توپ‌ها را به ترتیب زرد، سبز، قهوه‌ای، آبی، صورتی و مشکی وارد پاکت کن.",
    footer:"تمرین محلی · بدون هزینه ورود · بدون انتقال توکن · بدون پاداش مالی",
    anyColour:"یک توپ رنگی دلخواه",nextBall:"توپ مجاز بعدی: {ball}",playerTurn:"نوبت {player} است.",
    aimAndShoot:"جهت را روی میز مشخص کن، قدرت را تنظیم کن و ضربه بزن.",
    placeCueHint:"توپ سفید در دست است؛ آن را داخل محدوده D قرار بده.",
    invalidCuePosition:"توپ سفید باید داخل D و دور از توپ‌های دیگر قرار بگیرد.",
    foulMessage:"خطا · {points} امتیاز جریمه برای حریف.",scoreMessage:"{points}+ امتیاز؛ نوبتت ادامه دارد.",
    missMessage:"توپی وارد پاکت نشد؛ نوبت به حریف رسید.",frameWon:"{player} برنده فریم شد!",
    frameDraw:"امتیاز فریم مساوی شد.",resetConfirm:"فریم جدید آغاز شود و امتیازهای فعلی پاک شوند؟",
    frameStarted:"فریم جدید آماده است. بازیکن اول شروع می‌کند.",breakShot:"ضربه شروع · توپ قرمز توپ مجاز است.",
    gameOver:"پایان فریم",colorChoiceNeeded:"رنگی را که قصد داری ابتدا به آن ضربه بزنی انتخاب کن."
  },
  ar:{
    dashboard:"الألعاب",eyebrow:"لعبة فلاي إنفينيتي 07 · الأحد",title:"السنوكر",
    subtitle:"إطار كلاسيكي على قماش أخضر. أدخل الكرات الحمراء والألوان بالتناوب ثم نظّف الطاولة.",
    format:"15 حمراء · 6 ألوان · لاعبان · نقاط الإطار",localMode:"تدريب محلي",frameOne:"الإطار 1",
    modeNote:"لاعبان يتناوبان اللعب على الجهاز نفسه.",newFrame:"إطار جديد",backToGames:"قائمة الألعاب",
    playerOne:"اللاعب 1",playerTwo:"اللاعب 2",atTable:"دوره الآن",waiting:"منتظر",
    greenBaize:"طاولة خضراء",tapAim:"اضغط على الطاولة للتصويب",guideLegend:"الأبيض: كرة اللعب · الذهبي: مسار الكرة",
    currentTurn:"الدور الحالي",ballOn:"الكرة المطلوبة",shotPower:"قوة التسديدة",chooseColour:"اختر لوناً",
    yellow:"أصفر",green:"أخضر",brown:"بني",blue:"أزرق",pink:"وردي",black:"أسود",red:"أحمر",
    shoot:"سدد",placeCue:"ضع الكرة البيضاء داخل D",
    rulesNote:"تُلعَب الحمراء والألوان بالتناوب. تُعاد الألوان إلى مواقعها ما دامت هناك كرات حمراء؛ ثم تُزال الألوان من الأصفر إلى الأسود. يمنح الخطأ الخصم أربع نقاط على الأقل.",
    scoringTitle:"قيم الكرات",scoringHeading:"نقاط الألوان",frameFlow:"تسلسل الإطار",howToPlay:"طريقة اللعب",
    stepOne:"أدخل كرة حمراء ثم اختر كرة ملونة.",stepTwo:"تُعاد الكرة الملونة إلى موضعها ما دامت الحمراء موجودة.",
    stepThree:"بعد آخر حمراء ولونها، أزل الأصفر ثم الأخضر والبني والأزرق والوردي والأسود.",
    footer:"تدريب محلي · بلا رسوم دخول · بلا تحويل رموز · بلا مكافآت مالية",
    anyColour:"أي لون تختاره",nextBall:"الكرة المطلوبة: {ball}",playerTurn:"دور {player}.",
    aimAndShoot:"حدد الاتجاه واضبط القوة ثم سدد.",placeCueHint:"الكرة البيضاء باليد: ضعها داخل منطقة D.",
    invalidCuePosition:"يجب وضع الكرة البيضاء داخل D وبعيداً عن الكرات الأخرى.",
    foulMessage:"خطأ · {points} نقاط جزائية للخصم.",scoreMessage:"+{points} نقطة. استمر في دورك.",
    missMessage:"لم تدخل أي كرة. انتقل الدور إلى الخصم.",frameWon:"{player} فاز بالإطار!",
    frameDraw:"الإطار متعادل.",resetConfirm:"هل تريد بدء إطار جديد ومسح النتيجة الحالية؟",
    frameStarted:"الإطار الجديد جاهز. اللاعب الأول يبدأ.",breakShot:"ضربة البداية · الكرة الحمراء مطلوبة.",
    gameOver:"انتهى الإطار",colorChoiceNeeded:"اختر اللون الذي تريد لعبه أولاً."
  },
  tr:{
    dashboard:"Oyunlar",eyebrow:"FLY INFINITY OYUN 07 · PAZAR",title:"Snooker",
    subtitle:"Yeşil çuha üzerinde klasik bir frame. Kırmızı ve renkli topları sırayla sok, sonra masayı temizle.",
    format:"15 kırmızı · 6 renkli · 2 oyuncu · Frame puanı",localMode:"YEREL ANTRENMAN",frameOne:"Frame 1",
    modeNote:"İki oyuncu aynı cihazda sırayla oynar.",newFrame:"Yeni frame",backToGames:"Oyun merkezi",
    playerOne:"Oyuncu 1",playerTwo:"Oyuncu 2",atTable:"SIRA ONDA",waiting:"BEKLİYOR",
    greenBaize:"YEŞİL ÇUHA MASA",tapAim:"Nişan almak için masaya dokun",
    guideLegend:"Beyaz: isteka topu · Altın: hedef top yolu",currentTurn:"ŞİMDİKİ SIRA",ballOn:"HEDEF TOP",
    shotPower:"VURUŞ GÜCÜ",chooseColour:"BİR RENK SEÇ",yellow:"Sarı",green:"Yeşil",brown:"Kahverengi",
    blue:"Mavi",pink:"Pembe",black:"Siyah",red:"Kırmızı",shoot:"Vur",placeCue:"Beyaz topu D içine yerleştir",
    rulesNote:"Kırmızılar ve renkli toplar sırayla oynanır. Kırmızılar bitene kadar renkli toplar noktalarına geri konur; sonra sarıdan siyaha temizlenir. Faul rakibe en az dört puan kazandırır.",
    scoringTitle:"TOP DEĞERLERİ",scoringHeading:"Renkleri tanı",frameFlow:"FRAME AKIŞI",howToPlay:"Nasıl oynanır",
    stepOne:"Önce bir kırmızı top sok, ardından bir renk seç.",stepTwo:"Kırmızılar dururken sokulan renkli top tekrar noktasına konur.",
    stepThree:"Son kırmızı ve ardından gelen renkten sonra sarı, yeşil, kahverengi, mavi, pembe ve siyahı sırayla sok.",
    footer:"Yerel antrenman · Giriş ücreti yok · Token transferi yok · Finansal ödül yok",
    anyColour:"İstediğin renk",nextBall:"Sıradaki hedef: {ball}",playerTurn:"{player} oynuyor.",
    aimAndShoot:"Masada nişan al, gücü ayarla ve vur.",placeCueHint:"Beyaz top elde: topu D alanına yerleştir.",
    invalidCuePosition:"Beyaz top D içinde ve diğer toplardan uzakta olmalı.",
    foulMessage:"Faul · Rakibe {points} ceza puanı.",scoreMessage:"+{points} puan. Sıra sende.",
    missMessage:"Top sokulmadı. Sıra rakibe geçti.",frameWon:"{player} frame'i kazandı!",
    frameDraw:"Frame berabere.",resetConfirm:"Yeni frame başlatılsın ve mevcut skor silinsin mi?",
    frameStarted:"Yeni frame hazır. İlk oyuncu başlar.",breakShot:"Açılış vuruşu · Hedef kırmızı.",
    gameOver:"FRAME TAMAMLANDI",colorChoiceNeeded:"Önce oynamak istediğin rengi seç."
  },
  ru:{
    dashboard:"Игры",eyebrow:"ИГРА FLY INFINITY 07 · ВОСКРЕСЕНЬЕ",title:"Снукер",
    subtitle:"Классический фрейм на зелёном сукне. Чередуйте красные и цветные шары, затем очистите стол.",
    format:"15 красных · 6 цветных · 2 игрока · Счёт фрейма",localMode:"ЛОКАЛЬНАЯ ТРЕНИРОВКА",frameOne:"Фрейм 1",
    modeNote:"Два игрока по очереди играют на одном устройстве.",newFrame:"Новый фрейм",backToGames:"К играм",
    playerOne:"Игрок 1",playerTwo:"Игрок 2",atTable:"У СТОЛА",waiting:"ОЖИДАЕТ",
    greenBaize:"ЗЕЛЁНОЕ СУКНО",tapAim:"Нажмите на стол, чтобы прицелиться",
    guideLegend:"Белый: биток · Золотой: путь прицельного шара",currentTurn:"ТЕКУЩИЙ ХОД",ballOn:"ШАР НА ОЧЕРЕДИ",
    shotPower:"СИЛА УДАРА",chooseColour:"ВЫБЕРИТЕ ЦВЕТ",yellow:"Жёлтый",green:"Зелёный",brown:"Коричневый",
    blue:"Синий",pink:"Розовый",black:"Чёрный",red:"Красный",shoot:"Удар",placeCue:"Поставить биток в D",
    rulesNote:"Красные и цветные шары чередуются. Цветные возвращаются на свои отметки, пока на столе есть красные; затем шары забиваются от жёлтого до чёрного. Фол приносит сопернику минимум четыре очка.",
    scoringTitle:"СТОИМОСТЬ ШАРОВ",scoringHeading:"Очки за цвета",frameFlow:"ХОД ФРЕЙМА",howToPlay:"Как играть",
    stepOne:"Забейте красный шар, затем выберите цветной.",stepTwo:"Цветной шар возвращается на отметку, пока остаются красные.",
    stepThree:"После последнего красного и следующего цветного забивайте жёлтый, зелёный, коричневый, синий, розовый и чёрный.",
    footer:"Локальная тренировка · Без взносов · Без переводов токенов · Без финансовых наград",
    anyColour:"Любой цвет на выбор",nextBall:"Следующий шар: {ball}",playerTurn:"Ход игрока {player}.",
    aimAndShoot:"Прицельтесь, задайте силу и ударьте.",placeCueHint:"Биток в руке: установите его в зоне D.",
    invalidCuePosition:"Биток должен находиться в зоне D и не касаться других шаров.",
    foulMessage:"Фол · Соперник получает {points} штрафных очков.",scoreMessage:"+{points} очков. Продолжайте серию.",
    missMessage:"Шар не забит. Ход переходит сопернику.",frameWon:"Игрок {player} выиграл фрейм!",
    frameDraw:"Ничья во фрейме.",resetConfirm:"Начать новый фрейм и сбросить текущий счёт?",
    frameStarted:"Новый фрейм готов. Начинает игрок 1.",breakShot:"Начальный удар · На очереди красный.",
    gameOver:"ФРЕЙМ ЗАВЕРШЁН",colorChoiceNeeded:"Выберите цвет, по которому хотите ударить первым."
  },
  zh:{
    dashboard:"游戏",eyebrow:"FLY INFINITY 游戏 07 · 星期日",title:"斯诺克",
    subtitle:"在经典绿色台呢球桌上进行一局斯诺克。红球和彩球交替击打，最后按顺序清台。",
    format:"15 个红球 · 6 个彩球 · 双人 · 局分",localMode:"本地练习",frameOne:"第 1 局",
    modeNote:"两名玩家在同一设备上轮流进行。",newFrame:"新的一局",backToGames:"游戏大厅",
    playerOne:"玩家 1",playerTwo:"玩家 2",atTable:"正在击球",waiting:"等待中",
    greenBaize:"绿色台呢球桌",tapAim:"点击球桌进行瞄准",guideLegend:"白色：母球 · 金色：目标球路线",
    currentTurn:"当前回合",ballOn:"当前目标球",shotPower:"击球力度",chooseColour:"选择一个彩球",
    yellow:"黄球",green:"绿球",brown:"棕球",blue:"蓝球",pink:"粉球",black:"黑球",red:"红球",
    shoot:"击球",placeCue:"将母球放入 D 区",
    rulesNote:"红球和彩球交替击打。红球未清空前，打进的彩球会放回原点；随后按黄、绿、棕、蓝、粉、黑的顺序清台。犯规至少给对手 4 分。",
    scoringTitle:"球的分值",scoringHeading:"彩球分数",frameFlow:"一局流程",howToPlay:"玩法说明",
    stepOne:"先打进一颗红球，再选择一颗彩球。",stepTwo:"只要还有红球，打进的彩球就会放回原点。",
    stepThree:"最后一颗红球及其后续彩球完成后，按黄、绿、棕、蓝、粉、黑顺序清台。",
    footer:"本地练习 · 免费进入 · 无代币转账 · 无金融奖励",
    anyColour:"任意彩球",nextBall:"下一个目标：{ball}",playerTurn:"轮到 {player}。",
    aimAndShoot:"瞄准、调整力度，然后击球。",placeCueHint:"母球在手：请将白球放在 D 区内。",
    invalidCuePosition:"母球必须放在 D 区内并避开其他球。",
    foulMessage:"犯规 · 对手获得 {points} 分罚分。",scoreMessage:"+{points} 分。继续击球。",
    missMessage:"没有球入袋，轮到对手。",frameWon:"{player} 赢得本局！",
    frameDraw:"本局平分。",resetConfirm:"开始新的一局并清除当前比分？",
    frameStarted:"新的一局准备就绪。玩家 1 开球。",breakShot:"开球 · 目标为红球。",
    gameOver:"本局结束",colorChoiceNeeded:"请选择你准备先击打的彩球。"
  },
  es:{
    dashboard:"Juegos",eyebrow:"JUEGO FLY INFINITY 07 · DOMINGO",title:"Snooker",
    subtitle:"Un frame clásico sobre paño verde. Alterna rojas y colores y termina despejando la mesa.",
    format:"15 rojas · 6 colores · 2 jugadores · Puntuación por frame",localMode:"PRÁCTICA LOCAL",frameOne:"Frame 1",
    modeNote:"Dos jugadores se turnan en el mismo dispositivo.",newFrame:"Nuevo frame",backToGames:"Centro de juegos",
    playerOne:"Jugador 1",playerTwo:"Jugador 2",atTable:"EN LA MESA",waiting:"ESPERANDO",
    greenBaize:"MESA DE PAÑO VERDE",tapAim:"Toca la mesa para apuntar",
    guideLegend:"Blanca: bola de taco · Dorado: trayectoria objetivo",currentTurn:"TURNO ACTUAL",ballOn:"BOLA EN JUEGO",
    shotPower:"POTENCIA DEL GOLPE",chooseColour:"ELIGE UN COLOR",yellow:"Amarilla",green:"Verde",
    brown:"Marrón",blue:"Azul",pink:"Rosa",black:"Negra",red:"Roja",shoot:"Golpear",placeCue:"Colocar la blanca en la D",
    rulesNote:"Las rojas y los colores se alternan. Los colores vuelven a su punto mientras queden rojas; después se despeja de amarilla a negra. Las faltas conceden al menos cuatro puntos al rival.",
    scoringTitle:"VALOR DE LAS BOLAS",scoringHeading:"Puntos por color",frameFlow:"FLUJO DEL FRAME",howToPlay:"Cómo jugar",
    stepOne:"Mete una roja y después elige un color.",stepTwo:"Un color embocado vuelve a su punto mientras queden rojas.",
    stepThree:"Tras la última roja y su color, despeja amarilla, verde, marrón, azul, rosa y negra.",
    footer:"Práctica local · Sin cuota de entrada · Sin transferencias · Sin premios financieros",
    anyColour:"Cualquier color",nextBall:"Siguiente bola: {ball}",playerTurn:"Turno de {player}.",
    aimAndShoot:"Apunta, ajusta la potencia y golpea.",placeCueHint:"Blanca en mano: colócala dentro de la D.",
    invalidCuePosition:"La blanca debe colocarse dentro de la D y lejos de las demás bolas.",
    foulMessage:"Falta · {points} puntos de penalización para el rival.",scoreMessage:"+{points} puntos. Continúa tu turno.",
    missMessage:"No se embocó ninguna bola. Turno del rival.",frameWon:"¡{player} gana el frame!",
    frameDraw:"El frame termina empatado.",resetConfirm:"¿Iniciar un frame nuevo y borrar el marcador actual?",
    frameStarted:"Nuevo frame listo. Empieza el jugador 1.",breakShot:"Salida · La roja es la bola objetivo.",
    gameOver:"FRAME TERMINADO",colorChoiceNeeded:"Elige el color que quieres jugar primero."
  },
  pt:{
    dashboard:"Jogos",eyebrow:"JOGO FLY INFINITY 07 · DOMINGO",title:"Snooker",
    subtitle:"Um frame clássico sobre pano verde. Alterne vermelhas e cores e termine limpando a mesa.",
    format:"15 vermelhas · 6 cores · 2 jogadores · Pontuação por frame",localMode:"TREINO LOCAL",frameOne:"Frame 1",
    modeNote:"Dois jogadores alternam as jogadas no mesmo dispositivo.",newFrame:"Novo frame",backToGames:"Central de jogos",
    playerOne:"Jogador 1",playerTwo:"Jogador 2",atTable:"NA MESA",waiting:"AGUARDANDO",
    greenBaize:"MESA DE PANO VERDE",tapAim:"Toque na mesa para mirar",
    guideLegend:"Branca: bola de tacada · Dourado: caminho da bola alvo",currentTurn:"VEZ ATUAL",ballOn:"BOLA DA VEZ",
    shotPower:"FORÇA DA TACADA",chooseColour:"ESCOLHA UMA COR",yellow:"Amarela",green:"Verde",brown:"Marrom",
    blue:"Azul",pink:"Rosa",black:"Preta",red:"Vermelha",shoot:"Tacada",placeCue:"Colocar branca dentro do D",
    rulesNote:"Vermelhas e cores são alternadas. As cores voltam aos seus pontos enquanto houver vermelhas; depois, limpe da amarela até a preta. Faltas dão pelo menos quatro pontos ao adversário.",
    scoringTitle:"VALOR DAS BOLAS",scoringHeading:"Pontos por cor",frameFlow:"FLUXO DO FRAME",howToPlay:"Como jogar",
    stepOne:"Encaçape uma vermelha e depois escolha uma cor.",stepTwo:"A cor encaçapada volta ao seu ponto enquanto restarem vermelhas.",
    stepThree:"Depois da última vermelha e da cor seguinte, limpe amarela, verde, marrom, azul, rosa e preta.",
    footer:"Treino local · Sem taxa de entrada · Sem transferências · Sem recompensas financeiras",
    anyColour:"Qualquer cor",nextBall:"Próxima bola: {ball}",playerTurn:"Vez de {player}.",
    aimAndShoot:"Mire, ajuste a força e faça a tacada.",placeCueHint:"Branca na mão: coloque-a dentro do D.",
    invalidCuePosition:"A branca deve ficar dentro do D e longe das outras bolas.",
    foulMessage:"Falta · {points} pontos de penalidade para o adversário.",scoreMessage:"+{points} pontos. Continue sua vez.",
    missMessage:"Nenhuma bola foi encaçapada. Vez do adversário.",frameWon:"{player} venceu o frame!",
    frameDraw:"O frame terminou empatado.",resetConfirm:"Iniciar um novo frame e apagar o placar atual?",
    frameStarted:"Novo frame pronto. O jogador 1 começa.",breakShot:"Abertura · A vermelha é a bola da vez.",
    gameOver:"FRAME CONCLUÍDO",colorChoiceNeeded:"Escolha a cor que deseja jogar primeiro."
  }
};

let activeLang="en",gameState=createFrameState(1),visualBalls=null,pointer=null;
let aimAngle=0,animating=false,frameCounter=1;

function t(key,vars={}){
  let value=messages[activeLang]?.[key]??messages.en[key]??key;
  for(const [name,replacement] of Object.entries(vars))
    value=value.replace("{"+name+"}",String(replacement));
  return value;
}
function applyLanguage(language){
  activeLang=Object.prototype.hasOwnProperty.call(messages,language)?language:"en";
  document.documentElement.lang=activeLang;
  document.documentElement.dir=["fa","ar"].includes(activeLang)?"rtl":"ltr";
  document.querySelectorAll("[data-i]").forEach(node=>{
    const key=node.getAttribute("data-i");
    if(messages[activeLang][key])node.textContent=messages[activeLang][key];
  });
  document.title="Fly Infinity "+t("title");
  refreshGameUI();
}
function detectLanguage(){
  try{
    const saved=localStorage.getItem("fit_lang")||
      localStorage.getItem("fi-game-language")||localStorage.getItem("fi-language")||"en";
    applyLanguage(saved);
  }catch{applyLanguage("en");}
}
document.addEventListener("fi-language-updated",event=>
  applyLanguage(event.detail?.lang||$("languageSelect")?.value||"en"));
$("languageSelect")?.addEventListener("change",event=>applyLanguage(event.target.value));

function getOnLabel(state=gameState){
  if(state.nextOn==="red")return t("red");
  if(state.nextOn==="color")return t("anyColour");
  return t(state.nextOn);
}
function getPlayerName(index){return index===0?t("playerOne"):t("playerTwo");}
function setMessage(message){$("gameMessageText").textContent=message;}

function refreshGameUI(){
  if(!gameState)return;
  $("frameTitle").textContent=t("frameOne").replace(/\d+/,String(gameState.frameNumber));
  $("score0").textContent=String(gameState.scores[0]);
  $("score1").textContent=String(gameState.scores[1]);
  $("playerCard0").classList.toggle("active",gameState.turn===0&&gameState.status==="active");
  $("playerCard1").classList.toggle("active",gameState.turn===1&&gameState.status==="active");
  $("playerTag0").textContent=gameState.turn===0&&gameState.status==="active"?t("atTable"):t("waiting");
  $("playerTag1").textContent=gameState.turn===1&&gameState.status==="active"?t("atTable"):t("waiting");
  $("turnText").textContent=gameState.status==="finished"?t("gameOver"):getPlayerName(gameState.turn);
  $("ballOnValue").textContent=getOnLabel();
  $("colourChoiceLabel").hidden=gameState.nextOn!=="color";
  $("colourChoice").hidden=gameState.nextOn!=="color";
  $("shootBtn").disabled=gameState.status!=="active"||gameState.ballInHand||animating;
  $("shootBtn").hidden=gameState.ballInHand||gameState.status==="finished";
  $("placeCueBtn").hidden=!gameState.ballInHand;
  $("placeCueBtn").disabled=!gameState.ballInHand||animating;
  $("turnDot").style.background=gameState.turn===0?"#f4d21f":"#57a9ef";

  if(gameState.status==="finished"){
    const winner=gameState.winner===null?null:getPlayerName(gameState.winner);
    setMessage(winner?t("frameWon",{player:winner}):t("frameDraw"));
    $("frameTitle").textContent=t("gameOver");
  }else if(gameState.ballInHand)setMessage(t("placeCueHint"));
  else if(gameState.moveNumber===0)setMessage(t("breakShot"));
  else setMessage(t("playerTurn",{player:getPlayerName(gameState.turn)})+" "+t("nextBall",{ball:getOnLabel()}));
  drawTable();
}

function drawRoundedRect(x,y,width,height,radius){
  ctx.beginPath();ctx.roundRect(x,y,width,height,radius);
}
function drawGuideSegments(segments,color,width=2){
  if(!Array.isArray(segments)||!segments.length)return;
  ctx.save();ctx.setLineDash([10,7]);ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
  for(const segment of segments){ctx.moveTo(segment.from.x,segment.from.y);ctx.lineTo(segment.to.x,segment.to.y);}
  ctx.stroke();ctx.restore();
}
function drawBall(ball){
  if(ball.potted)return;
  const radius=BALL_RADIUS,color=colorHex[ball.color]||"#f8f8ed";
  ctx.save();ctx.shadowColor="rgba(0,0,0,.62)";ctx.shadowBlur=7;ctx.shadowOffsetY=3;
  const gradient=ctx.createRadialGradient(ball.x-3.5,ball.y-4,1,ball.x,ball.y,radius+1);
  gradient.addColorStop(0,"#ffffff");gradient.addColorStop(.24,color);
  gradient.addColorStop(1,ball.color==="white"?"#d9ded5":"#111510");
  ctx.beginPath();ctx.arc(ball.x,ball.y,radius,0,Math.PI*2);ctx.fillStyle=gradient;ctx.fill();
  ctx.shadowColor="transparent";
  if(ball.type==="cue"){
    ctx.beginPath();ctx.arc(ball.x-3,ball.y-3,1.8,0,Math.PI*2);
    ctx.fillStyle="rgba(255,255,255,.82)";ctx.fill();
  }
  ctx.restore();
}

function drawTable(){
  const portrait=canvas.height>canvas.width;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  if(portrait)ctx.setTransform(0,1,-1,0,500,0);

  const wood=ctx.createLinearGradient(0,0,1000,500);
  wood.addColorStop(0,"#875b34");wood.addColorStop(.22,"#422918");
  wood.addColorStop(.52,"#1c120b");wood.addColorStop(.82,"#6a4323");wood.addColorStop(1,"#26180e");
  drawRoundedRect(10,10,980,480,28);ctx.fillStyle=wood;ctx.fill();
  ctx.strokeStyle="rgba(235,197,126,.62)";ctx.lineWidth=3;ctx.stroke();

  const cushion=ctx.createLinearGradient(0,38,0,462);
  cushion.addColorStop(0,"#153d2a");cushion.addColorStop(.5,"#061d13");cushion.addColorStop(1,"#24573a");
  drawRoundedRect(37,37,926,426,20);ctx.fillStyle=cushion;ctx.fill();

  const felt=ctx.createRadialGradient(440,190,25,500,250,660);
  felt.addColorStop(0,"#147347");felt.addColorStop(.48,"#0b5b39");felt.addColorStop(1,"#063b27");
  drawRoundedRect(70,70,860,360,12);ctx.fillStyle=felt;ctx.fill();

  ctx.save();drawRoundedRect(70,70,860,360,12);ctx.clip();
  for(let i=0;i<145;i+=1){
    const y=74+((i*43)%350),x=74+((i*137)%850);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+25+(i%19),y+((i%3)-1)*1.1);
    ctx.strokeStyle=i%2?"rgba(196,240,190,.035)":"rgba(0,13,7,.055)";
    ctx.lineWidth=i%4===0?1.3:.7;ctx.stroke();
  }
  const shade=ctx.createLinearGradient(0,70,0,430);
  shade.addColorStop(0,"rgba(0,0,0,.14)");shade.addColorStop(.22,"rgba(0,0,0,0)");
  shade.addColorStop(.8,"rgba(0,0,0,0)");shade.addColorStop(1,"rgba(0,0,0,.17)");
  ctx.fillStyle=shade;ctx.fillRect(70,70,860,360);ctx.restore();

  // Baulk line and the D in the traditional end-of-table area.
  ctx.save();ctx.strokeStyle="rgba(226,241,207,.48)";ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(BAULK_X,82);ctx.lineTo(BAULK_X,418);ctx.stroke();
  ctx.beginPath();ctx.arc(BAULK_X,BAULK_Y,D_RADIUS,Math.PI/2,Math.PI*1.5);ctx.stroke();ctx.restore();

  ctx.save();ctx.fillStyle="rgba(239,246,219,.28)";
  for(const spot of Object.values(COLOR_SPOTS)){
    ctx.beginPath();ctx.arc(spot.x,spot.y,2.1,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();

  const pockets=[[78,78],[500,78],[922,78],[78,422],[500,422],[922,422]];
  for(const [x,y] of pockets){
    ctx.save();ctx.shadowColor="rgba(0,0,0,.8)";ctx.shadowBlur=8;
    ctx.beginPath();ctx.arc(x,y,22,0,Math.PI*2);ctx.fillStyle="#020604";ctx.fill();
    ctx.shadowBlur=0;ctx.beginPath();ctx.arc(x,y,18,0,Math.PI*2);
    ctx.strokeStyle="rgba(185,146,91,.38)";ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }

  const balls=visualBalls||gameState?.balls||[];
  const cue=balls.find(ball=>ball.id==="cue"&&!ball.potted);
  if(cue&&gameState?.status==="active"&&!gameState.ballInHand&&!animating){
    const guides=traceAimPaths({balls},aimAngle);
    drawGuideSegments(guides.primary,"rgba(255,255,235,.78)",2.2);
    drawGuideSegments(guides.objectBall,"rgba(255,211,125,.92)",2.2);
    drawGuideSegments(guides.cueBall,"rgba(157,222,230,.86)",2);
    ctx.save();
    const stickX=cue.x-Math.cos(aimAngle)*78,stickY=cue.y-Math.sin(aimAngle)*78;
    ctx.lineCap="round";ctx.strokeStyle="#9c6a3b";ctx.lineWidth=5;
    ctx.beginPath();ctx.moveTo(stickX,stickY);
    ctx.lineTo(cue.x-Math.cos(aimAngle)*17,cue.y-Math.sin(aimAngle)*17);ctx.stroke();
    ctx.strokeStyle="#e7d4a9";ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(cue.x-Math.cos(aimAngle)*22,cue.y-Math.sin(aimAngle)*22);
    ctx.lineTo(cue.x-Math.cos(aimAngle)*15,cue.y-Math.sin(aimAngle)*15);ctx.stroke();ctx.restore();
  }
  balls.forEach(drawBall);

  if(gameState?.ballInHand&&pointer){
    const previewOk=canPlaceCueBall(gameState,pointer.x,pointer.y);
    ctx.save();ctx.globalAlpha=.72;
    const ghost=ctx.createRadialGradient(pointer.x-4,pointer.y-5,1,pointer.x,pointer.y,12);
    ghost.addColorStop(0,"#fff");ghost.addColorStop(1,"#c7d1c5");
    ctx.beginPath();ctx.arc(pointer.x,pointer.y,10,0,Math.PI*2);ctx.fillStyle=ghost;ctx.fill();
    ctx.globalAlpha=1;ctx.beginPath();ctx.arc(pointer.x,pointer.y,15,0,Math.PI*2);
    ctx.strokeStyle=previewOk?"rgba(180,245,170,.95)":"rgba(255,130,120,.95)";
    ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.stroke();ctx.restore();
  }
}

function mapPoint(event){
  const bounds=canvas.getBoundingClientRect();
  const x=(event.clientX-bounds.left)*(canvas.width/bounds.width);
  const y=(event.clientY-bounds.top)*(canvas.height/bounds.height);
  return displayPointToTable(x,y,canvas.height>canvas.width);
}
canvas.addEventListener("pointermove",event=>{pointer=mapPoint(event);if(gameState?.ballInHand)drawTable();});
canvas.addEventListener("pointerup",event=>{
  if(!gameState||gameState.status!=="active"||animating)return;
  const point=mapPoint(event);
  if(gameState.ballInHand){
    const result=placeCueBall(gameState,point.x,point.y);
    if(!result.ok){setMessage(t("invalidCuePosition"));return;}
    gameState=result.state;pointer=null;setMessage(t("aimAndShoot"));refreshGameUI();return;
  }
  const cue=gameState.balls.find(ball=>ball.id==="cue"&&!ball.potted);
  if(!cue)return;
  aimAngle=Math.atan2(point.y-cue.y,point.x-cue.x);drawTable();setMessage(t("aimAndShoot"));
});
$("powerRange").addEventListener("input",event=>$("powerValue").textContent=event.target.value+"%");

function animateFrames(frames){
  if(!Array.isArray(frames)||frames.length<2)return Promise.resolve();
  animating=true;$("shootBtn").disabled=true;
  return new Promise(resolve=>{
    let index=0,last=0;
    const frame=timestamp=>{
      if(!last||timestamp-last>=20){visualBalls=frames[index];drawTable();index+=1;last=timestamp;}
      if(index<frames.length)requestAnimationFrame(frame);
      else{visualBalls=null;animating=false;resolve();}
    };
    requestAnimationFrame(frame);
  });
}
async function shoot(){
  if(!gameState||gameState.status!=="active"||gameState.ballInHand||animating)return;
  const nominatedColor=$("colourChoice").value;
  if(gameState.nextOn==="color"&&!COLOR_ORDER.includes(nominatedColor)){
    setMessage(t("colorChoiceNeeded"));return;
  }
  const power=Number($("powerRange").value)/100;
  const shot=simulateShot(gameState,{angle:aimAngle,power},{captureFrames:true});
  if(!shot.ok){setMessage(shot.error||t("aimAndShoot"));return;}
  const outcome=applyShotOutcome(gameState,shot,gameState.turn,nominatedColor);
  await animateFrames(shot.frames);gameState=outcome.state;pointer=null;refreshGameUI();
  if(outcome.foul)setMessage(t("foulMessage",{points:outcome.penalty}));
  else if(gameState.status==="finished"){
    const winner=gameState.winner===null?null:getPlayerName(gameState.winner);
    setMessage(winner?t("frameWon",{player:winner}):t("frameDraw"));
  }else if(outcome.scored>0)setMessage(t("scoreMessage",{points:outcome.scored}));
  else setMessage(t("missMessage"));
}
$("shootBtn").addEventListener("click",shoot);
$("placeCueBtn").addEventListener("click",()=>{
  setMessage(t("placeCueHint"));canvas.scrollIntoView({behavior:"smooth",block:"center"});
});
$("newFrameBtn").addEventListener("click",()=>{
  if(gameState?.status==="active"&&!confirm(t("resetConfirm")))return;
  frameCounter+=1;gameState=createFrameState(frameCounter);visualBalls=null;pointer=null;
  aimAngle=0;$("powerRange").value="68";$("powerValue").textContent="68%";
  refreshGameUI();setMessage(t("frameStarted"));
});

function syncCanvasOrientation(){
  const size=getCanvasDimensions(portraitQuery.matches);
  if(canvas.width!==size.width||canvas.height!==size.height){
    canvas.width=size.width;canvas.height=size.height;pointer=null;
  }
  drawTable();
}
window.addEventListener("resize",syncCanvasOrientation,{passive:true});
if(typeof portraitQuery.addEventListener==="function")portraitQuery.addEventListener("change",syncCanvasOrientation);
else portraitQuery.addListener(syncCanvasOrientation);

function detectLanguage(){
  try{
    const saved=localStorage.getItem("fit_lang")||localStorage.getItem("fi-game-language")||
      localStorage.getItem("fi-language")||"en";
    applyLanguage(saved);
  }catch{applyLanguage("en");}
}
function applyLanguage(language){
  activeLang=Object.prototype.hasOwnProperty.call(messages,language)?language:"en";
  document.documentElement.lang=activeLang;
  document.documentElement.dir=["fa","ar"].includes(activeLang)?"rtl":"ltr";
  document.querySelectorAll("[data-i]").forEach(node=>{
    const key=node.getAttribute("data-i");
    if(messages[activeLang][key])node.textContent=messages[activeLang][key];
  });
  document.title="Fly Infinity "+t("title");
  refreshGameUI();
}
function getPlayerName(index){return index===0?t("playerOne"):t("playerTwo");}
function getOnLabel(state=gameState){
  if(state.nextOn==="red")return t("red");
  if(state.nextOn==="color")return t("anyColour");
  return t(state.nextOn);
}
function setMessage(message){$("gameMessageText").textContent=message;}
function refreshGameUI(){
  if(!gameState)return;
  $("frameTitle").textContent=t("frameOne").replace(/\d+/,String(gameState.frameNumber));
  $("score0").textContent=String(gameState.scores[0]);$("score1").textContent=String(gameState.scores[1]);
  $("playerCard0").classList.toggle("active",gameState.turn===0&&gameState.status==="active");
  $("playerCard1").classList.toggle("active",gameState.turn===1&&gameState.status==="active");
  $("playerTag0").textContent=gameState.turn===0&&gameState.status==="active"?t("atTable"):t("waiting");
  $("playerTag1").textContent=gameState.turn===1&&gameState.status==="active"?t("atTable"):t("waiting");
  $("turnText").textContent=gameState.status==="finished"?t("gameOver"):getPlayerName(gameState.turn);
  $("ballOnValue").textContent=getOnLabel();
  $("colourChoiceLabel").hidden=gameState.nextOn!=="color";$("colourChoice").hidden=gameState.nextOn!=="color";
  $("shootBtn").disabled=gameState.status!=="active"||gameState.ballInHand||animating;
  $("shootBtn").hidden=gameState.ballInHand||gameState.status==="finished";
  $("placeCueBtn").hidden=!gameState.ballInHand;$("placeCueBtn").disabled=!gameState.ballInHand||animating;
  $("turnDot").style.background=gameState.turn===0?"#f4d21f":"#57a9ef";
  if(gameState.status==="finished"){
    const winner=gameState.winner===null?null:getPlayerName(gameState.winner);
    setMessage(winner?t("frameWon",{player:winner}):t("frameDraw"));$("frameTitle").textContent=t("gameOver");
  }else if(gameState.ballInHand)setMessage(t("placeCueHint"));
  else if(gameState.moveNumber===0)setMessage(t("breakShot"));
  else setMessage(t("playerTurn",{player:getPlayerName(gameState.turn)})+" "+t("nextBall",{ball:getOnLabel()}));
  drawTable();
}
$("powerValue").textContent=$("powerRange").value+"%";
detectLanguage();
syncCanvasOrientation();
refreshGameUI();
