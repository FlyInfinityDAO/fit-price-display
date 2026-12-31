import {
  createRackState, simulateShot, applyShotOutcome, placeCueBall,
  canPlaceCueBall, ballColor, ballsRemaining, TABLE
} from "./eight-ball-engine.js";
import { displayPointToTable, getCanvasDimensions } from "./eight-ball-view.js";
import { traceAimPaths } from "./eight-ball-aim.js";
import { createCueBallAudio, mapCueBallEvents } from "../../shared-cue-ball-audio.js";

const API = "https://fly-eight-ball-api.flyinfinityplatform.workers.dev";
const BSC_CHAIN_ID = 56;
const $ = id => document.getElementById(id);
const canvas = $("poolTable");
const ctx = canvas.getContext("2d");
const portraitQuery = window.matchMedia("(max-width: 600px)");
let activeProvider = null;
let sessionToken = "";
let currentWallet = "";
let roomCode = "";
let socket = null;
let gameState = null;
let localMode = false;
let aimAngle = 0;
let pointer = null;
let visualBalls = null;
let animating = false;
let pendingAuthoritative = null;
const soundLabels = {
  en: { on: "Sound on", off: "Sound off", toggle: "Toggle game sounds" },
  fa: { on: "صدای روشن", off: "صدای خاموش", toggle: "تغییر صدای بازی" },
  ar: { on: "الصوت يعمل", off: "الصوت متوقف", toggle: "تبديل صوت اللعبة" },
  tr: { on: "Ses açık", off: "Ses kapalı", toggle: "Oyun sesini değiştir" },
  ru: { on: "Звук включён", off: "Звук выключен", toggle: "Переключить звук игры" },
  zh: { on: "音效开启", off: "音效关闭", toggle: "切换游戏音效" },
  es: { on: "Sonido activado", off: "Sonido desactivado", toggle: "Alternar sonido del juego" },
  pt: { on: "Som ligado", off: "Som desligado", toggle: "Alternar som do jogo" }
};
let activeLang = "en";
const cueBallAudio = createCueBallAudio($("soundToggle"), () => soundLabels[activeLang] || soundLabels.en);

const messages = {
  en: {
    dashboard:"Dashboard",eyebrow:"FLY INFINITY GAME 06",title:"Eight Ball",subtitle:"A classic pool match. Smooth shots, clean pockets, green velvet.",
    matchFormat:"1 vs 1 · Solids & stripes · Called 8-ball pocket",onlineAccess:"ONLINE PLAYER ACCESS",
    connectTitle:"Connect your wallet to play online",accessText:"Online rooms require BNB Smart Chain and at least 1 FIT. A free signature verifies wallet ownership; no transaction or token transfer is requested.",
    notConnected:"Wallet not connected.",connectBrowser:"Connect browser wallet",connectWallet:"Connect wallet",practiceOffline:"Practice offline",
    online:"ONLINE MULTIPLAYER",onlineTitle:"Challenge a player",onlineDesc:"Create a private table and invite one opponent with a six-character room code.",
    createRoom:"Create room",joinRoom:"Join",practice:"LOCAL TABLE",practiceTitle:"Pass & play",
    practiceDesc:"Play two-player pool on this device. Local practice never creates a wallet session or sends data to the server.",startPractice:"Start local match",
    waitingRoom:"Waiting for opponent",roomCode:"ROOM CODE",copy:"Copy",newRack:"New rack",resign:"Resign",exit:"Exit",
    waitingOpponent:"Your table is ready. Share the room code and wait for your opponent.",velvetTable:"GREEN VELVET TABLE",
    tapAim:"Tap the table to aim",dragAim:"Use the power control to shoot",currentTurn:"CURRENT TURN",shotPower:"SHOT POWER",
    calledPocket:"CALLED POCKET (8-BALL)",topLeft:"Top left",topMiddle:"Top middle",topRight:"Top right",
    bottomLeft:"Bottom left",bottomMiddle:"Bottom middle",bottomRight:"Bottom right",middleLeft:"Middle left",middleRight:"Middle right",
    shoot:"Shoot",placeCue:"Place cue ball",aimAndShoot:"Choose your aim, set power and shoot.",
    rulesNote:"Foul = ball in hand. Clear your group, then pocket the 8-ball in the called pocket to win.",
    yourRecord:"Your online record",wins:"WINS",losses:"LOSSES",matches:"MATCHES",
    footer:"Free to play · No entry fee · No token transfers · No financial rewards",
    connecting:"Connecting…",switchBsc:"Please switch to BNB Smart Chain.",addBsc:"Add BNB Smart Chain to your wallet and retry.",
    noWallet:"No compatible wallet was found.",noInjectedWallet:"Open this page in your wallet app browser.",
    signing:"Sign the free message…",verifying:"Verifying wallet…",walletTimeout:"Wallet signature timed out. Please try again.",
    walletConnected:"Wallet connected: {address}",accessVerified:"Wallet verified. You can create or join an online table.",
    connectError:"Wallet connection failed: {error}",apiError:"Game service error: {error}",needAuth:"Connect and verify a wallet before creating or joining an online table.",
    creating:"Creating your table…",joining:"Joining table…",copyDone:"Room code copied.",copyFailed:"Could not copy the room code.",
    roomCreated:"Room created. Share this code with your opponent.",roomJoined:"Joined. Connecting to the table…",
    connectingRoom:"Connecting to the live table…",socketError:"Live table connection failed. Check your connection and reconnect.",
    waitingStatus:"Waiting for your opponent to join.",opponentJoined:"Opponent joined. Break shot is ready.",
    yourTurn:"Your turn",opponentTurn:"Opponent's turn",placeBall:"Foul: place the cue ball anywhere in an open spot on the table.",
    invalidPlace:"That spot is occupied or outside the playing area.",notYourTurn:"Wait for your turn.",
    shotSent:"Shot sent. Waiting for the server…",localReady:"Local match ready. Player 1 breaks.",
    win:"You won the match!",loss:"You lost the match.",localWin:"Player {player} wins the rack.",
    foul:"Foul. Your opponent has ball in hand.",ownBall:"You pocketed one of your balls. Shoot again.",
    turnPassed:"Turn passed to your opponent.",breakMade:"Break complete. Keep playing.",
    gameFinished:"Match finished.",resigned:"You resigned.",resignConfirm:"Resign this match?",
    breakTip:"Break shot: scatter the rack. Pocket a ball to keep your turn.",
    groupSolid:"Solids",groupStripe:"Stripes",openTable:"Open table",player:"Player",
    chooseAim:"Tap a point on the felt to aim the cue.",noRoom:"Enter a six-character room code.",
    practiceMessage:"Local practice only. This table is not submitted to the online leaderboard.",
    statsLoading:"Loading record…",statsError:"Could not load online record.",foulCall:"Ball in hand: choose an open position for the cue ball.",
    eightWrong:"The 8-ball was not pocketed legally. Your opponent wins.",eightRight:"8-ball pocketed in the called pocket. You win!",
    turnWait:"Waiting for opponent…",newRackLocal:"New local rack started.",serviceOffline:"The online pool service is not available yet."
  },
  fa: {
    dashboard:"داشبورد",eyebrow:"بازی شماره ۶ فلای اینفینیتی",title:"ایت‌بال",subtitle:"یک مسابقه کلاسیک بیلیارد روی میز سبز مخملی.",
    matchFormat:"دو نفره · توپ‌های ساده و خط‌دار · پاکت اعلام‌شده برای توپ ۸",onlineAccess:"ورود به بازی آنلاین",
    connectTitle:"برای بازی آنلاین کیف پولت را وصل کن",accessText:"برای بازی آنلاین، شبکه BNB Smart Chain و حداقل ۱ FIT لازم است. فقط یک پیام رایگان امضا می‌کنی؛ هیچ تراکنش یا انتقال توکنی انجام نمی‌شود.",
    notConnected:"کیف پول متصل نیست.",connectBrowser:"اتصال کیف پول مرورگر",connectWallet:"اتصال کیف پول",practiceOffline:"تمرین آفلاین",
    online:"بازی آنلاین دو نفره",onlineTitle:"رقابت با بازیکن دیگر",onlineDesc:"یک میز خصوصی بساز و با کد شش‌حرفی حریف را دعوت کن.",
    createRoom:"ساخت میز",joinRoom:"ورود",practice:"میز محلی",practiceTitle:"بازی دونفره روی یک دستگاه",
    practiceDesc:"با دو بازیکن روی همین دستگاه بازی کن. تمرین محلی به کیف پول یا سرور نیاز ندارد.",startPractice:"شروع بازی محلی",
    waitingRoom:"در انتظار حریف",roomCode:"کد میز",copy:"کپی",newRack:"چیدمان جدید",resign:"تسلیم",exit:"خروج",
    waitingOpponent:"میز آماده است. کد را برای حریفت بفرست و منتظر بمان.",velvetTable:"میز سبز مخملی",
    tapAim:"برای نشانه‌گیری روی میز ضربه بزن",dragAim:"قدرت ضربه را تنظیم کن",currentTurn:"نوبت فعلی",shotPower:"قدرت ضربه",
    calledPocket:"پاکت اعلام‌شده برای توپ ۸",topLeft:"بالا چپ",topMiddle:"بالا وسط",topRight:"بالا راست",
    bottomLeft:"پایین چپ",bottomMiddle:"پایین وسط",bottomRight:"پایین راست",middleLeft:"وسط چپ",middleRight:"وسط راست",
    shoot:"ضربه",placeCue:"قرار دادن توپ سفید",aimAndShoot:"نشانه بگیر، قدرت را تنظیم کن و ضربه بزن.",
    rulesNote:"خطا باعث توپ در دست می‌شود. ابتدا توپ‌های گروه خودت را وارد پاکت کن و سپس توپ ۸ را در پاکت اعلام‌شده بینداز.",
    yourRecord:"آمار آنلاین تو",wins:"برد",losses:"باخت",matches:"مسابقه",
    footer:"بازی رایگان · بدون هزینه ورود · بدون انتقال توکن · بدون پاداش مالی",
    connecting:"در حال اتصال…",switchBsc:"لطفاً شبکه را به BNB Smart Chain تغییر بده.",addBsc:"شبکه BNB Smart Chain را به کیف پول اضافه کن و دوباره تلاش کن.",
    noWallet:"کیف پول سازگار پیدا نشد.",noInjectedWallet:"این صفحه را در مرورگر داخلی کیف پول باز کن.",
    signing:"امضای پیام رایگان…",verifying:"در حال تأیید کیف پول…",walletTimeout:"زمان امضای کیف پول تمام شد. دوباره تلاش کن.",
    walletConnected:"کیف پول متصل شد: {address}",accessVerified:"کیف پول تأیید شد. می‌توانی میز آنلاین بسازی یا وارد شوی.",
    connectError:"اتصال کیف پول ناموفق بود: {error}",apiError:"خطای سرویس بازی: {error}",needAuth:"برای ساخت یا ورود به میز آنلاین ابتدا کیف پول را متصل و تأیید کن.",
    creating:"در حال ساخت میز…",joining:"در حال ورود به میز…",copyDone:"کد میز کپی شد.",copyFailed:"کپی کد میز ممکن نشد.",
    roomCreated:"میز ساخته شد. کد را برای حریفت بفرست.",roomJoined:"وارد شدی. در حال اتصال به میز…",
    connectingRoom:"در حال اتصال به میز زنده…",socketError:"اتصال زنده برقرار نشد. اینترنت را بررسی و دوباره وصل شو.",
    waitingStatus:"در انتظار ورود حریف.",opponentJoined:"حریف وارد شد. نوبت شروع بازی است.",
    yourTurn:"نوبت تو",opponentTurn:"نوبت حریف",placeBall:"خطا: توپ سفید را در یک جای خالی میز قرار بده.",
    invalidPlace:"این نقطه اشغال شده یا خارج از محدوده میز است.",notYourTurn:"منتظر نوبت خودت بمان.",
    shotSent:"ضربه ارسال شد. در انتظار تأیید سرور…",localReady:"بازی محلی آماده است. بازیکن اول شروع می‌کند.",
    win:"تو برنده مسابقه شدی!",loss:"مسابقه را باختی.",localWin:"بازیکن {player} برنده شد.",
    foul:"خطا. حریفت توپ در دست دارد.",ownBall:"توپی از گروه خودت را انداختی؛ دوباره ضربه بزن.",
    turnPassed:"نوبت به حریفت رسید.",breakMade:"ضربه شروع انجام شد.",
    gameFinished:"مسابقه تمام شد.",resigned:"تو تسلیم شدی.",resignConfirm:"از این مسابقه انصراف می‌دهی؟",
    breakTip:"ضربه شروع: توپ‌ها را پخش کن. اگر توپی وارد پاکت شد، نوبتت ادامه دارد.",
    groupSolid:"توپ ساده",groupStripe:"توپ خط‌دار",openTable:"میز باز",player:"بازیکن",
    chooseAim:"برای نشانه‌گیری روی پارچه ضربه بزن.",noRoom:"کد شش‌حرفی میز را وارد کن.",
    practiceMessage:"تمرین محلی است و در جدول امتیازات آنلاین ثبت نمی‌شود.",
    statsLoading:"در حال دریافت آمار…",statsError:"دریافت آمار آنلاین ممکن نشد.",foulCall:"توپ در دست: یک جای خالی برای توپ سفید انتخاب کن.",
    eightWrong:"توپ ۸ به‌صورت قانونی وارد پاکت نشد؛ حریف برنده است.",eightRight:"توپ ۸ در پاکت اعلام‌شده افتاد؛ تو برنده‌ای!",
    turnWait:"در انتظار حریف…",newRackLocal:"چیدمان جدید محلی آماده شد.",serviceOffline:"سرویس آنلاین ایت‌بال هنوز در دسترس نیست."
  },
  ar: {
    dashboard:"لوحة التحكم",eyebrow:"لعبة فلاي إنفينيتي 06",title:"كرة الثماني",subtitle:"مباراة بلياردو كلاسيكية على طاولة مخملية خضراء.",
    matchFormat:"لاعبان · مصمتة ومخططة · جيب معلن للكرة 8",onlineAccess:"دخول اللعب عبر الإنترنت",
    connectTitle:"اربط محفظتك للعب عبر الإنترنت",accessText:"تتطلب الغرف BNB Smart Chain ورصيداً لا يقل عن 1 FIT. التوقيع مجاني ولا توجد معاملة أو عملية تحويل رموز.",
    notConnected:"المحفظة غير متصلة.",connectBrowser:"ربط محفظة المتصفح",connectWallet:"ربط المحفظة",practiceOffline:"تدريب دون اتصال",
    online:"لاعبان عبر الإنترنت",onlineTitle:"تحدَّ لاعباً آخر",onlineDesc:"أنشئ طاولة خاصة وادعُ خصمك برمز من ستة أحرف.",
    createRoom:"إنشاء طاولة",joinRoom:"انضمام",practice:"طاولة محلية",practiceTitle:"العب على جهاز واحد",
    practiceDesc:"مباراة محلية للاعبين على هذا الجهاز دون محفظة أو اتصال بالخادم.",startPractice:"بدء مباراة محلية",
    waitingRoom:"بانتظار الخصم",roomCode:"رمز الطاولة",copy:"نسخ",newRack:"إعادة ترتيب",resign:"استسلام",exit:"خروج",
    waitingOpponent:"الطاولة جاهزة. شارك الرمز وانتظر خصمك.",velvetTable:"طاولة مخملية خضراء",
    tapAim:"اضغط على الطاولة للتصويب",dragAim:"استخدم التحكم بالقوة للتسديد",currentTurn:"الدور الحالي",shotPower:"قوة التسديدة",
    calledPocket:"الجيب المعلن للكرة 8",topLeft:"أعلى اليسار",topMiddle:"أعلى الوسط",topRight:"أعلى اليمين",
    bottomLeft:"أسفل اليسار",bottomMiddle:"أسفل الوسط",bottomRight:"أسفل اليمين",middleLeft:"المنتصف الأيسر",middleRight:"المنتصف الأيمن",shoot:"سدد",
    placeCue:"ضع الكرة البيضاء",aimAndShoot:"حدد اتجاهك واضبط القوة ثم سدد.",
    rulesNote:"الخطأ يمنح الخصم الكرة باليد. أدخل مجموعتك أولاً ثم الكرة 8 في الجيب المعلن للفوز.",
    yourRecord:"سجلك عبر الإنترنت",wins:"فوز",losses:"خسائر",matches:"مباريات",footer:"لعب مجاني · بلا رسوم دخول · بلا تحويل رموز · بلا مكافآت مالية",
    connecting:"جارٍ الاتصال…",switchBsc:"يرجى التبديل إلى BNB Smart Chain.",addBsc:"أضف BNB Smart Chain إلى محفظتك ثم أعد المحاولة.",
    noWallet:"لم يتم العثور على محفظة متوافقة.",noInjectedWallet:"افتح الصفحة في متصفح تطبيق المحفظة.",
    signing:"توقيع الرسالة المجانية…",verifying:"التحقق من المحفظة…",walletTimeout:"انتهت مهلة توقيع المحفظة.",walletConnected:"تم ربط المحفظة: {address}",
    accessVerified:"تم التحقق من المحفظة. يمكنك إنشاء طاولة أو الانضمام إليها.",connectError:"فشل الاتصال: {error}",
    apiError:"خطأ في خدمة اللعبة: {error}",needAuth:"اربط محفظتك وتحقق منها قبل إنشاء طاولة عبر الإنترنت.",
    creating:"جارٍ إنشاء الطاولة…",joining:"جارٍ الانضمام…",copyDone:"تم نسخ الرمز.",copyFailed:"تعذر نسخ الرمز.",
    roomCreated:"تم إنشاء الطاولة. شارك الرمز مع خصمك.",roomJoined:"تم الانضمام. جارٍ الاتصال…",
    connectingRoom:"جارٍ الاتصال بالطاولة…",socketError:"تعذر الاتصال المباشر.",waitingStatus:"بانتظار انضمام الخصم.",
    opponentJoined:"انضم الخصم. حان وقت ضربة البداية.",yourTurn:"دورك",opponentTurn:"دور الخصم",
    placeBall:"خطأ: ضع الكرة البيضاء في مكان فارغ.",invalidPlace:"هذا المكان مشغول أو خارج الطاولة.",
    notYourTurn:"انتظر دورك.",shotSent:"تم إرسال التسديدة…",localReady:"المباراة المحلية جاهزة. اللاعب الأول يبدأ.",
    win:"لقد فزت!",loss:"لقد خسرت.",localWin:"اللاعب {player} فاز.",
    foul:"خطأ. الكرة باليد للخصم.",ownBall:"أدخلت كرة من مجموعتك. سدد مجدداً.",turnPassed:"انتقل الدور إلى خصمك.",
    breakMade:"اكتملت ضربة البداية.",gameFinished:"انتهت المباراة.",resigned:"لقد استسلمت.",resignConfirm:"هل تريد الاستسلام؟",
    groupSolid:"مصمتة",groupStripe:"مخططة",openTable:"طاولة مفتوحة",player:"لاعب",
    chooseAim:"اضغط على اللباد لتحديد اتجاه العصا.",noRoom:"أدخل رمزاً من ستة أحرف.",
    practiceMessage:"تدريب محلي فقط، ولا تُسجل النتائج في لوحة المتصدرين.",
    statsLoading:"جارٍ تحميل السجل…",statsError:"تعذر تحميل السجل.",foulCall:"الكرة باليد: اختر مكاناً فارغاً للكرة البيضاء.",
    eightWrong:"لم تدخل الكرة 8 بطريقة قانونية. فاز خصمك.",eightRight:"دخلت الكرة 8 في الجيب المعلن. فزت!",
    turnWait:"بانتظار الخصم…",newRackLocal:"بدأت مجموعة محلية جديدة.",serviceOffline:"خدمة اللعب عبر الإنترنت غير متاحة بعد."
  },
  tr: {
    dashboard:"Kontrol Paneli",eyebrow:"FLY INFINITY OYUN 06",title:"8 Top",subtitle:"Yeşil kadife masada klasik bir bilardo maçı.",
    matchFormat:"1'e 1 · Düz ve çizgili toplar · 8 numara için cep seçimi",onlineAccess:"ÇEVRİM İÇİ OYUNCU ERİŞİMİ",
    connectTitle:"Çevrim içi oynamak için cüzdanını bağla",accessText:"Çevrim içi odalar BNB Smart Chain ve en az 1 FIT gerektirir. Ücretsiz imza cüzdanı doğrular; işlem veya token transferi yoktur.",
    notConnected:"Cüzdan bağlı değil.",connectBrowser:"Tarayıcı cüzdanını bağla",connectWallet:"Cüzdanı bağla",practiceOffline:"Çevrim dışı antrenman",
    online:"ÇEVRİM İÇİ ÇOK OYUNCULU",onlineTitle:"Bir oyuncuya meydan oku",onlineDesc:"Özel masa oluştur ve rakibini altı karakterli kodla davet et.",
    createRoom:"Masa oluştur",joinRoom:"Katıl",practice:"YEREL MASA",practiceTitle:"Aynı cihazda oyna",
    practiceDesc:"Bu cihazda iki oyunculu bilardo oyna. Yerel antrenman sunucuya veri göndermez.",startPractice:"Yerel maçı başlat",
    waitingRoom:"Rakip bekleniyor",roomCode:"MASA KODU",copy:"Kopyala",newRack:"Yeni dizilim",resign:"Pes et",exit:"Çıkış",
    waitingOpponent:"Masan hazır. Kodu paylaş ve rakibini bekle.",velvetTable:"YEŞİL KADİFE MASA",
    tapAim:"Nişan almak için masaya dokun",dragAim:"Atış gücünü ayarla",currentTurn:"SIRA",shotPower:"ATIŞ GÜCÜ",
    calledPocket:"8 TOP İÇİN SEÇİLEN CEP",topLeft:"Sol üst",topMiddle:"Üst orta",topRight:"Sağ üst",
    bottomLeft:"Sol alt",bottomMiddle:"Alt orta",bottomRight:"Sağ alt",middleLeft:"Orta sol",middleRight:"Orta sağ",shoot:"Vur",placeCue:"Beyaz topu yerleştir",
    aimAndShoot:"Nişan al, gücü ayarla ve vur.",rulesNote:"Faul = beyaz top elde. Grubunu temizle, ardından 8 numarayı seçilen cebe sok.",
    yourRecord:"Çevrim içi kaydın",wins:"GALİBİYET",losses:"MAĞLUBİYET",matches:"MAÇ",
    footer:"Ücretsiz · Giriş ücreti yok · Token transferi yok · Finansal ödül yok",
    connecting:"Bağlanıyor…",switchBsc:"Lütfen BNB Smart Chain ağına geç.",addBsc:"BNB Smart Chain ağını cüzdanına ekle.",
    noWallet:"Uyumlu cüzdan bulunamadı.",noInjectedWallet:"Sayfayı cüzdan uygulamanın tarayıcısında aç.",
    signing:"Ücretsiz mesaj imzalanıyor…",verifying:"Cüzdan doğrulanıyor…",walletTimeout:"Cüzdan imzası zaman aşımına uğradı.",
    walletConnected:"Cüzdan bağlandı: {address}",accessVerified:"Cüzdan doğrulandı. Çevrim içi masa oluşturabilir veya katılabilirsin.",
    connectError:"Cüzdan bağlantısı başarısız: {error}",apiError:"Oyun servisi hatası: {error}",needAuth:"Çevrim içi masa için cüzdanını bağla ve doğrula.",
    creating:"Masa oluşturuluyor…",joining:"Masaya katılınıyor…",copyDone:"Masa kodu kopyalandı.",copyFailed:"Kod kopyalanamadı.",
    roomCreated:"Masa oluşturuldu. Kodu rakibinle paylaş.",roomJoined:"Katıldın. Bağlanılıyor…",connectingRoom:"Canlı masaya bağlanılıyor…",
    socketError:"Canlı bağlantı başarısız.",waitingStatus:"Rakibin katılması bekleniyor.",opponentJoined:"Rakip katıldı. Başlama vuruşu hazır.",
    yourTurn:"Senin sıran",opponentTurn:"Rakibin sırası",placeBall:"Faul: beyaz topu boş bir yere koy.",
    invalidPlace:"Bu yer dolu veya masa dışında.",notYourTurn:"Sıranı bekle.",shotSent:"Atış gönderildi…",
    localReady:"Yerel maç hazır. İlk oyuncu başlar.",win:"Maçı kazandın!",loss:"Maçı kaybettin.",
    localWin:"Oyuncu {player} kazandı.",foul:"Faul. Rakibin beyaz topu elde.",ownBall:"Kendi grubundan top soktun. Tekrar vur.",
    turnPassed:"Sıra rakibine geçti.",breakMade:"Açılış tamamlandı.",gameFinished:"Maç bitti.",
    resigned:"Pes ettin.",resignConfirm:"Bu maçtan çekilmek istiyor musun?",groupSolid:"Düz",groupStripe:"Çizgili",
    openTable:"Açık masa",player:"Oyuncu",chooseAim:"Istakayı yönlendirmek için kuma dokun.",noRoom:"Altı karakterli masa kodunu gir.",
    practiceMessage:"Yalnızca yerel antrenman. Sonuçlar çevrim içi sıralamaya eklenmez.",statsLoading:"Kayıt yükleniyor…",
    statsError:"Çevrim içi kayıt yüklenemedi.",foulCall:"Beyaz top elde: boş bir konum seç.",eightWrong:"8 numara kurala uygun sokulmadı. Rakibin kazandı.",
    eightRight:"8 numara seçilen cebe girdi. Kazandın!",turnWait:"Rakip bekleniyor…",newRackLocal:"Yeni yerel dizilim başladı.",
    serviceOffline:"Çevrim içi bilardo servisi henüz hazır değil."
  },
  ru: {
    dashboard:"Панель управления",eyebrow:"ИГРА FLY INFINITY 06",title:"Восьмёрка",subtitle:"Классический пул на столе с зелёным бархатным сукном.",
    matchFormat:"1 на 1 · Сплошные и полосатые · Указанная луза для восьмёрки",onlineAccess:"ДОСТУП К ОНЛАЙН-ИГРЕ",
    connectTitle:"Подключите кошелёк для онлайн-игры",accessText:"Для онлайн-комнат нужны BNB Smart Chain и минимум 1 FIT. Подпись бесплатная; транзакций и переводов токенов нет.",
    notConnected:"Кошелёк не подключён.",connectBrowser:"Подключить кошелёк браузера",connectWallet:"Подключить кошелёк",practiceOffline:"Тренировка офлайн",
    online:"ОНЛАЙН-МУЛЬТИПЛЕЕР",onlineTitle:"Вызвать игрока",onlineDesc:"Создайте приватный стол и пригласите соперника по шестизначному коду.",
    createRoom:"Создать стол",joinRoom:"Войти",practice:"ЛОКАЛЬНЫЙ СТОЛ",practiceTitle:"Игра на одном устройстве",
    practiceDesc:"Локальная игра для двух игроков. Тренировка не подключается к серверу.",startPractice:"Начать локальную игру",
    waitingRoom:"Ожидание соперника",roomCode:"КОД СТОЛА",copy:"Копировать",newRack:"Новая расстановка",resign:"Сдаться",exit:"Выход",
    waitingOpponent:"Стол готов. Поделитесь кодом и дождитесь соперника.",velvetTable:"ЗЕЛЁНЫЙ БАРХАТНЫЙ СТОЛ",
    tapAim:"Нажмите на стол, чтобы прицелиться",dragAim:"Настройте силу удара",currentTurn:"ХОД",shotPower:"СИЛА УДАРА",
    calledPocket:"ЛУЗА ДЛЯ ВОСЬМЁРКИ",topLeft:"Верхняя левая",topMiddle:"Верхняя средняя",topRight:"Верхняя правая",
    bottomLeft:"Нижняя левая",bottomMiddle:"Нижняя средняя",bottomRight:"Нижняя правая",middleLeft:"Середина слева",middleRight:"Середина справа",shoot:"Удар",
    placeCue:"Поставить биток",aimAndShoot:"Выберите направление, силу и нанесите удар.",
    rulesNote:"Фол — биток в руке. Забейте свою группу, затем восьмёрку в указанную лузу.",
    yourRecord:"Ваша онлайн-статистика",wins:"ПОБЕДЫ",losses:"ПОРАЖЕНИЯ",matches:"МАТЧИ",
    footer:"Бесплатно · Без платы за вход · Без переводов токенов · Без финансовых наград",
    connecting:"Подключение…",switchBsc:"Переключитесь на BNB Smart Chain.",addBsc:"Добавьте BNB Smart Chain в кошелёк.",
    noWallet:"Совместимый кошелёк не найден.",noInjectedWallet:"Откройте страницу во встроенном браузере кошелька.",
    signing:"Подписание бесплатного сообщения…",verifying:"Проверка кошелька…",walletTimeout:"Время ожидания подписи истекло.",
    walletConnected:"Кошелёк подключён: {address}",accessVerified:"Кошелёк проверен. Можно создать стол или присоединиться.",
    connectError:"Ошибка подключения: {error}",apiError:"Ошибка игрового сервиса: {error}",needAuth:"Для онлайн-стола подключите и проверьте кошелёк.",
    creating:"Создание стола…",joining:"Вход за стол…",copyDone:"Код стола скопирован.",copyFailed:"Не удалось скопировать код.",
    roomCreated:"Стол создан. Поделитесь кодом с соперником.",roomJoined:"Вы присоединились. Подключение…",
    connectingRoom:"Подключение к столу…",socketError:"Не удалось подключиться к онлайн-столу.",waitingStatus:"Ожидание соперника.",
    opponentJoined:"Соперник подключился. Можно разбивать.",yourTurn:"Ваш ход",opponentTurn:"Ход соперника",
    placeBall:"Фол: поставьте биток на свободное место.",invalidPlace:"Это место занято или находится за столом.",
    notYourTurn:"Дождитесь своего хода.",shotSent:"Удар отправлен…",localReady:"Локальная игра готова. Начинает игрок 1.",
    win:"Вы выиграли!",loss:"Вы проиграли.",localWin:"Игрок {player} выиграл.",foul:"Фол. У соперника биток в руке.",
    ownBall:"Вы забили свой шар. Ваш ход продолжается.",turnPassed:"Ход переходит сопернику.",breakMade:"Разбой выполнен.",
    gameFinished:"Матч завершён.",resigned:"Вы сдались.",resignConfirm:"Сдаться в этой партии?",
    groupSolid:"Сплошные",groupStripe:"Полосатые",openTable:"Открытый стол",player:"Игрок",
    chooseAim:"Нажмите на сукно, чтобы прицелиться.",noRoom:"Введите шестизначный код стола.",
    practiceMessage:"Только локальная тренировка. Результат не попадает в онлайн-рейтинг.",
    statsLoading:"Загрузка статистики…",statsError:"Не удалось загрузить статистику.",foulCall:"Биток в руке: выберите свободное место.",
    eightWrong:"Восьмёрка забита неправильно. Побеждает соперник.",eightRight:"Восьмёрка забита в указанную лузу. Вы победили!",
    turnWait:"Ожидание соперника…",newRackLocal:"Начата новая локальная партия.",serviceOffline:"Онлайн-сервис пула пока недоступен."
  },
  zh: {
    dashboard:"控制面板",eyebrow:"FLY INFINITY 游戏 06",title:"八球",subtitle:"经典美式台球，在绿色天鹅绒球桌上对决。",
    matchFormat:"双人对战 · 全色球与花色球 · 八号球指定袋口",onlineAccess:"在线玩家验证",
    connectTitle:"连接钱包开始在线游戏",accessText:"在线房间需要 BNB Smart Chain 和至少 1 FIT。只需免费签名验证钱包，不会发起交易或代币转账。",
    notConnected:"钱包尚未连接。",connectBrowser:"连接浏览器钱包",connectWallet:"连接钱包",practiceOffline:"离线练习",
    online:"在线双人游戏",onlineTitle:"挑战其他玩家",onlineDesc:"创建私人球桌，并通过六位房间代码邀请一位对手。",
    createRoom:"创建房间",joinRoom:"加入",practice:"本地球桌",practiceTitle:"同设备双人游戏",
    practiceDesc:"在此设备上进行双人练习，不需要钱包，也不会向服务器发送数据。",startPractice:"开始本地比赛",
    waitingRoom:"等待对手",roomCode:"房间代码",copy:"复制",newRack:"重新摆球",resign:"认输",exit:"退出",
    waitingOpponent:"球桌已准备好。分享房间代码并等待对手。",velvetTable:"绿色天鹅绒球桌",
    tapAim:"点击桌面进行瞄准",dragAim:"使用力度控制进行击球",currentTurn:"当前回合",shotPower:"击球力度",
    calledPocket:"八号球指定袋口",topLeft:"左上",topMiddle:"上中",topRight:"右上",
    bottomLeft:"左下",bottomMiddle:"下中",bottomRight:"右下",middleLeft:"左侧中袋",middleRight:"右侧中袋",shoot:"击球",placeCue:"放置白球",
    aimAndShoot:"选择方向、设置力度，然后击球。",rulesNote:"犯规后对手获得自由球。清空自己的球组，再将八号球打入指定袋口获胜。",
    yourRecord:"在线记录",wins:"胜场",losses:"负场",matches:"比赛",
    footer:"免费游戏 · 无入场费 · 无代币转账 · 无现金奖励",connecting:"正在连接…",
    switchBsc:"请切换到 BNB Smart Chain。",addBsc:"请将 BNB Smart Chain 添加到钱包。",
    noWallet:"未找到兼容的钱包。",noInjectedWallet:"请在钱包应用的内置浏览器中打开页面。",
    signing:"正在签署免费消息…",verifying:"正在验证钱包…",walletTimeout:"钱包签名超时，请重试。",
    walletConnected:"钱包已连接：{address}",accessVerified:"钱包验证成功。可以创建或加入在线球桌。",
    connectError:"钱包连接失败：{error}",apiError:"游戏服务错误：{error}",needAuth:"创建或加入在线球桌前，请先连接并验证钱包。",
    creating:"正在创建球桌…",joining:"正在加入球桌…",copyDone:"房间代码已复制。",copyFailed:"无法复制房间代码。",
    roomCreated:"球桌已创建。请将代码分享给对手。",roomJoined:"已加入，正在连接球桌…",
    connectingRoom:"正在连接实时球桌…",socketError:"实时连接失败，请检查网络。",
    waitingStatus:"等待对手加入。",opponentJoined:"对手已加入，可以开球。",yourTurn:"你的回合",opponentTurn:"对手回合",
    placeBall:"犯规：请将白球放在球桌上的空位。",invalidPlace:"该位置被占用或超出球桌范围。",
    notYourTurn:"请等待你的回合。",shotSent:"击球已发送，等待服务器确认…",
    localReady:"本地比赛已准备好。玩家一开球。",win:"你赢得了比赛！",loss:"你输掉了比赛。",
    localWin:"玩家 {player} 获胜。",foul:"犯规。对手获得自由球。",ownBall:"你打进了自己的球，可以继续击球。",
    turnPassed:"轮到对手。",breakMade:"开球完成。",gameFinished:"比赛结束。",resigned:"你已认输。",
    resignConfirm:"确定认输吗？",groupSolid:"全色球",groupStripe:"花色球",openTable:"开放球桌",
    player:"玩家",chooseAim:"点击绿色桌布选择击球方向。",noRoom:"请输入六位房间代码。",
    practiceMessage:"仅限本地练习，不会计入在线排行榜。",statsLoading:"正在加载记录…",
    statsError:"无法加载在线记录。",foulCall:"自由球：请选择白球的空位。",eightWrong:"八号球未按规则入袋，对手获胜。",
    eightRight:"八号球进入指定袋口，你赢了！",turnWait:"等待对手…",newRackLocal:"已开始新的本地球局。",
    serviceOffline:"在线台球服务尚未可用。"
  },
  es: {
    dashboard:"Panel",eyebrow:"JUEGO FLY INFINITY 06",title:"Bola 8",subtitle:"Una partida clásica de billar sobre paño de terciopelo verde.",
    matchFormat:"1 contra 1 · Lisos y rayados · Tronera elegida para la bola 8",onlineAccess:"ACCESO DE JUGADOR EN LÍNEA",
    connectTitle:"Conecta tu cartera para jugar en línea",accessText:"Las salas en línea requieren BNB Smart Chain y al menos 1 FIT. La firma es gratuita; no hay transacciones ni transferencias.",
    notConnected:"Cartera no conectada.",connectBrowser:"Conectar cartera del navegador",connectWallet:"Conectar cartera",practiceOffline:"Practicar sin conexión",
    online:"MULTIJUGADOR EN LÍNEA",onlineTitle:"Desafía a otro jugador",onlineDesc:"Crea una mesa privada e invita a un rival con un código de seis caracteres.",
    createRoom:"Crear mesa",joinRoom:"Unirse",practice:"MESA LOCAL",practiceTitle:"Jugar en el mismo dispositivo",
    practiceDesc:"Juega una partida local para dos personas. No necesita cartera ni envía datos al servidor.",startPractice:"Iniciar partida local",
    waitingRoom:"Esperando rival",roomCode:"CÓDIGO DE MESA",copy:"Copiar",newRack:"Nuevo triángulo",resign:"Rendirse",exit:"Salir",
    waitingOpponent:"La mesa está lista. Comparte el código y espera a tu rival.",velvetTable:"MESA DE TERCIOPELO VERDE",
    tapAim:"Toca la mesa para apuntar",dragAim:"Ajusta la potencia del tiro",currentTurn:"TURNO ACTUAL",shotPower:"POTENCIA",
    calledPocket:"TRONERA PARA LA BOLA 8",topLeft:"Arriba izquierda",topMiddle:"Arriba centro",topRight:"Arriba derecha",
    bottomLeft:"Abajo izquierda",bottomMiddle:"Abajo centro",bottomRight:"Abajo derecha",middleLeft:"Centro izquierda",middleRight:"Centro derecha",shoot:"Tirar",placeCue:"Colocar blanca",
    aimAndShoot:"Elige la dirección, ajusta la potencia y tira.",rulesNote:"Falta = bola en mano. Limpia tu grupo y mete la bola 8 en la tronera elegida para ganar.",
    yourRecord:"Tu historial en línea",wins:"VICTORIAS",losses:"DERROTAS",matches:"PARTIDAS",
    footer:"Gratis · Sin entrada · Sin transferencias · Sin premios financieros",connecting:"Conectando…",
    switchBsc:"Cambia a BNB Smart Chain.",addBsc:"Añade BNB Smart Chain a tu cartera.",
    noWallet:"No se encontró una cartera compatible.",noInjectedWallet:"Abre esta página en el navegador de tu cartera.",
    signing:"Firmando mensaje gratuito…",verifying:"Verificando cartera…",walletTimeout:"La firma de la cartera agotó el tiempo.",
    walletConnected:"Cartera conectada: {address}",accessVerified:"Cartera verificada. Puedes crear o unirte a una mesa.",
    connectError:"Error al conectar la cartera: {error}",apiError:"Error del servicio: {error}",needAuth:"Conecta y verifica tu cartera para jugar en línea.",
    creating:"Creando mesa…",joining:"Uniéndose a la mesa…",copyDone:"Código copiado.",copyFailed:"No se pudo copiar el código.",
    roomCreated:"Mesa creada. Comparte el código con tu rival.",roomJoined:"Te has unido. Conectando…",
    connectingRoom:"Conectando a la mesa…",socketError:"No se pudo establecer la conexión en vivo.",
    waitingStatus:"Esperando a que se una tu rival.",opponentJoined:"El rival se unió. Listo para romper.",
    yourTurn:"Tu turno",opponentTurn:"Turno del rival",placeBall:"Falta: coloca la blanca en un espacio libre.",
    invalidPlace:"Ese lugar está ocupado o fuera de la mesa.",notYourTurn:"Espera tu turno.",shotSent:"Tiro enviado…",
    localReady:"Partida local lista. Empieza el jugador 1.",win:"¡Ganaste la partida!",loss:"Perdiste la partida.",
    localWin:"Gana el jugador {player}.",foul:"Falta. Tu rival tiene bola en mano.",ownBall:"Metiste una bola de tu grupo. Tira otra vez.",
    turnPassed:"Turno del rival.",breakMade:"Rotura completada.",gameFinished:"Partida terminada.",resigned:"Te rendiste.",
    resignConfirm:"¿Quieres rendirte?",groupSolid:"Lisas",groupStripe:"Rayadas",openTable:"Mesa abierta",
    player:"Jugador",chooseAim:"Toca el paño para apuntar.",noRoom:"Introduce un código de mesa de seis caracteres.",
    practiceMessage:"Solo práctica local. No cuenta para la clasificación en línea.",statsLoading:"Cargando historial…",
    statsError:"No se pudo cargar el historial.",foulCall:"Bola en mano: elige un lugar libre.",
    eightWrong:"La bola 8 no entró legalmente. Gana tu rival.",eightRight:"¡La bola 8 entró en la tronera elegida. Ganaste!",
    turnWait:"Esperando al rival…",newRackLocal:"Nuevo juego local iniciado.",serviceOffline:"El servicio en línea aún no está disponible."
  },
  pt: {
    dashboard:"Painel",eyebrow:"JOGO FLY INFINITY 06",title:"Bola 8",subtitle:"Uma partida clássica de bilhar em uma mesa de veludo verde.",
    matchFormat:"1 contra 1 · Lisas e listradas · Caçapa escolhida para a bola 8",onlineAccess:"ACESSO DE JOGADOR ONLINE",
    connectTitle:"Conecte sua carteira para jogar online",accessText:"As salas online exigem BNB Smart Chain e pelo menos 1 FIT. A assinatura é gratuita; não há transação nem transferência de tokens.",
    notConnected:"Carteira não conectada.",connectBrowser:"Conectar carteira do navegador",connectWallet:"Conectar carteira",practiceOffline:"Treino offline",
    online:"MULTIJOGADOR ONLINE",onlineTitle:"Desafie outro jogador",onlineDesc:"Crie uma mesa privada e convide um adversário com um código de seis caracteres.",
    createRoom:"Criar mesa",joinRoom:"Entrar",practice:"MESA LOCAL",practiceTitle:"Jogar no mesmo dispositivo",
    practiceDesc:"Jogue uma partida local para duas pessoas. O treino não precisa de carteira nem envia dados ao servidor.",startPractice:"Iniciar partida local",
    waitingRoom:"Aguardando adversário",roomCode:"CÓDIGO DA MESA",copy:"Copiar",newRack:"Nova montagem",resign:"Desistir",exit:"Sair",
    waitingOpponent:"Sua mesa está pronta. Compartilhe o código e aguarde o adversário.",velvetTable:"MESA DE VELUDO VERDE",
    tapAim:"Toque na mesa para mirar",dragAim:"Ajuste a força da tacada",currentTurn:"VEZ ATUAL",shotPower:"FORÇA DA TACADA",
    calledPocket:"CAÇAPA DA BOLA 8",topLeft:"Superior esquerda",topMiddle:"Superior central",topRight:"Superior direita",
    bottomLeft:"Inferior esquerda",bottomMiddle:"Inferior central",bottomRight:"Inferior direita",middleLeft:"Meio à esquerda",middleRight:"Meio à direita",shoot:"Tacada",placeCue:"Posicionar branca",
    aimAndShoot:"Escolha a direção, ajuste a força e faça a tacada.",rulesNote:"Falta = bola na mão. Limpe seu grupo e encaçape a bola 8 na caçapa escolhida para vencer.",
    yourRecord:"Seu histórico online",wins:"VITÓRIAS",losses:"DERROTAS",matches:"PARTIDAS",
    footer:"Grátis · Sem taxa de entrada · Sem transferências · Sem recompensas financeiras",connecting:"Conectando…",
    switchBsc:"Mude para BNB Smart Chain.",addBsc:"Adicione BNB Smart Chain à sua carteira.",
    noWallet:"Nenhuma carteira compatível encontrada.",noInjectedWallet:"Abra esta página no navegador do aplicativo da carteira.",
    signing:"Assinando mensagem gratuita…",verifying:"Verificando carteira…",walletTimeout:"O tempo da assinatura expirou.",
    walletConnected:"Carteira conectada: {address}",accessVerified:"Carteira verificada. Você pode criar ou entrar em uma mesa.",
    connectError:"Falha ao conectar a carteira: {error}",apiError:"Erro no serviço do jogo: {error}",needAuth:"Conecte e verifique sua carteira para jogar online.",
    creating:"Criando mesa…",joining:"Entrando na mesa…",copyDone:"Código copiado.",copyFailed:"Não foi possível copiar o código.",
    roomCreated:"Mesa criada. Compartilhe o código com seu adversário.",roomJoined:"Você entrou. Conectando…",
    connectingRoom:"Conectando à mesa…",socketError:"Falha na conexão ao vivo.",waitingStatus:"Aguardando o adversário.",
    opponentJoined:"O adversário entrou. Pronto para a tacada inicial.",yourTurn:"Sua vez",opponentTurn:"Vez do adversário",
    placeBall:"Falta: coloque a bola branca em um espaço livre.",invalidPlace:"Esse local está ocupado ou fora da mesa.",
    notYourTurn:"Aguarde sua vez.",shotSent:"Tacada enviada…",localReady:"Partida local pronta. O jogador 1 começa.",
    win:"Você venceu a partida!",loss:"Você perdeu a partida.",localWin:"Jogador {player} venceu.",
    foul:"Falta. Seu adversário tem bola na mão.",ownBall:"Você encaçapou uma bola do seu grupo. Jogue novamente.",
    turnPassed:"Vez do adversário.",breakMade:"Abertura concluída.",gameFinished:"Partida encerrada.",resigned:"Você desistiu.",
    resignConfirm:"Desistir desta partida?",groupSolid:"Lisas",groupStripe:"Listradas",openTable:"Mesa aberta",
    player:"Jogador",chooseAim:"Toque no pano para mirar.",noRoom:"Digite um código de mesa de seis caracteres.",
    practiceMessage:"Apenas treino local. O resultado não entra no placar online.",statsLoading:"Carregando histórico…",
    statsError:"Não foi possível carregar o histórico.",foulCall:"Bola na mão: escolha uma posição livre.",
    eightWrong:"A bola 8 não entrou legalmente. Seu adversário venceu.",eightRight:"A bola 8 entrou na caçapa escolhida. Você venceu!",
    turnWait:"Aguardando adversário…",newRackLocal:"Nova partida local iniciada.",serviceOffline:"O serviço online ainda não está disponível."
  }
};

function t(key, vars = {}) {
  let value = messages[activeLang]?.[key] ?? messages.en[key] ?? key;
  for (const [name, replacement] of Object.entries(vars)) value = value.replace("{" + name + "}", String(replacement));
  return value;
}
function updatePocketLabels() {
  const select = $("calledPocket");
  if (!select) return;
  const keys = portraitQuery.matches
    ? ["topRight", "middleRight", "bottomRight", "topLeft", "middleLeft", "bottomLeft"]
    : ["topLeft", "topMiddle", "topRight", "bottomLeft", "bottomMiddle", "bottomRight"];
  Array.from(select.options).forEach((option, index) => {
    option.textContent = t(keys[index]);
  });
}
function applyLanguage() {
  const language = (() => {
    try { return localStorage.getItem("fit_lang") || localStorage.getItem("fi-game-language") || localStorage.getItem("fi-language") || "en"; }
    catch { return "en"; }
  })();
  activeLang = Object.prototype.hasOwnProperty.call(messages, language) ? language : "en";
  document.documentElement.lang = activeLang;
  document.documentElement.dir = ["fa", "ar"].includes(activeLang) ? "rtl" : "ltr";
  document.querySelectorAll("[data-i]").forEach(node => {
    const key = node.getAttribute("data-i");
    if (messages[activeLang][key]) node.textContent = messages[activeLang][key];
  });
  document.querySelectorAll("[data-i-placeholder]").forEach(node => {
    const key = node.getAttribute("data-i-placeholder");
    if (messages[activeLang][key]) node.placeholder = messages[activeLang][key];
  });
  updatePocketLabels();
  cueBallAudio.refreshLabel();
}
applyLanguage();
document.addEventListener("fi:language-change", applyLanguage);
document.addEventListener("fi-language-updated", applyLanguage);
$("languageSelect")?.addEventListener("change", applyLanguage);

function setStatus(message, kind = "") {
  const node = $("accessStatus");
  node.textContent = message;
  node.className = "pool-status" + (kind ? " " + kind : "");
}
function onlineStatus(message, kind = "") {
  const node = $("onlineStatus");
  node.textContent = message;
  node.className = "pool-status" + (kind ? " " + kind : "");
}
function gameMessage(message, kind = "") {
  const node = $("gameMessage");
  node.textContent = message;
  node.dataset.kind = kind;
}
function shortWallet(wallet) {
  return typeof wallet === "string" && wallet.length > 12
    ? wallet.slice(0, 6) + "…" + wallet.slice(-4)
    : wallet || "—";
}
async function api(path, body = null, token = sessionToken) {
  const response = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: {
      ...(body ? { "content-type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok !== true) throw new Error(data.error || t("apiError", { error: response.status }));
  return data;
}
async function getWalletProvider(method) {
  if (method === "browser") {
    if (typeof window.fiSelectWalletProvider === "function") return await window.fiSelectWalletProvider();
    if (window.ethereum?.request) {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      return window.ethereum;
    }
    throw new Error(t("noWallet"));
  }
  if (!window.ethereum?.request) throw new Error(t("noInjectedWallet"));
  await window.ethereum.request({ method: "eth_requestAccounts" });
  window.fiWalletConnectActive = false;
  return window.ethereum;
}
async function requestSignature(signer, message) {
  let timer;
  const signature = signer.signMessage(message);
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(t("walletTimeout"))), 120000);
  });
  try { return await Promise.race([signature, timeout]); }
  finally { clearTimeout(timer); }
}
async function connectWallet(method) {
  const buttons = [$("connectBrowserBtn"), $("connectWalletBtn")];
  buttons.forEach(button => { button.disabled = true; });
  try {
    setStatus(t("connecting"));
    activeProvider = await getWalletProvider(method);
    let provider = new ethers.providers.Web3Provider(activeProvider, "any");
    let network = await provider.getNetwork();
    if (Number(network.chainId) !== BSC_CHAIN_ID) {
      try {
        await activeProvider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0x38" }]
        });
      } catch (error) {
        if (error?.code === 4902) throw new Error(t("addBsc"));
        throw new Error(t("switchBsc"));
      }
      provider = new ethers.providers.Web3Provider(activeProvider, "any");
      network = await provider.getNetwork();
      if (Number(network.chainId) !== BSC_CHAIN_ID) throw new Error(t("switchBsc"));
    }
    const signer = provider.getSigner();
    const address = await signer.getAddress();
    setStatus(t("walletConnected", { address: shortWallet(address) }));
    const challenge = await api("/api/auth/challenge", { address }, "");
    const signature = await requestSignature(signer, challenge.message);
    const verified = await api("/api/auth/verify", {
      address, nonce: challenge.nonce, signature
    }, "");
    sessionToken = verified.sessionToken;
    currentWallet = verified.wallet.toLowerCase();
    $("modePanel").hidden = false;
    $("practiceBtn").hidden = true;
    setStatus(t("accessVerified"), "success");
    $("connectBrowserBtn").textContent = t("accessVerified");
    await loadStats();
  } catch (error) {
    console.error("[Eight Ball wallet]", error);
    setStatus(t("connectError", { error: error?.message || t("noWallet") }), "error");
  } finally {
    buttons.forEach(button => { button.disabled = false; });
  }
}
$("connectBrowserBtn").addEventListener("click", () => connectWallet("browser"));
$("connectWalletBtn").addEventListener("click", () => connectWallet("injected"));

function setGamePanelVisible(visible) {
  $("gamePanel").hidden = !visible;
  $("modePanel").hidden = !visible && !sessionToken;
  if (visible) $("gamePanel").scrollIntoView({ behavior: "smooth", block: "start" });
}
function startLocalMatch() {
  closeSocket();
  roomCode = "";
  localMode = true;
  gameState = createRackState();
  gameState.players = ["Local Player 1", "Local Player 2"];
  gameState.status = "active";
  $("roomCodeDisplay").textContent = "LOCAL";
  $("copyRoomBtn").hidden = true;
  $("resignBtn").hidden = true;
  $("newRackBtn").hidden = false;
  $("waitingPanel").hidden = true;
  $("gameTitle").textContent = t("practiceTitle");
  setGamePanelVisible(true);
  gameMessage(t("localReady"));
  renderGame();
}
$("practiceBtn").addEventListener("click", startLocalMatch);
$("localGameBtn").addEventListener("click", startLocalMatch);

function closeSocket() {
  if (socket) {
    try { socket.close(1000, "Leaving table"); } catch {}
  }
  socket = null;
}
async function createRoom() {
  if (!sessionToken || !currentWallet) {
    onlineStatus(t("needAuth"), "error");
    return;
  }
  $("createRoomBtn").disabled = true;
  onlineStatus(t("creating"));
  try {
    const result = await api("/api/rooms/create", {});
    roomCode = result.roomCode;
    localMode = false;
    $("roomCodeDisplay").textContent = roomCode;
    $("copyRoomBtn").hidden = false;
    $("resignBtn").hidden = false;
    $("newRackBtn").hidden = true;
    $("gameTitle").textContent = t("waitingRoom");
    $("waitingPanel").hidden = false;
    gameState = null;
    setGamePanelVisible(true);
    onlineStatus(t("roomCreated"), "success");
    await connectRoom();
  } catch (error) {
    onlineStatus(t("apiError", { error: error.message }), "error");
  } finally {
    $("createRoomBtn").disabled = false;
  }
}
async function joinRoom() {
  if (!sessionToken || !currentWallet) {
    onlineStatus(t("needAuth"), "error");
    return;
  }
  const code = $("roomCodeInput").value.trim().toUpperCase();
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) {
    onlineStatus(t("noRoom"), "error");
    return;
  }
  $("joinRoomBtn").disabled = true;
  onlineStatus(t("joining"));
  try {
    await api("/api/rooms/join", { roomCode: code });
    roomCode = code;
    localMode = false;
    $("roomCodeDisplay").textContent = roomCode;
    $("copyRoomBtn").hidden = false;
    $("resignBtn").hidden = false;
    $("newRackBtn").hidden = true;
    $("waitingPanel").hidden = false;
    $("gameTitle").textContent = t("waitingRoom");
    setGamePanelVisible(true);
    onlineStatus(t("roomJoined"), "success");
    await connectRoom();
  } catch (error) {
    onlineStatus(t("apiError", { error: error.message }), "error");
  } finally {
    $("joinRoomBtn").disabled = false;
  }
}
$("createRoomBtn").addEventListener("click", createRoom);
$("joinRoomBtn").addEventListener("click", joinRoom);
$("roomCodeInput").addEventListener("input", event => {
  event.target.value = event.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, "").slice(0, 6);
});
$("copyRoomBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(roomCode);
    onlineStatus(t("copyDone"), "success");
  } catch {
    onlineStatus(t("copyFailed"), "error");
  }
});

async function connectRoom() {
  if (!roomCode) return;
  closeSocket();
  onlineStatus(t("connectingRoom"));
  const ticket = await api("/api/rooms/" + roomCode + "/ticket", {});
  socket = new WebSocket(ticket.socketUrl);
  socket.addEventListener("open", () => {
    onlineStatus(t("connectingRoom"), "success");
  });
  socket.addEventListener("message", event => {
    let payload;
    try { payload = JSON.parse(event.data); } catch { return; }
    if (payload.type === "error") {
      gameMessage(payload.error || t("socketError"), "error");
      return;
    }
    if (!payload.game) return;
    const updated = payload.game;
    if (animating) pendingAuthoritative = updated;
    else gameState = updated.state;
    $("waitingPanel").hidden = updated.status !== "waiting";
    $("gameTitle").textContent = updated.status === "waiting" ? t("waitingRoom") :
      updated.status === "finished" ? t("gameFinished") : t("title");
    if (payload.message) gameMessage(payload.message);
    renderGame(updated);
  });
  socket.addEventListener("error", () => {
    onlineStatus(t("socketError"), "error");
  });
  socket.addEventListener("close", event => {
    if (event.code !== 1000) onlineStatus(t("socketError"), "error");
  });
}
function sendSocket(action) {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    gameMessage(t("socketError"), "error");
    return false;
  }
  socket.send(JSON.stringify(action));
  return true;
}
$("resignBtn").addEventListener("click", () => {
  if (!roomCode || !confirm(t("resignConfirm"))) return;
  sendSocket({ type: "resign" });
});
$("exitBtn").addEventListener("click", () => {
  closeSocket();
  gameState = null;
  roomCode = "";
  localMode = false;
  visualBalls = null;
  pendingAuthoritative = null;
  setGamePanelVisible(false);
  if (sessionToken) $("modePanel").hidden = false;
  $("gameTitle").textContent = t("waitingRoom");
});
$("newRackBtn").addEventListener("click", () => {
  if (!localMode) return;
  gameState = createRackState();
  gameState.players = ["Local Player 1", "Local Player 2"];
  gameMessage(t("newRackLocal"));
  renderGame();
});

function mapPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  const displayX = (event.clientX - bounds.left) * (canvas.width / bounds.width);
  const displayY = (event.clientY - bounds.top) * (canvas.height / bounds.height);
  return displayPointToTable(displayX, displayY, canvas.height > canvas.width);
}
canvas.addEventListener("pointermove", event => {
  pointer = mapPoint(event);
  if (gameState && gameState.ballInHand) drawTable();
});
canvas.addEventListener("pointerup", event => {
  if (!gameState || gameState.status !== "active" || animating) return;
  if (!localMode && !isMyTurn()) {
    gameMessage(t("notYourTurn"), "error");
    return;
  }
  const point = mapPoint(event);
  if (gameState.ballInHand) {
    if (localMode) {
      const result = placeCueBall(gameState, point.x, point.y);
      if (!result.ok) {
        gameMessage(t("invalidPlace"), "error");
        return;
      }
      gameState = result.state;
      gameMessage(t("chooseAim"));
      renderGame();
    } else {
      sendSocket({ type: "place-cue", x: point.x, y: point.y });
    }
    return;
  }
  const cue = gameState.balls.find(ball => ball.number === 0);
  if (!cue || cue.potted) return;
  aimAngle = Math.atan2(point.y - cue.y, point.x - cue.x);
  drawTable();
  gameMessage(t("aimAndShoot"));
});
function isMyTurn() {
  if (localMode) return true;
  return !!gameState && !!currentWallet &&
    String(gameState.players?.[gameState.turn] || "").toLowerCase() === currentWallet;
}

$("powerRange").addEventListener("input", event => {
  $("powerValue").textContent = event.target.value + "%";
});
function animateFrames(frames, events = []) {
  if (!Array.isArray(frames) || frames.length < 2) return Promise.resolve();
  const soundFrames = mapCueBallEvents(events, frames.length);
  animating = true;
  $("shootBtn").disabled = true;
  return new Promise(resolve => {
    let index = 0;
    let last = 0;
    const frame = timestamp => {
      if (!last || timestamp - last >= 22) {
        visualBalls = frames[index];
        drawTable();
        cueBallAudio.playEvents(soundFrames[index] || null);
        index += 1;
        last = timestamp;
      }
      if (index < frames.length) requestAnimationFrame(frame);
      else {
        visualBalls = null;
        animating = false;
        resolve();
      }
    };
    requestAnimationFrame(frame);
  });
}
async function shoot() {
  if (!gameState || gameState.status !== "active" || animating) return;
  if (!localMode && !isMyTurn()) {
    gameMessage(t("notYourTurn"), "error");
    return;
  }
  if (gameState.ballInHand) {
    gameMessage(t("foulCall"), "error");
    return;
  }
  const power = Number($("powerRange").value) / 100;
  const calledPocket = Number($("calledPocket").value);
  const action = { angle: aimAngle, power, calledPocket };
  const predicted = simulateShot(gameState, action, { captureFrames: true });
  if (!predicted.ok) {
    gameMessage(predicted.error || t("apiError", { error: "invalid shot" }), "error");
    return;
  }

  if (localMode) {
    const outcome = applyShotOutcome(gameState, predicted, gameState.turn, calledPocket);
    cueBallAudio.playCue(power);
    await animateFrames(predicted.frames, predicted.events);
    gameState = outcome.state;
    gameState.players = ["Local Player 1", "Local Player 2"];
    renderGame();
    if (gameState.status === "finished") {
      gameMessage(t("localWin", { player: gameState.winner + 1 }), "success");
    } else {
      gameMessage(outcome.message || t("aimAndShoot"));
    }
    return;
  }

  if (!sendSocket({ type: "shot", angle: action.angle, power: action.power, calledPocket })) return;
  cueBallAudio.playCue(power);
  gameMessage(t("shotSent"));
  await animateFrames(predicted.frames, predicted.events);
  if (pendingAuthoritative) {
    gameState = pendingAuthoritative.state;
    const finalGame = pendingAuthoritative;
    pendingAuthoritative = null;
    renderGame(finalGame);
  }
  $("shootBtn").disabled = !gameState || gameState.status !== "active" || !isMyTurn();
}
$("shootBtn").addEventListener("click", shoot);
$("placeCueBtn").addEventListener("click", () => {
  gameMessage(t("foulCall"));
  canvas.scrollIntoView({ behavior: "smooth", block: "center" });
});

function drawRoundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}
function drawBall(ball) {
  if (ball.potted) return;
  const radius = 12;
  const number = ball.number;
  const color = number === 0 ? "#f8f8ed" : ballColor(number);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.62)";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  const gradient = ctx.createRadialGradient(ball.x - 4, ball.y - 5, 1, ball.x, ball.y, radius + 1);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(.24, color);
  gradient.addColorStop(1, number === 0 ? "#d9ded5" : "#161616");
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.shadowColor = "transparent";
  if (number >= 9) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, radius - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#f4f2e8";
    ctx.fillRect(ball.x - radius, ball.y - 4, radius * 2, 8);
    ctx.restore();
  }
  if (number > 0) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = "#f6f5ea";
    ctx.fill();
    ctx.fillStyle = "#10110e";
    ctx.font = "bold 7px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(number), ball.x, ball.y + .5);
  } else {
    ctx.beginPath();
    ctx.arc(ball.x - 4, ball.y - 4, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.82)";
    ctx.fill();
  }
  ctx.restore();
}
function drawGuideSegments(segments, color, width = 2) {
  if (!Array.isArray(segments) || segments.length === 0) return;
  ctx.save();
  ctx.setLineDash([10, 7]);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const segment of segments) {
    ctx.moveTo(segment.from.x, segment.from.y);
    ctx.lineTo(segment.to.x, segment.to.y);
  }
  ctx.stroke();
  ctx.restore();
}
function drawTable() {
  const portrait = canvas.height > canvas.width;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (portrait) ctx.setTransform(0, 1, -1, 0, 500, 0);
  const width = 1000;
  const height = 500;

  const wood = ctx.createLinearGradient(0, 0, width, height);
  wood.addColorStop(0, "#84572e");
  wood.addColorStop(.22, "#422918");
  wood.addColorStop(.52, "#1c120b");
  wood.addColorStop(.82, "#6a4323");
  wood.addColorStop(1, "#26180e");
  drawRoundedRect(ctx, 10, 10, 980, 480, 28);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.strokeStyle = "rgba(235,197,126,.62)";
  ctx.lineWidth = 3;
  ctx.stroke();

  const cushion = ctx.createLinearGradient(0, 38, 0, 462);
  cushion.addColorStop(0, "#153d2a");
  cushion.addColorStop(.5, "#061d13");
  cushion.addColorStop(1, "#24573a");
  drawRoundedRect(ctx, 37, 37, 926, 426, 20);
  ctx.fillStyle = cushion;
  ctx.fill();

  const felt = ctx.createRadialGradient(440, 190, 25, 500, 250, 660);
  felt.addColorStop(0, "#147347");
  felt.addColorStop(.48, "#0b5b39");
  felt.addColorStop(1, "#063b27");
  drawRoundedRect(ctx, 70, 70, 860, 360, 12);
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.save();
  drawRoundedRect(ctx, 70, 70, 860, 360, 12);
  ctx.clip();
  // Fine, low-contrast fibres create a soft velvet cloth texture without external images.
  for (let i = 0; i < 175; i += 1) {
    const y = 74 + ((i * 43) % 350);
    const x = 74 + ((i * 137) % 850);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 25 + (i % 19), y + ((i % 3) - 1) * 1.1);
    ctx.strokeStyle = i % 2 ? "rgba(196,240,190,.035)" : "rgba(0,13,7,.055)";
    ctx.lineWidth = i % 4 === 0 ? 1.4 : .7;
    ctx.stroke();
  }
  const shade = ctx.createLinearGradient(0, 70, 0, 430);
  shade.addColorStop(0, "rgba(0,0,0,.16)");
  shade.addColorStop(.22, "rgba(0,0,0,0)");
  shade.addColorStop(.8, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(0,0,0,.18)");
  ctx.fillStyle = shade;
  ctx.fillRect(70, 70, 860, 360);
  ctx.restore();

  ctx.strokeStyle = "rgba(182,224,172,.16)";
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, 83, 83, 834, 334, 9);
  ctx.stroke();

  const pocketCenters = [[78,78],[500,78],[922,78],[78,422],[500,422],[922,422]];
  for (const [x, y] of pocketCenters) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.8)";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#020604";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(185,146,91,.38)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  const balls = visualBalls || gameState?.balls || [];
  const cue = balls.find(ball => ball.number === 0 && !ball.potted);
  if (cue && gameState?.status === "active" && !gameState.ballInHand && !animating) {
    ctx.save();
    const guides = traceAimPaths({ balls }, aimAngle);
    drawGuideSegments(guides.primary, "rgba(255,255,235,.72)", 2.2);
    drawGuideSegments(guides.objectBall, "rgba(255,211,125,.9)", 2.2);
    drawGuideSegments(guides.cueBall, "rgba(157,222,230,.86)", 2);
    const stickX = cue.x - Math.cos(aimAngle) * 78;
    const stickY = cue.y - Math.sin(aimAngle) * 78;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#9c6a3b";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(stickX, stickY);
    ctx.lineTo(cue.x - Math.cos(aimAngle) * 17, cue.y - Math.sin(aimAngle) * 17);
    ctx.stroke();
    ctx.strokeStyle = "#e7d4a9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cue.x - Math.cos(aimAngle) * 22, cue.y - Math.sin(aimAngle) * 22);
    ctx.lineTo(cue.x - Math.cos(aimAngle) * 15, cue.y - Math.sin(aimAngle) * 15);
    ctx.stroke();
    ctx.restore();
  }
  balls.forEach(drawBall);

  if (gameState?.ballInHand && pointer) {
    const previewOk = canPlaceCueBall(gameState, pointer.x, pointer.y);
    ctx.save();
    ctx.globalAlpha = 0.72;
    const ghost = ctx.createRadialGradient(pointer.x - 4, pointer.y - 5, 1, pointer.x, pointer.y, 13);
    ghost.addColorStop(0, "#ffffff");
    ghost.addColorStop(1, "#c7d1c5");
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = ghost;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 15, 0, Math.PI * 2);
    ctx.strokeStyle = previewOk ? "rgba(180,245,170,.95)" : "rgba(255,130,120,.95)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
  }
}
function syncCanvasOrientation() {
  const size = getCanvasDimensions(portraitQuery.matches);
  if (canvas.width !== size.width || canvas.height !== size.height) {
    canvas.width = size.width;
    canvas.height = size.height;
    pointer = null;
  }
  updatePocketLabels();
  drawTable();
}
window.addEventListener("resize", syncCanvasOrientation, { passive: true });
if (typeof portraitQuery.addEventListener === "function") {
  portraitQuery.addEventListener("change", syncCanvasOrientation);
} else {
  portraitQuery.addListener(syncCanvasOrientation);
}

function renderGame(serverGame = null) {
  const state = serverGame?.state || gameState;
  if (!state) return;
  $("waitingPanel").hidden = serverGame?.status !== "waiting";
  const players = serverGame?.players || state.players || [];
  const turn = state.turn || 0;
  for (let index = 0; index < 2; index += 1) {
    const name = localMode ? "Local Player " + (index + 1) : shortWallet(players[index]);
    $("playerName" + index).textContent = name || (index === 0 ? "Player 1" : "Player 2");
    const group = state.groups?.[index];
    $("playerGroup" + index).textContent = group === "solid" ? t("groupSolid") :
      group === "stripe" ? t("groupStripe") : t("openTable");
    $("playerSeat" + index).classList.toggle("active", index === turn && state.status === "active");
  }
  $("turnText").textContent = state.status === "finished"
    ? t("gameFinished")
    : localMode ? "Local Player " + (turn + 1) : (isMyTurn() ? t("yourTurn") : t("opponentTurn"));
  $("turnDot").style.background = turn === 0 ? "#f4d21f" : "#57a9ef";
  $("placeCueBtn").hidden = !state.ballInHand;
  $("shootBtn").disabled = state.status !== "active" || state.ballInHand || animating ||
    (!localMode && !isMyTurn()) || serverGame?.status === "waiting";
  $("shootBtn").hidden = state.ballInHand || serverGame?.status === "waiting";
  $("placeCueBtn").disabled = !localMode && !isMyTurn();
  if (state.ballInHand) gameMessage(t("foulCall"));
  if (state.status === "finished") {
    const won = localMode ? "local" : state.winner === (players.findIndex(wallet => String(wallet).toLowerCase() === currentWallet));
    if (localMode) gameMessage(t("localWin", { player: state.winner + 1 }), "success");
    else gameMessage(won ? t("win") : t("loss"), won ? "success" : "error");
  }
  drawTable();
}
$("powerValue").textContent = $("powerRange").value + "%";
syncCanvasOrientation();

async function loadStats() {
  if (!sessionToken) return;
  $("statsPanel").hidden = false;
  $("statsStatus").textContent = t("statsLoading");
  try {
    const result = await api("/api/stats/me");
    const stats = result.stats || {};
    $("statsWins").textContent = stats.wins || 0;
    $("statsLosses").textContent = stats.losses || 0;
    $("statsGames").textContent = stats.games || 0;
    $("statsStatus").textContent = "";
  } catch (error) {
    $("statsStatus").textContent = t("statsError");
  }
}
