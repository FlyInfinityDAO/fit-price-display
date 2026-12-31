import {
  CHAIN_ID, CHAIN_ID_HEX, CHAIN_NAME, NETWORK100_ADDRESS, NETWORK100_FOUNDER, RPC_URLS,
  EXPLORER_URL, RESULT_API_URL, GAME_CONFIGS, gameById, shortenAddress
} from "./config.mjs";

const TEXT = {
  en: {
    pageTitle:"Daily Leagues", pageSubtitle:"Every day, two confirmed winners with USDT prizes up to $300.", testnetChip:"BNB Smart Chain Testnet · chain ID 97", utcChip:"UTC schedule · on-chain registration", actionsEyebrow:"ON-CHAIN PLAYER ACTIONS", actionsHeading:"League participation", scheduleHeading:"Seven games. One contract.", resultHeading:"Official result authority", importantHeading:"Important", earnedLabel:"Earned prizes", claimedLabel:"Claimed prizes", leaguesJoinedLabel:"Leagues joined", firstPlacesLabel:"First places", secondPlacesLabel:"Second places", footerCopy:"Daily schedule and player actions are read from the Fly Infinity Game contract. Official outcomes require server-side validation.",
    connect:"Connect wallet", connected:"Connected", connecting:"Connecting…",
    refresh:"Refresh on-chain data", register:"Register for today", start:"Start today's league",
    finalize:"Finalize random selection", sync:"Sync prize funding", claim:"Claim prize",
    disconnected:"Wallet not connected", connectedAs:"Connected wallet",
    ownerYes:"Active Network100 Owner", ownerNo:"Wallet is not an active Network100 Owner",
    gameContract:"Game contract", network100:"Network100 contract", network:"Network",
    status:"Contract status", notLinked:"Game contract is not linked to Network100 yet.",
    deployed:"Game contract detected", loading:"Loading on-chain state…",
    registration:"Registration", opens:"Opens", closes:"Closes", startCloses:"Start window closes",
    candidates:"Registered candidates", capacity:"Required players", prizeReserve:"Available prize reserve",
    actualBalance:"Game contract token balance", token:"Prize token", todayGame:"Today's game",
    league:"Today's league", leagueId:"League ID", leagueStatus:"League status", noLeague:"No league created for today",
    registerOpen:"Registration is open", registerClosed:"Registration is closed",
    startOpen:"League start window is open", startClosed:"League start window is closed",
    waiting:"Waiting for the daily window", selectionPending:"Random selection pending",
    inProgress:"Tournament in progress", finalized:"Result finalized", cancelled:"Cancelled",
    statusNone:"Not created", statusSelection:"Selection pending", statusProgress:"In progress",
    statusFinalized:"Finalized", statusCancelled:"Cancelled",
    roster:"Selected roster", registered:"Registered candidates (public on-chain list)",
    first:"First recipient", second:"Second recipient", pool:"League prize pool",
    claimable:"Your claimable prize", lifetime:"Lifetime prize cap per Network100 Owner",
    noContract:"The Game contract is not available on this network yet.",
    noWallet:"Connect a wallet to use player transactions.",
    notOwner:"Only active Network100 Owners can register or start the league.",
    signOnly:"Official results are accepted only with the Cloudflare result-signing key. A browser cannot declare winners.",
    modeNote:"Only league matches created and recorded by the official tournament service can qualify. CPU, local practice and private rooms do not count.",
    schedule:"Weekly schedule", capacityFormat:"players", matchFormat:"per match",
    payout:"Payout split", openGame:"Open game", portalNote:"The league runs only after the required roster size is reached and an eligible Network100 Owner starts it during the contract window. The displayed prize asset and amount come from the deployed contract; a testnet token is not USDT.",
    explorer:"Open in BscScan", readOnly:"Read-only connection", account:"Player account",
    resultAuthority:"Result signer", keyAuthority:"Key-rotation authority", serviceStatus:"Cloudflare service", serviceSigner:"Cloudflare signer EOA", signerMatch:"Signer verification", cloudflareSignerUnavailable:"Cloudflare signer address is unavailable. Check the Worker health endpoint.", mustMatchCloudflareSigner:"The new on-chain signer must match the configured Cloudflare EOA.", serviceReady:"Ready to sign and relay", servicePending:"Configured; Game contract not linked or signer not synchronized", serviceUnavailable:"Service unavailable", gameNotLinked:"Game contract not linked", signerMatched:"Matches the on-chain signer", signerMismatch:"Does not match the on-chain signer",
    networkAdminTitle:"One-time Network100 Game link", networkAdminDesc:"Founder-only operation. The Game contract must already be deployed on BNB Smart Chain Testnet.", linkGameContract:"Link Game contract", founderOnly:"Only the configured Network100 Founder can link the Game contract.", adminTitle:"Authorized result-signer management", signerPlaceholder:"New signer EOA address",
    rotate:"Rotate result signer", transaction:"Transaction submitted…", success:"Transaction confirmed.",
    noClaim:"No prize is currently available to claim.", gameModePending:"League match integration pending",
    practiceOnly:"Practice-only page; no official online league match service yet.",
    weekday:["","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"]
  },
  fa: {
    pageTitle:"لیگ‌های روزانه", pageSubtitle:"هر روز دو برنده قطعی با پاداش تتر تا سقف 300$", testnetChip:"شبکه آزمایشی BNB Smart Chain · شناسه ۹۷", utcChip:"برنامه بر اساس UTC · ثبت‌نام آن‌چین", actionsEyebrow:"عملیات بازیکنان روی زنجیره", actionsHeading:"شرکت در لیگ", scheduleHeading:"هفت بازی، یک قرارداد", resultHeading:"مرجع نتیجه رسمی", importantHeading:"نکته مهم", earnedLabel:"کل جوایز کسب‌شده", claimedLabel:"جوایز دریافت‌شده", leaguesJoinedLabel:"تعداد لیگ‌های شرکت‌کرده", firstPlacesLabel:"مقام‌های اول", secondPlacesLabel:"مقام‌های دوم", footerCopy:"برنامه روزانه و عملیات بازیکنان از قرارداد Fly Infinity Game خوانده می‌شود. نتایج رسمی باید در سرویس سمت سرور اعتبارسنجی شوند.",
    connect:"اتصال کیف پول", connected:"متصل شد", connecting:"در حال اتصال…",
    refresh:"به‌روزرسانی اطلاعات آن‌چین", register:"ثبت‌نام در لیگ امروز", start:"شروع لیگ امروز",
    finalize:"نهایی‌کردن انتخاب تصادفی", sync:"همگام‌سازی ذخیره جوایز", claim:"دریافت جایزه",
    disconnected:"کیف پول متصل نیست", connectedAs:"کیف پول متصل",
    ownerYes:"مالک فعال Network100", ownerNo:"این کیف پول مالک فعال Network100 نیست",
    gameContract:"قرارداد Game", network100:"قرارداد Network100", network:"شبکه",
    status:"وضعیت قرارداد", notLinked:"قرارداد Game هنوز به Network100 متصل نشده است.",
    deployed:"قرارداد Game شناسایی شد", loading:"در حال خواندن اطلاعات آن‌چین…",
    registration:"ثبت‌نام", opens:"شروع", closes:"پایان", startCloses:"پایان بازه شروع لیگ",
    candidates:"تعداد ثبت‌نام‌کنندگان", capacity:"ظرفیت لازم", prizeReserve:"ذخیره قابل‌استفاده جایزه",
    actualBalance:"موجودی توکن قرارداد Game", token:"دارایی جایزه", todayGame:"بازی امروز",
    league:"لیگ امروز", leagueId:"شناسه لیگ", leagueStatus:"وضعیت لیگ", noLeague:"هنوز لیگی برای امروز ساخته نشده",
    registerOpen:"ثبت‌نام باز است", registerClosed:"ثبت‌نام بسته است",
    startOpen:"بازه شروع لیگ باز است", startClosed:"بازه شروع لیگ بسته است",
    waiting:"در انتظار بازه زمانی روزانه", selectionPending:"در انتظار نهایی‌سازی انتخاب تصادفی",
    inProgress:"مسابقات در حال برگزاری", finalized:"نتیجه نهایی شده است", cancelled:"لغو شده",
    statusNone:"ایجاد نشده", statusSelection:"در انتظار انتخاب", statusProgress:"در حال برگزاری",
    statusFinalized:"نهایی شده", statusCancelled:"لغو شده",
    roster:"فهرست بازیکنان انتخاب‌شده", registered:"ثبت‌نام‌کنندگان (فهرست عمومی آن‌چین)",
    first:"برنده اول", second:"برنده دوم", pool:"مجموع جایزه لیگ",
    claimable:"جایزه قابل‌دریافت شما", lifetime:"سقف مادام‌العمر جایزه هر مالک Network100",
    noContract:"قرارداد Game هنوز روی این شبکه در دسترس نیست.",
    noWallet:"برای انجام تراکنش‌های بازیکن، کیف پول را متصل کنید.",
    notOwner:"فقط مالکان فعال Network100 می‌توانند ثبت‌نام یا لیگ را شروع کنند.",
    signOnly:"نتیجه رسمی فقط با کلید امضای Cloudflare پذیرفته می‌شود؛ مرورگر بازیکن نمی‌تواند برنده اعلام کند.",
    modeNote:"فقط مسابقاتی معتبرند که سرویس رسمی لیگ ایجاد و ثبت کند. بازی با کامپیوتر، تمرین محلی و اتاق خصوصی جزو لیگ نیست.",
    schedule:"برنامه هفتگی", capacity:"بازیکن", matchFormat:"در هر مسابقه",
    payout:"تقسیم جایزه", openGame:"ورود به بازی",
    portalNote:"لیگ زمانی اجرا می‌شود که ظرفیت لازم تکمیل و یک مالک فعال Network100 در بازه تعیین‌شده قرارداد آن را شروع کند. نوع دارایی و مقدار جایزه از قرارداد مستقرشده خوانده می‌شود؛ توکن آزمایشی شبکه تست، تتر واقعی نیست.",
    explorer:"مشاهده در BscScan", readOnly:"اتصال فقط‌خواندنی", account:"حساب بازیکن",
    resultAuthority:"امضاکننده نتیجه", keyAuthority:"اختیار چرخش کلید", serviceStatus:"وضعیت سرویس Cloudflare", serviceSigner:"کیف پول امضای Cloudflare", signerMatch:"تطبیق امضاکننده", cloudflareSignerUnavailable:"نشانی امضاکننده Cloudflare در دسترس نیست؛ وضعیت Worker را بررسی کنید.", mustMatchCloudflareSigner:"امضاکننده جدید روی زنجیره باید با EOA تنظیم‌شده در Cloudflare یکسان باشد.", serviceReady:"آماده امضا و ارسال نتیجه", servicePending:"سرویس تنظیم است؛ قرارداد Game متصل یا امضاکننده هماهنگ نشده", serviceUnavailable:"سرویس در دسترس نیست", gameNotLinked:"قرارداد Game متصل نیست", signerMatched:"با امضاکننده آن‌چین مطابقت دارد", signerMismatch:"با امضاکننده آن‌چین مطابقت ندارد",
    networkAdminTitle:"اتصال یک‌باره قرارداد Game به Network100", networkAdminDesc:"فقط برای Founder؛ قرارداد Game باید از قبل روی تست‌نت BNB مستقر شده باشد.", linkGameContract:"اتصال قرارداد Game", founderOnly:"فقط Founder تنظیم‌شده در Network100 می‌تواند قرارداد Game را متصل کند.", adminTitle:"مدیریت امضاکننده نتیجه (فقط مقام مجاز)", signerPlaceholder:"نشانی کیف پول جدید امضاکننده",
    rotate:"تغییر امضاکننده", transaction:"تراکنش ارسال شد…", success:"تراکنش تأیید شد.",
    noClaim:"در حال حاضر جایزه‌ای برای دریافت ندارید.", gameModePending:"اتصال مسابقه رسمی در دست تکمیل",
    practiceOnly:"این صفحه فعلاً فقط برای تمرین است و سرویس آنلاین لیگ ندارد.",
    weekday:["","دوشنبه","سه‌شنبه","چهارشنبه","پنج‌شنبه","جمعه","شنبه","یکشنبه"]
  },
  ar: {
    pageTitle:"الدوريات اليومية", pageSubtitle:"كل يوم فائزان مؤكّدان مع جوائز USDT تصل إلى 300 دولار.", testnetChip:"شبكة BNB التجريبية · رقم الشبكة 97", utcChip:"الجدول بتوقيت UTC · تسجيل على السلسلة", actionsEyebrow:"عمليات اللاعبين على السلسلة", actionsHeading:"المشاركة في الدوري", scheduleHeading:"سبع ألعاب، عقد واحد", resultHeading:"جهة اعتماد النتائج الرسمية", importantHeading:"مهم", earnedLabel:"إجمالي الجوائز المكتسبة", claimedLabel:"الجوائز المستلمة", leaguesJoinedLabel:"الدوريات المنضم إليها", firstPlacesLabel:"المراكز الأولى", secondPlacesLabel:"المراكز الثانية", footerCopy:"يُقرأ الجدول اليومي وإجراءات اللاعبين من عقد Fly Infinity Game. يجب التحقق من النتائج الرسمية على الخادم.",
    connect:"ربط المحفظة", connected:"متصل", connecting:"جارٍ الاتصال…", refresh:"تحديث بيانات السلسلة",
    register:"التسجيل في دوري اليوم", start:"بدء دوري اليوم", finalize:"تأكيد الاختيار العشوائي",
    sync:"مزامنة رصيد الجوائز", claim:"استلام الجائزة", disconnected:"المحفظة غير متصلة",
    connectedAs:"المحفظة المتصلة", gameContract:"عقد Game", network100:"عقد Network100",
    network:"الشبكة", status:"حالة العقد", notLinked:"لم يتم ربط عقد Game بـ Network100 بعد.",
    deployed:"تم العثور على عقد Game", loading:"جارٍ تحميل بيانات السلسلة…",
    registration:"التسجيل", opens:"يفتح", closes:"يغلق", startCloses:"إغلاق نافذة البدء",
    candidates:"المتقدمون", capacity:"العدد المطلوب", prizeReserve:"احتياطي الجوائز المتاح",
    actualBalance:"رصيد رمز عقد Game", token:"أصل الجائزة", todayGame:"لعبة اليوم",
    league:"دوري اليوم", leagueId:"رقم الدوري", leagueStatus:"حالة الدوري",
    noLeague:"لم يتم إنشاء دوري اليوم", registerOpen:"التسجيل مفتوح", registerClosed:"التسجيل مغلق",
    startOpen:"نافذة بدء الدوري مفتوحة", startClosed:"نافذة بدء الدوري مغلقة",
    waiting:"بانتظار النافذة اليومية", selectionPending:"بانتظار الاختيار العشوائي",
    inProgress:"البطولة جارية", finalized:"تم اعتماد النتيجة", cancelled:"أُلغي",
    statusNone:"غير منشأ", statusSelection:"بانتظار الاختيار", statusProgress:"جارٍ",
    statusFinalized:"نهائي", statusCancelled:"ملغي", roster:"اللاعبون المختارون",
    registered:"المسجلون (قائمة عامة على السلسلة)", first:"الفائز الأول", second:"الفائز الثاني",
    pool:"جائزة الدوري", claimable:"الجائزة المتاحة لك", lifetime:"الحد الأقصى مدى الحياة لكل مالك Network100",
    noContract:"عقد Game غير متاح على هذه الشبكة بعد.", noWallet:"اربط المحفظة لتنفيذ معاملات اللاعبين.",
    notOwner:"يمكن لمالكي Network100 النشطين فقط التسجيل أو بدء الدوري.",
    signOnly:"لا تُقبل النتائج الرسمية إلا بتوقيع Cloudflare؛ لا يمكن للمتصفح إعلان الفائز.",
    modeNote:"تُحتسب فقط مباريات الدوري التي ينشئها ويسجلها الخادم الرسمي. اللعب ضد الكمبيوتر والتدريب المحلي والغرف الخاصة غير مؤهلة.",
    schedule:"الجدول الأسبوعي", capacity:"لاعبون", matchFormat:"في كل مباراة",
    payout:"توزيع الجائزة", openGame:"افتح اللعبة",
    portalNote:"يبدأ الدوري بعد اكتمال العدد المطلوب وبدء مالك Network100 نشط له خلال نافذة العقد. أصل الجائزة وقيمتها يُقرآن من العقد؛ رمز الاختبار ليس USDT حقيقياً.",
    explorer:"افتح BscScan", readOnly:"اتصال للقراءة فقط", account:"حساب اللاعب",
    resultAuthority:"موقّع النتيجة", keyAuthority:"سلطة تدوير المفتاح", serviceStatus:"حالة خدمة Cloudflare", serviceSigner:"موقّع Cloudflare", signerMatch:"مطابقة الموقّع", cloudflareSignerUnavailable:"عنوان موقّع Cloudflare غير متاح؛ تحقق من خدمة Worker.", mustMatchCloudflareSigner:"يجب أن يطابق الموقّع الجديد عنوان EOA المضبوط في Cloudflare.", serviceReady:"جاهز لتوقيع النتائج وإرسالها", servicePending:"تم الإعداد؛ عقد Game غير مربوط أو الموقّع غير متزامن", serviceUnavailable:"الخدمة غير متاحة", gameNotLinked:"عقد Game غير مربوط", signerMatched:"يطابق الموقّع على السلسلة", signerMismatch:"لا يطابق الموقّع على السلسلة",
    networkAdminTitle:"ربط Game بـ Network100 لمرة واحدة", networkAdminDesc:"هذه العملية للمؤسس فقط؛ يجب أن يكون عقد Game منشوراً مسبقاً على شبكة اختبار BNB.", linkGameContract:"ربط عقد Game", founderOnly:"مؤسس Network100 المحدد فقط يمكنه ربط عقد Game.", adminTitle:"إدارة موقّع النتيجة (للمخول فقط)", signerPlaceholder:"عنوان محفظة الموقّع الجديد",
    rotate:"تغيير الموقّع", transaction:"تم إرسال المعاملة…", success:"تم تأكيد المعاملة.",
    noClaim:"لا توجد جائزة متاحة للاستلام حالياً.", gameModePending:"تكامل مباريات الدوري قيد الإعداد",
    practiceOnly:"هذه الصفحة للتدريب المحلي فقط ولا توجد خدمة دوري رسمية عبر الإنترنت بعد.",
    weekday:["","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"]
  },
  tr: {
    pageTitle:"Günlük Ligler", pageSubtitle:"Her gün, 300$'a kadar USDT ödülüyle iki kesin kazanan.", testnetChip:"BNB Smart Chain Testnet · zincir kimliği 97", utcChip:"UTC programı · zincir üstü kayıt", actionsEyebrow:"ZİNCİR ÜSTÜ OYUNCU İŞLEMLERİ", actionsHeading:"Lige katılım", scheduleHeading:"Yedi oyun. Tek sözleşme.", resultHeading:"Resmî sonuç yetkilisi", importantHeading:"Önemli", earnedLabel:"Kazanılan ödüller", claimedLabel:"Alınan ödüller", leaguesJoinedLabel:"Katılınan ligler", firstPlacesLabel:"Birincilikler", secondPlacesLabel:"İkincilikler", footerCopy:"Günlük program ve oyuncu işlemleri Fly Infinity Game sözleşmesinden okunur. Resmî sonuçlar sunucu tarafında doğrulanmalıdır.",
    connect:"Cüzdanı bağla", connected:"Bağlandı", connecting:"Bağlanıyor…", refresh:"Zincir verilerini yenile",
    register:"Bugünkü lige kaydol", start:"Bugünün ligini başlat", finalize:"Rastgele seçimi tamamla",
    sync:"Ödül rezervini eşitle", claim:"Ödülü al", disconnected:"Cüzdan bağlı değil",
    connectedAs:"Bağlı cüzdan", gameContract:"Game sözleşmesi", network100:"Network100 sözleşmesi",
    network:"Ağ", status:"Sözleşme durumu", notLinked:"Game sözleşmesi henüz Network100'e bağlanmadı.",
    deployed:"Game sözleşmesi bulundu", loading:"Zincir verileri yükleniyor…",
    registration:"Kayıt", opens:"Açılış", closes:"Kapanış", startCloses:"Başlatma penceresi kapanışı",
    candidates:"Kayıtlı adaylar", capacity:"Gerekli oyuncu", prizeReserve:"Kullanılabilir ödül rezervi",
    actualBalance:"Game sözleşmesi token bakiyesi", token:"Ödül varlığı", todayGame:"Bugünün oyunu",
    league:"Bugünün ligi", leagueId:"Lig kimliği", leagueStatus:"Lig durumu",
    noLeague:"Bugün için lig oluşturulmadı", registerOpen:"Kayıt açık", registerClosed:"Kayıt kapalı",
    startOpen:"Lig başlatma penceresi açık", startClosed:"Lig başlatma penceresi kapalı",
    waiting:"Günlük zaman penceresi bekleniyor", selectionPending:"Rastgele seçim bekleniyor",
    inProgress:"Turnuva devam ediyor", finalized:"Sonuç kesinleşti", cancelled:"İptal edildi",
    statusNone:"Oluşturulmadı", statusSelection:"Seçim bekleniyor", statusProgress:"Devam ediyor",
    statusFinalized:"Kesinleşti", statusCancelled:"İptal", roster:"Seçilen oyuncular",
    registered:"Kayıtlı adaylar (zincirde herkese açık)", first:"Birinci ödül sahibi", second:"İkinci ödül sahibi",
    pool:"Lig ödül havuzu", claimable:"Alınabilir ödülünüz", lifetime:"Network100 sahibi başına ömür boyu limit",
    noContract:"Game sözleşmesi henüz bu ağda kullanılamıyor.", noWallet:"Oyuncu işlemleri için cüzdanı bağlayın.",
    notOwner:"Yalnızca aktif Network100 sahipleri kaydolabilir veya ligi başlatabilir.",
    signOnly:"Resmî sonuçlar yalnızca Cloudflare imzasıyla kabul edilir. Tarayıcı kazanan ilan edemez.",
    modeNote:"Yalnızca resmî turnuva hizmetinin oluşturup kaydettiği lig maçları geçerlidir. CPU, yerel antrenman ve özel odalar sayılmaz.",
    schedule:"Haftalık program", capacity:"oyuncu", matchFormat:"maç başına",
    payout:"Ödül paylaşımı", openGame:"Oyunu aç",
    portalNote:"Lig, gerekli kadro tamamlandığında ve aktif bir Network100 sahibi sözleşme penceresinde başlattığında yürütülür. Ödül varlığı ve tutarı dağıtılan sözleşmeden okunur; test ağı tokenı gerçek USDT değildir.",
    explorer:"BscScan'de aç", readOnly:"Salt okunur bağlantı", account:"Oyuncu hesabı",
    resultAuthority:"Sonuç imzalayıcısı", keyAuthority:"Anahtar döndürme yetkilisi", serviceStatus:"Cloudflare hizmeti", serviceSigner:"Cloudflare imzalayıcı EOA", signerMatch:"İmzalayıcı doğrulaması", cloudflareSignerUnavailable:"Cloudflare imzalayıcı adresi kullanılamıyor. Worker sağlığını kontrol edin.", mustMatchCloudflareSigner:"Yeni zincir üstü imzalayıcı, yapılandırılmış Cloudflare EOA ile aynı olmalıdır.", serviceReady:"İmzalama ve zincire gönderme hazır", servicePending:"Yapılandırıldı; Game bağlı değil veya imzalayıcı eşleşmiyor", serviceUnavailable:"Hizmet kullanılamıyor", gameNotLinked:"Game sözleşmesi bağlı değil", signerMatched:"Zincirdeki imzalayıcıyla eşleşiyor", signerMismatch:"Zincirdeki imzalayıcıyla eşleşmiyor",
    networkAdminTitle:"Tek seferlik Network100 Game bağlantısı", networkAdminDesc:"Yalnızca Founder işlemi. Game sözleşmesi önce BNB Smart Chain Testnet'te dağıtılmış olmalıdır.", linkGameContract:"Game sözleşmesini bağla", founderOnly:"Game sözleşmesini yalnızca yapılandırılmış Network100 Founder bağlayabilir.", adminTitle:"Yetkili sonuç imzalayıcısı yönetimi", signerPlaceholder:"Yeni imzalayıcı EOA adresi",
    rotate:"İmzalayıcıyı değiştir", transaction:"İşlem gönderildi…", success:"İşlem onaylandı.",
    noClaim:"Şu anda alınabilecek ödül yok.", gameModePending:"Lig maç entegrasyonu beklemede",
    practiceOnly:"Bu sayfa yalnızca antrenman içindir; henüz resmî çevrimiçi lig hizmeti yoktur.",
    weekday:["","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"]
  },
  ru: {
    pageTitle:"Ежедневные лиги", pageSubtitle:"Каждый день — два подтверждённых победителя с призами USDT до 300 $.", testnetChip:"BNB Smart Chain Testnet · сеть 97", utcChip:"Расписание UTC · регистрация в блокчейне", actionsEyebrow:"ДЕЙСТВИЯ ИГРОКА В БЛОКЧЕЙНЕ", actionsHeading:"Участие в лиге", scheduleHeading:"Семь игр. Один контракт.", resultHeading:"Официальный подписант результата", importantHeading:"Важно", earnedLabel:"Всего призов заработано", claimedLabel:"Призы получены", leaguesJoinedLabel:"Лиг пройдено", firstPlacesLabel:"Первые места", secondPlacesLabel:"Вторые места", footerCopy:"Расписание и действия игроков читаются из контракта Fly Infinity Game. Официальные результаты должны проверяться на сервере.",
    connect:"Подключить кошелёк", connected:"Подключено", connecting:"Подключение…", refresh:"Обновить данные сети",
    register:"Зарегистрироваться в лиге", start:"Начать сегодняшнюю лигу", finalize:"Завершить случайный отбор",
    sync:"Синхронизировать резерв", claim:"Получить приз", disconnected:"Кошелёк не подключён",
    connectedAs:"Подключённый кошелёк", gameContract:"Контракт Game", network100:"Контракт Network100",
    network:"Сеть", status:"Статус контракта", notLinked:"Контракт Game ещё не связан с Network100.",
    deployed:"Контракт Game найден", loading:"Загрузка данных блокчейна…",
    registration:"Регистрация", opens:"Открытие", closes:"Закрытие", startCloses:"Окончание окна запуска",
    candidates:"Зарегистрированные кандидаты", capacity:"Требуемое число игроков", prizeReserve:"Доступный резерв призов",
    actualBalance:"Баланс токена контракта Game", token:"Актив приза", todayGame:"Игра дня",
    league:"Лига дня", leagueId:"ID лиги", leagueStatus:"Статус лиги",
    noLeague:"Сегодня лига не создана", registerOpen:"Регистрация открыта", registerClosed:"Регистрация закрыта",
    startOpen:"Окно запуска лиги открыто", startClosed:"Окно запуска лиги закрыто",
    waiting:"Ожидание ежедневного окна", selectionPending:"Ожидание случайного отбора",
    inProgress:"Турнир продолжается", finalized:"Результат завершён", cancelled:"Отменено",
    statusNone:"Не создана", statusSelection:"Отбор ожидается", statusProgress:"В процессе",
    statusFinalized:"Завершена", statusCancelled:"Отменена", roster:"Выбранные игроки",
    registered:"Зарегистрированные кандидаты (публичный список в сети)", first:"Первый получатель",
    second:"Второй получатель", pool:"Призовой фонд лиги", claimable:"Ваш доступный приз",
    lifetime:"Пожизненный лимит для владельца Network100", noContract:"Контракт Game пока недоступен в этой сети.",
    noWallet:"Подключите кошелёк для транзакций игрока.",
    notOwner:"Регистрироваться и запускать лигу могут только активные владельцы Network100.",
    signOnly:"Официальный результат принимается только с подписью Cloudflare; браузер не может объявить победителя.",
    modeNote:"Засчитываются только матчи, созданные и записанные официальным турнирным сервисом. CPU, локальная практика и приватные комнаты не учитываются.",
    schedule:"Недельное расписание", capacity:"игроков", matchFormat:"в матче",
    payout:"Распределение приза", openGame:"Открыть игру",
    portalNote:"Лига запускается только после набора нужного состава и старта активным владельцем Network100 в разрешённое контрактом время. Актив и сумма приза берутся из контракта; тестовый токен не является настоящим USDT.",
    explorer:"Открыть в BscScan", readOnly:"Только чтение", account:"Аккаунт игрока",
    resultAuthority:"Подписант результата", keyAuthority:"Полномочие ротации ключа", serviceStatus:"Сервис Cloudflare", serviceSigner:"Адрес подписанта Cloudflare", signerMatch:"Проверка подписанта", cloudflareSignerUnavailable:"Адрес подписанта Cloudflare недоступен. Проверьте Worker.", mustMatchCloudflareSigner:"Новый подписант в сети должен совпадать с настроенным EOA Cloudflare.", serviceReady:"Готов к подписи и отправке результата", servicePending:"Настроен; Game не подключён или подписант не синхронизирован", serviceUnavailable:"Сервис недоступен", gameNotLinked:"Контракт Game не подключён", signerMatched:"Совпадает с подписантом в сети", signerMismatch:"Не совпадает с подписантом в сети",
    networkAdminTitle:"Однократная привязка Game к Network100", networkAdminDesc:"Только для Founder. Контракт Game должен быть заранее развёрнут в BNB Smart Chain Testnet.", linkGameContract:"Привязать контракт Game", founderOnly:"Привязать Game может только указанный Founder Network100.", adminTitle:"Управление подписантом результата (только уполномоченному)", signerPlaceholder:"Адрес нового EOA-подписанта",
    rotate:"Сменить подписанта", transaction:"Транзакция отправлена…", success:"Транзакция подтверждена.",
    noClaim:"Сейчас нет доступного приза.", gameModePending:"Интеграция лиги ожидает подключения",
    practiceOnly:"Эта страница пока только для тренировки; официального онлайн-сервиса лиги ещё нет.",
    weekday:["","Понедельник","Вторник","Среда","Четверг","Пятница","Суббота","Воскресенье"]
  },
  zh: {
    pageTitle:"每日联赛", pageSubtitle:"每天两位确定获奖者，USDT 奖励最高 300 美元。", testnetChip:"BNB Smart Chain 测试网 · 链 ID 97", utcChip:"UTC 赛程 · 链上报名", actionsEyebrow:"链上玩家操作", actionsHeading:"参加联赛", scheduleHeading:"七款游戏，一个合约", resultHeading:"官方结果签名方", importantHeading:"重要提示", earnedLabel:"累计获得奖励", claimedLabel:"已领取奖励", leaguesJoinedLabel:"参加联赛数", firstPlacesLabel:"第一名次数", secondPlacesLabel:"第二名次数", footerCopy:"每日赛程和玩家操作从 Fly Infinity Game 合约读取。官方赛果必须由服务器验证。",
    connect:"连接钱包", connected:"已连接", connecting:"正在连接…", refresh:"刷新链上数据",
    register:"报名今日联赛", start:"开始今日联赛", finalize:"完成随机选人",
    sync:"同步奖池资金", claim:"领取奖励", disconnected:"钱包未连接",
    connectedAs:"已连接钱包", gameContract:"Game 合约", network100:"Network100 合约",
    network:"网络", status:"合约状态", notLinked:"Game 合约尚未连接到 Network100。",
    deployed:"已检测到 Game 合约", loading:"正在读取链上状态…",
    registration:"报名", opens:"开始", closes:"结束", startCloses:"联赛启动窗口结束",
    candidates:"已报名人数", capacity:"所需人数", prizeReserve:"可用奖励储备",
    actualBalance:"Game 合约代币余额", token:"奖励资产", todayGame:"今日游戏",
    league:"今日联赛", leagueId:"联赛编号", leagueStatus:"联赛状态",
    noLeague:"今天尚未创建联赛", registerOpen:"报名开放", registerClosed:"报名已关闭",
    startOpen:"联赛启动窗口开放", startClosed:"联赛启动窗口已关闭",
    waiting:"等待每日时间窗口", selectionPending:"等待随机选人完成",
    inProgress:"比赛进行中", finalized:"结果已确认", cancelled:"已取消",
    statusNone:"未创建", statusSelection:"等待选人", statusProgress:"进行中",
    statusFinalized:"已完成", statusCancelled:"已取消", roster:"选中的玩家",
    registered:"已报名候选人（链上公开列表）", first:"第一名奖励领取者", second:"第二名奖励领取者",
    pool:"联赛奖池", claimable:"您可领取的奖励", lifetime:"每位 Network100 所有者的终身奖励上限",
    noContract:"此网络上尚未提供 Game 合约。", noWallet:"连接钱包以执行玩家交易。",
    notOwner:"只有活跃的 Network100 所有者可以报名或启动联赛。",
    signOnly:"官方结果必须由 Cloudflare 密钥签名；浏览器不能自行宣布获胜者。",
    modeNote:"只有官方赛事服务创建并记录的联赛比赛才有效。CPU、本地练习和私人房间不计入。",
    schedule:"每周赛程", capacity:"名玩家", matchFormat:"每场",
    payout:"奖励分配", openGame:"打开游戏",
    portalNote:"只有在达到所需人数且活跃的 Network100 所有者在合约时间窗口内启动后，联赛才会进行。奖励资产和金额读取自已部署合约；测试网代币不是真实 USDT。",
    explorer:"在 BscScan 中查看", readOnly:"只读连接", account:"玩家账户",
    resultAuthority:"结果签名者", keyAuthority:"密钥轮换权限", serviceStatus:"Cloudflare 服务", serviceSigner:"Cloudflare 签名者地址", signerMatch:"签名者验证", cloudflareSignerUnavailable:"无法获取 Cloudflare 签名者地址，请检查 Worker 健康状态。", mustMatchCloudflareSigner:"新的链上签名者必须与 Cloudflare 当前配置的 EOA 地址一致。", serviceReady:"已准备好签名并提交结果", servicePending:"已配置；Game 合约尚未连接或签名者未同步", serviceUnavailable:"服务暂不可用", gameNotLinked:"Game 合约未连接", signerMatched:"与链上签名者匹配", signerMismatch:"与链上签名者不匹配",
    networkAdminTitle:"一次性连接 Network100 与 Game 合约", networkAdminDesc:"仅限 Founder 操作；必须先在 BNB Smart Chain 测试网上部署 Game 合约。", linkGameContract:"连接 Game 合约", founderOnly:"只有配置的 Network100 Founder 可以连接 Game 合约。", adminTitle:"结果签名者管理（仅授权账户）", signerPlaceholder:"新签名者 EOA 地址",
    rotate:"轮换签名者", transaction:"交易已发送…", success:"交易已确认。",
    noClaim:"目前没有可领取的奖励。", gameModePending:"联赛比赛集成待完成",
    practiceOnly:"此页面目前仅供练习，尚无官方在线联赛服务。",
    weekday:["","星期一","星期二","星期三","星期四","星期五","星期六","星期日"]
  },
  es: {
    pageTitle:"Ligas diarias", pageSubtitle:"Cada día, dos ganadores confirmados con premios USDT de hasta 300 $.", testnetChip:"BNB Smart Chain Testnet · cadena 97", utcChip:"Horario UTC · registro on-chain", actionsEyebrow:"ACCIONES DEL JUGADOR ON-CHAIN", actionsHeading:"Participación en la liga", scheduleHeading:"Siete juegos. Un contrato.", resultHeading:"Autoridad del resultado oficial", importantHeading:"Importante", earnedLabel:"Premios obtenidos", claimedLabel:"Premios reclamados", leaguesJoinedLabel:"Ligas disputadas", firstPlacesLabel:"Primeros puestos", secondPlacesLabel:"Segundos puestos", footerCopy:"El calendario diario y las acciones del jugador se leen del contrato Fly Infinity Game. Los resultados oficiales deben validarse en el servidor.",
    connect:"Conectar cartera", connected:"Conectada", connecting:"Conectando…", refresh:"Actualizar datos on-chain",
    register:"Inscribirse en la liga de hoy", start:"Iniciar la liga de hoy", finalize:"Finalizar selección aleatoria",
    sync:"Sincronizar reserva de premios", claim:"Reclamar premio", disconnected:"Cartera no conectada",
    connectedAs:"Cartera conectada", gameContract:"Contrato Game", network100:"Contrato Network100",
    network:"Red", status:"Estado del contrato", notLinked:"El contrato Game aún no está vinculado a Network100.",
    deployed:"Contrato Game detectado", loading:"Cargando datos on-chain…",
    registration:"Inscripción", opens:"Abre", closes:"Cierra", startCloses:"Cierre de inicio",
    candidates:"Candidatos registrados", capacity:"Jugadores necesarios", prizeReserve:"Reserva disponible de premios",
    actualBalance:"Saldo del token del contrato Game", token:"Activo del premio", todayGame:"Juego de hoy",
    league:"Liga de hoy", leagueId:"ID de liga", leagueStatus:"Estado de la liga",
    noLeague:"No se ha creado una liga hoy", registerOpen:"Inscripción abierta", registerClosed:"Inscripción cerrada",
    startOpen:"Ventana de inicio abierta", startClosed:"Ventana de inicio cerrada",
    waiting:"Esperando la ventana diaria", selectionPending:"Selección aleatoria pendiente",
    inProgress:"Torneo en curso", finalized:"Resultado finalizado", cancelled:"Cancelada",
    statusNone:"No creada", statusSelection:"Selección pendiente", statusProgress:"En curso",
    statusFinalized:"Finalizada", statusCancelled:"Cancelada", roster:"Participantes seleccionados",
    registered:"Candidatos inscritos (lista pública on-chain)", first:"Primer ganador", second:"Segundo ganador",
    pool:"Premio de la liga", claimable:"Tu premio reclamable", lifetime:"Límite de premio de por vida por Owner de Network100",
    noContract:"El contrato Game todavía no está disponible en esta red.", noWallet:"Conecta una cartera para realizar transacciones.",
    notOwner:"Solo los Owners activos de Network100 pueden inscribirse o iniciar la liga.",
    signOnly:"Los resultados oficiales solo se aceptan con firma de Cloudflare; el navegador no puede declarar ganadores.",
    modeNote:"Solo cuentan las partidas creadas y registradas por el servicio oficial del torneo. CPU, práctica local y salas privadas no cuentan.",
    schedule:"Calendario semanal", capacity:"jugadores", matchFormat:"por partida",
    payout:"Reparto del premio", openGame:"Abrir juego",
    portalNote:"La liga solo se ejecuta al alcanzar el cupo requerido y cuando un Owner activo de Network100 la inicia dentro de la ventana del contrato. El activo y el importe se leen del contrato; un token de prueba no es USDT real.",
    explorer:"Abrir en BscScan", readOnly:"Conexión de solo lectura", account:"Cuenta del jugador",
    resultAuthority:"Firmante del resultado", keyAuthority:"Autoridad de rotación de claves", serviceStatus:"Servicio Cloudflare", serviceSigner:"Firmante EOA de Cloudflare", signerMatch:"Verificación del firmante", cloudflareSignerUnavailable:"La dirección del firmante de Cloudflare no está disponible. Comprueba el Worker.", mustMatchCloudflareSigner:"El nuevo firmante on-chain debe coincidir con el EOA configurado en Cloudflare.", serviceReady:"Listo para firmar y enviar resultados", servicePending:"Configurado; Game no está vinculado o el firmante no coincide", serviceUnavailable:"Servicio no disponible", gameNotLinked:"Contrato Game no vinculado", signerMatched:"Coincide con el firmante on-chain", signerMismatch:"No coincide con el firmante on-chain",
    networkAdminTitle:"Vinculación única de Game con Network100", networkAdminDesc:"Solo para el Founder. El contrato Game debe estar desplegado previamente en BNB Smart Chain Testnet.", linkGameContract:"Vincular contrato Game", founderOnly:"Solo el Founder configurado de Network100 puede vincular el contrato Game.", adminTitle:"Gestión del firmante de resultados (solo autorizado)", signerPlaceholder:"Dirección EOA del nuevo firmante",
    rotate:"Rotar firmante", transaction:"Transacción enviada…", success:"Transacción confirmada.",
    noClaim:"No hay ningún premio disponible para reclamar.", gameModePending:"Integración de partidas de liga pendiente",
    practiceOnly:"Esta página es solo de práctica; todavía no hay un servicio oficial de liga en línea.",
    weekday:["","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"]
  },
  pt: {
    pageTitle:"Ligas diárias", pageSubtitle:"Todos os dias, dois vencedores confirmados com prémios USDT até 300 $.", testnetChip:"BNB Smart Chain Testnet · cadeia 97", utcChip:"Calendário UTC · inscrição on-chain", actionsEyebrow:"AÇÕES DO JOGADOR ON-CHAIN", actionsHeading:"Participação na liga", scheduleHeading:"Sete jogos. Um contrato.", resultHeading:"Autoridade do resultado oficial", importantHeading:"Importante", earnedLabel:"Prémios ganhos", claimedLabel:"Prémios reclamados", leaguesJoinedLabel:"Ligas disputadas", firstPlacesLabel:"Primeiros lugares", secondPlacesLabel:"Segundos lugares", footerCopy:"O calendário diário e as ações dos jogadores são lidos do contrato Fly Infinity Game. Os resultados oficiais devem ser validados no servidor.",
    connect:"Conectar carteira", connected:"Conectada", connecting:"Conectando…", refresh:"Atualizar dados on-chain",
    register:"Inscrever-se na liga de hoje", start:"Iniciar a liga de hoje", finalize:"Finalizar seleção aleatória",
    sync:"Sincronizar reserva de prémios", claim:"Reivindicar prémio", disconnected:"Carteira não conectada",
    connectedAs:"Carteira conectada", gameContract:"Contrato Game", network100:"Contrato Network100",
    network:"Rede", status:"Estado do contrato", notLinked:"O contrato Game ainda não está vinculado à Network100.",
    deployed:"Contrato Game detectado", loading:"A carregar dados on-chain…",
    registration:"Inscrição", opens:"Abre", closes:"Fecha", startCloses:"Fecho da janela de início",
    candidates:"Candidatos inscritos", capacity:"Jogadores necessários", prizeReserve:"Reserva disponível de prémios",
    actualBalance:"Saldo do token do contrato Game", token:"Ativo do prémio", todayGame:"Jogo de hoje",
    league:"Liga de hoje", leagueId:"ID da liga", leagueStatus:"Estado da liga",
    noLeague:"Ainda não foi criada uma liga hoje", registerOpen:"Inscrição aberta", registerClosed:"Inscrição encerrada",
    startOpen:"Janela de início aberta", startClosed:"Janela de início encerrada",
    waiting:"A aguardar a janela diária", selectionPending:"Seleção aleatória pendente",
    inProgress:"Torneio em andamento", finalized:"Resultado finalizado", cancelled:"Cancelada",
    statusNone:"Não criada", statusSelection:"Seleção pendente", statusProgress:"Em andamento",
    statusFinalized:"Finalizada", statusCancelled:"Cancelada", roster:"Jogadores selecionados",
    registered:"Candidatos inscritos (lista pública on-chain)", first:"Primeiro vencedor", second:"Segundo vencedor",
    pool:"Prémio da liga", claimable:"O seu prémio disponível", lifetime:"Limite vitalício por Owner da Network100",
    noContract:"O contrato Game ainda não está disponível nesta rede.", noWallet:"Conecte uma carteira para realizar transações.",
    notOwner:"Apenas Owners ativos da Network100 podem inscrever-se ou iniciar a liga.",
    signOnly:"Resultados oficiais só são aceites com assinatura Cloudflare; o navegador não pode declarar vencedores.",
    modeNote:"Só contam partidas criadas e registadas pelo serviço oficial do torneio. CPU, treino local e salas privadas não contam.",
    schedule:"Calendário semanal", capacity:"jogadores", matchFormat:"por partida",
    payout:"Divisão do prémio", openGame:"Abrir jogo",
    portalNote:"A liga só decorre quando a capacidade exigida é atingida e um Owner ativo da Network100 a inicia dentro da janela do contrato. O ativo e o montante são lidos do contrato; um token de teste não é USDT real.",
    explorer:"Abrir no BscScan", readOnly:"Ligação somente leitura", account:"Conta do jogador",
    resultAuthority:"Assinante do resultado", keyAuthority:"Autoridade de rotação de chave", serviceStatus:"Serviço Cloudflare", serviceSigner:"Assinante EOA da Cloudflare", signerMatch:"Verificação do assinante", cloudflareSignerUnavailable:"O endereço do assinante Cloudflare não está disponível. Verifique o Worker.", mustMatchCloudflareSigner:"O novo assinante on-chain deve corresponder ao EOA configurado na Cloudflare.", serviceReady:"Pronto para assinar e enviar resultados", servicePending:"Configurado; Game não está ligado ou o assinante não coincide", serviceUnavailable:"Serviço indisponível", gameNotLinked:"Contrato Game não ligado", signerMatched:"Corresponde ao assinante on-chain", signerMismatch:"Não corresponde ao assinante on-chain",
    networkAdminTitle:"Ligação única do Game à Network100", networkAdminDesc:"Operação exclusiva do Founder. O contrato Game deve estar previamente implantado na BNB Smart Chain Testnet.", linkGameContract:"Ligar contrato Game", founderOnly:"Apenas o Founder configurado da Network100 pode ligar o contrato Game.", adminTitle:"Gestão do assinante do resultado (apenas autorizado)", signerPlaceholder:"Endereço EOA do novo assinante",
    rotate:"Rodar assinante", transaction:"Transação enviada…", success:"Transação confirmada.",
    noClaim:"Não há prémio disponível para reclamar.", gameModePending:"Integração de partidas da liga pendente",
    practiceOnly:"Esta página é apenas para treino; ainda não existe serviço oficial de liga online.",
    weekday:["","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado","Domingo"]
  }
};

const $ = (id) => document.getElementById(id);
const state = {
  readProvider: null, walletProvider: null, web3Provider: null, signer: null,
  wallet: null, network100: null, game: null, token: null, gameAddress: null,
  tokenDecimals: 18, tokenSymbol: "FITD", latestBlockTime: 0, connected: false,
  currentInfo: null, account: null, currentLeague: null, currentGameConfig: null, _claimable: null,
  cloudflareSignerAddress: null
};
let lang = "en";
function t(key) { return (TEXT[lang] || TEXT.en)[key] ?? TEXT.en[key] ?? key; }
function setText(id, value) { const el = $(id); if (el) el.textContent = value == null ? "—" : String(value); }
function setStatus(message, kind = "info") {
  const node = $("leagueStatusMessage");
  if (!node) return;
  node.textContent = message;
  node.dataset.kind = kind;
}
function setButtonBusy(id, busy, label) {
  const node = $(id);
  if (!node) return;
  node.disabled = !!busy;
  if (label) node.textContent = label;
}
function formatUnits(value) {
  try { return window.ethers.utils.formatUnits(value, state.tokenDecimals); }
  catch { return "—"; }
}
function formatToken(value) {
  const amount = Number(formatUnits(value));
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : undefined, { maximumFractionDigits: 4 }).format(amount) + " " + state.tokenSymbol;
}
function formatDate(value) {
  const timestamp = Number(value);
  return timestamp > 0 ? new Date(timestamp * 1000).toLocaleString(lang, { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }) + " UTC" : "—";
}
function currentLanguage() {
  const saved = localStorage.getItem("fit_lang") || localStorage.getItem("fi-game-language") || localStorage.getItem("fi-language") || "en";
  lang = TEXT[saved] ? saved : "en";
  document.documentElement.lang = lang;
  document.documentElement.dir = ["fa", "ar"].includes(lang) ? "rtl" : "ltr";
}
function statusLabel(status) {
  return [t("statusNone"),t("statusSelection"),t("statusProgress"),t("statusFinalized"),t("statusCancelled")][Number(status)] || "—";
}

async function refreshCloudflareHealth() {
  setText("cloudflareServiceStatus", t("servicePending"));
  try {
    const response = await fetch(RESULT_API_URL + "/api/health", { cache: "no-store" });
    if (!response.ok) throw new Error("Cloudflare health endpoint returned " + response.status);
    const data = await response.json();
    state.cloudflareSignerAddress = data.configuredSignerAddress || null;
    setText("cloudflareSignerAddress", data.configuredSignerAddress ? shortenAddress(data.configuredSignerAddress) : "—");
    setText("cloudflareSignerMatch", data.signerMatches ? t("signerMatched") : t("signerMismatch"));
    if (!data.gameContractLinked) setText("cloudflareServiceStatus", t("gameNotLinked"));
    else if (data.signingReady) setText("cloudflareServiceStatus", t("serviceReady"));
    else setText("cloudflareServiceStatus", t("servicePending"));
  } catch {
    state.cloudflareSignerAddress = null;
    setText("cloudflareServiceStatus", t("serviceUnavailable"));
    setText("cloudflareSignerAddress", "—");
    setText("cloudflareSignerMatch", "—");
  }
}
function chainParams() {
  return {
    chainId: CHAIN_ID_HEX, chainName: CHAIN_NAME,
    nativeCurrency: { name: "Test BNB", symbol: "tBNB", decimals: 18 },
    rpcUrls: RPC_URLS, blockExplorerUrls: [EXPLORER_URL]
  };
}
async function ensureTestnet(provider) {
  const chainHex = await provider.request({ method: "eth_chainId" });
  if (Number.parseInt(chainHex, 16) === CHAIN_ID) return;
  try {
    await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_ID_HEX }] });
  } catch (error) {
    if (Number(error?.code) !== 4902) throw error;
    await provider.request({ method: "wallet_addEthereumChain", params: [chainParams()] });
  }
  const after = await provider.request({ method: "eth_chainId" });
  if (Number.parseInt(after, 16) !== CHAIN_ID) throw new Error("Please switch your wallet to BNB Smart Chain Testnet (chain ID 97).");
}
async function getReadProvider() {
  if (state.readProvider) return state.readProvider;
  let lastError;
  for (const url of RPC_URLS) {
    try {
      const provider = new window.ethers.providers.JsonRpcProvider(url, CHAIN_ID);
      const network = await provider.getNetwork();
      if (Number(network.chainId) !== CHAIN_ID) throw new Error("RPC returned the wrong chain.");
      await provider.getBlockNumber();
      state.readProvider = provider;
      return provider;
    } catch (error) { lastError = error; }
  }
  throw lastError || new Error("No BNB Smart Chain Testnet RPC is available.");
}
function buildReadContracts(provider) {
  state.network100 = new window.ethers.Contract(NETWORK100_ADDRESS, window.FI_DAILY_LEAGUE_ABI.network100, provider);
}
async function discoverGame(provider) {
  buildReadContracts(provider);
  let address = await state.network100.Fly_Infinity_Games_Contract().catch(() => state.network100.gameContract());
  if (!address || address === window.ethers.constants.AddressZero) {
    state.gameAddress = null;
    state.game = null;
    return false;
  }
  const code = await provider.getCode(address);
  if (!code || code === "0x") throw new Error("Network100 points to a Game address without deployed bytecode.");
  state.gameAddress = window.ethers.utils.getAddress(address);
  state.game = new window.ethers.Contract(state.gameAddress, window.FI_DAILY_LEAGUE_ABI.game, provider);
  const [linkedNetwork, gameStablecoin, networkStablecoin] = await Promise.all([
    state.game.Developers100(),
    state.game.FITD(),
    state.network100.Add_Approve_USDT()
  ]);
  if (linkedNetwork.toLowerCase() !== NETWORK100_ADDRESS.toLowerCase()) {
    throw new Error("The linked Game contract references a different Network100 address.");
  }
  if (gameStablecoin.toLowerCase() !== networkStablecoin.toLowerCase()) {
    throw new Error("The linked Game contract and Network100 use different FITD tokens.");
  }
  return true;
}
async function connectWallet() {
  if (state.connected) {
    state.connected = false; state.wallet = null; state.signer = null;
    state.web3Provider = null; state.walletProvider = null;
    $("connectWalletBtn").textContent = t("connect");
    setStatus(t("disconnected"));
    await refreshPortal();
    return;
  }
  setButtonBusy("connectWalletBtn", true, t("connecting"));
  try {
    let provider;
    if (typeof window.fiSelectWalletProvider === "function") provider = await window.fiSelectWalletProvider();
    else if (window.ethereum) {
      provider = window.ethereum;
      await provider.request({ method: "eth_requestAccounts" });
    } else throw new Error("No compatible wallet was found. Install MetaMask or use WalletConnect.");
    await ensureTestnet(provider);
    const web3 = new window.ethers.providers.Web3Provider(provider, "any");
    const accounts = await web3.listAccounts();
    if (!accounts.length) throw new Error("The wallet returned no account.");
    state.walletProvider = provider;
    state.web3Provider = web3;
    state.signer = web3.getSigner();
    state.wallet = window.ethers.utils.getAddress(accounts[0]);
    state.connected = true;
    provider.on?.("accountsChanged", async (list) => {
      state.wallet = list?.[0] ? window.ethers.utils.getAddress(list[0]) : null;
      state.connected = !!state.wallet;
      state.signer = state.connected ? state.web3Provider.getSigner() : null;
      await refreshPortal();
    });
    provider.on?.("chainChanged", async (chain) => {
      if (Number.parseInt(chain, 16) !== CHAIN_ID) {
        state.connected = false; state.signer = null;
        setStatus("Wallet changed network. Reconnect on BNB Smart Chain Testnet.", "warning");
      } else if (state.wallet) {
        state.connected = true; state.signer = state.web3Provider.getSigner();
      }
      await refreshPortal();
    });
    $("connectWalletBtn").textContent = t("connected");
    setStatus(t("connectedAs") + ": " + state.wallet, "success");
    await refreshPortal();
  } catch (error) {
    setStatus(error?.message || String(error), "error");
  } finally {
    setButtonBusy("connectWalletBtn", false, state.connected ? t("connected") : t("connect"));
  }
}
function writeGame() {
  if (!state.connected || !state.signer || !state.game) throw new Error(t("noWallet"));
  return state.game.connect(state.signer);
}
async function sendTransaction(label, action) {
  try {
    setStatus(label, "info");
    const tx = await action();
    setStatus(t("transaction") + " " + tx.hash, "info");
    await tx.wait();
    setStatus(t("success"), "success");
    await refreshPortal();
  } catch (error) {
    const reason = error?.error?.message || error?.data?.message || error?.reason || error?.message || String(error);
    setStatus(reason, "error");
  }
}
function renderGames(todayGameId) {
  const target = $("dailyGameGrid");
  if (!target) return;
  target.replaceChildren();
  for (const game of GAME_CONFIGS) {
    const card = document.createElement("article");
    card.className = "league-game-card" + (game.id === Number(todayGameId) ? " is-today" : "");
    const day = (TEXT[lang] || TEXT.en).weekday[game.weekday];
    const h3 = document.createElement("h3"); h3.textContent = game.name;
    const eyebrow = document.createElement("div"); eyebrow.className = "league-game-day"; eyebrow.textContent = day;
    const details = document.createElement("p");
    details.textContent = game.capacity + " " + t("capacity") + " · " + game.playersPerMatch + " " + t("matchFormat") + " · " + game.payout;
    const format = document.createElement("small"); format.textContent = game.format;
    const link = document.createElement("a"); link.className = "league-open-game";
    link.href = "../" + game.slug + "/?dailyLeague=" + game.id;
    link.textContent = t("openGame") + " →";
    card.append(eyebrow, h3, details, format, link);
    target.append(card);
  }
}
function renderCandidates(items) {
  const target = $("candidateList");
  if (!target) return;
  target.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p"); empty.className = "muted";
    empty.textContent = "—"; target.append(empty); return;
  }
  for (const item of items) {
    const row = document.createElement("div"); row.className = "candidate-row";
    const wallet = document.createElement("span"); wallet.textContent = shortenAddress(item.wallet);
    const owner = document.createElement("span"); owner.textContent = "Owner #" + item.ownerId;
    row.append(wallet, owner); target.append(row);
  }
}
function renderRoster(items) {
  const target = $("leagueRoster");
  if (!target) return;
  target.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p"); empty.className = "muted"; empty.textContent = "—"; target.append(empty); return;
  }
  for (const [index, wallet] of items.entries()) {
    const row = document.createElement("div"); row.className = "candidate-row";
    const label = document.createElement("span"); label.textContent = "#" + (index + 1);
    const address = document.createElement("span"); address.textContent = shortenAddress(wallet);
    row.append(label, address); target.append(row);
  }
}
function applyActionVisibility({ connected, isOwner, registrationOpen, startOpen, hasLeague, status, claimable }) {
  $("registerBtn").hidden = !connected || !isOwner || !registrationOpen || hasLeague;
  $("startBtn").hidden = !connected || !isOwner || !startOpen || hasLeague;
  $("finalizeBtn").hidden = !connected || !hasLeague || Number(status) !== 1;
  $("syncFundingBtn").hidden = !connected;
  $("claimPrizeBtn").hidden = !connected || !isOwner || !claimable || claimable.isZero();
  $("playerActions").hidden = !connected;
}
async function refreshPortal() {
  setStatus(t("loading"));
  await refreshCloudflareHealth();
  try {
    const provider = await getReadProvider();
    const connectedNetwork = await provider.getNetwork();
    if (Number(connectedNetwork.chainId) !== CHAIN_ID) throw new Error("Wrong read RPC network.");
    const hasGame = await discoverGame(provider);
    setText("networkLabel", CHAIN_NAME + " · " + CHAIN_ID);
    setText("network100Address", shortenAddress(NETWORK100_ADDRESS));
    showNetworkAdmin();
    $("network100Explorer").href = EXPLORER_URL + "/address/" + NETWORK100_ADDRESS;
    $("network100Explorer").textContent = t("explorer");
    if (!hasGame) {
      setText("contractAddress", "Not linked");
      setText("contractState", t("notLinked"));
      $("contractExplorer").hidden = true;
      $("actionSection").hidden = true;
      $("dailyLeagueStats").hidden = true;
      $("adminSection").hidden = true;
      showNetworkAdmin();
      renderGames(gameForCurrentDay());
      setStatus(t("noContract"), "warning");
      return;
    }
    $("networkAdminSection").hidden = true;
    $("contractExplorer").hidden = false;
    $("contractExplorer").href = EXPLORER_URL + "/address/" + state.gameAddress;
    $("contractExplorer").textContent = t("explorer");
    setText("contractAddress", shortenAddress(state.gameAddress));
    setText("contractState", t("deployed"));
    $("actionSection").hidden = false;
    $("dailyLeagueStats").hidden = false;
    const info = await state.game.Get_Today_UTC_Info();
    state.currentInfo = info;
    const utcDay = info.utcDay.toString();
    const gameId = Number(info.gameId);
    const gameConfig = await state.game.Get_Game_Config(gameId);
    state.currentGameConfig = gameConfig;
    const [candidateCount, attempted, leagueId, accounting, resultSigner, keyAuthority, tokenAddress] = await Promise.all([
      state.game.Daily_Candidate_Count(utcDay),
      state.game.Daily_Start_Attempted(utcDay),
      state.game.League_For_Day(utcDay),
      state.game.Get_Prize_Accounting(),
      state.game.Result_Signer(),
      state.game.Key_Rotation_Authority(),
      state.game.FITD()
    ]);
    state.token = new window.ethers.Contract(tokenAddress, window.FI_DAILY_LEAGUE_ABI.erc20, provider);
    const [symbol, decimals, block, maxLifetime] = await Promise.all([
      state.token.symbol().catch(() => "FITD"),
      state.token.decimals().catch(() => 18),
      provider.getBlock("latest"),
      state.game.MAX_LIFETIME_PRIZE()
    ]);
    state.tokenSymbol = symbol;
    state.tokenDecimals = Number(decimals);
    state.latestBlockTime = Number(block.timestamp);
    const game = gameById(gameId);
    setText("todayWeekday", (TEXT[lang] || TEXT.en).weekday[Number(info.weekdayMondayZero) + 1]);
    setText("todayGameName", game?.name || "—");
    setText("todayGameMeta", game ? (String(gameConfig.capacity) + " " + t("capacity") + " · " + String(gameConfig.playersPerMatch) + " " + t("matchFormat") + " · " + game.payout) : "—");
    setText("registrationOpens", formatDate(info.registrationOpensAt));
    setText("registrationCloses", formatDate(info.registrationClosesAt));
    setText("leagueStartCloses", formatDate(info.startWindowClosesAt));
    setText("candidateCount", candidateCount.toString());
    setText("requiredCapacity", gameConfig.capacity.toString());
    setText("prizeReserve", formatToken(accounting.availableReserve));
    setText("gameTokenBalance", formatToken(accounting.actualBalance));
    setText("prizeToken", symbol + " · " + shortenAddress(tokenAddress));
    setText("lifetimeCap", formatToken(maxLifetime));
    setText("resultSigner", shortenAddress(resultSigner));
    setText("keyAuthority", shortenAddress(keyAuthority));
    const registerOpen = state.latestBlockTime >= Number(info.registrationOpensAt) && state.latestBlockTime < Number(info.registrationClosesAt);
    const startOpen = state.latestBlockTime >= Number(info.registrationClosesAt) && state.latestBlockTime < Number(info.startWindowClosesAt);
    const poolReady = accounting.availableReserve.gt(0) || accounting.actualBalance.gt(accounting.accountedBalance);
    setText("registrationPhase", registerOpen ? t("registerOpen") : t("registerClosed"));
    setText("startPhase", startOpen ? t("startOpen") : t("startClosed"));
    let isOwner = false;
    if (state.connected) {
      isOwner = await state.network100.Owner_Exists(state.wallet).catch(() => false);
      setText("connectedWallet", state.wallet);
      setText("eligibilityNote", isOwner ? t("ownerYes") : t("ownerNo"));
      const claimable = await state.game.Claimable_Prize(state.wallet).catch(() => window.ethers.constants.Zero);
      state.account = await state.game.Player_Account(state.wallet).catch(() => null);
      setText("claimablePrize", formatToken(claimable));
      if (state.account) {
        setText("accountEarned", formatToken(state.account.totalPrizeEarned));
        setText("accountClaimed", formatToken(state.account.totalPrizeClaimed));
        setText("accountLeagues", state.account.totalLeaguesJoined.toString());
        setText("accountFirstPlaces", state.account.totalFirstPlaces.toString());
        setText("accountSecondPlaces", state.account.totalSecondPlaces.toString());
      }
      const authority = keyAuthority.toLowerCase() === state.wallet.toLowerCase();
      $("adminSection").hidden = !authority;
      state._claimable = claimable;
    } else {
      setText("connectedWallet", t("disconnected"));
      setText("eligibilityNote", t("noWallet"));
      setText("claimablePrize", "—");
      $("adminSection").hidden = true;
      state._claimable = window.ethers.constants.Zero;
    }
    const currentLeagueId = leagueId.toString();
    setText("leagueId", currentLeagueId === "0" ? "—" : currentLeagueId);
    const hasLeague = !leagueId.isZero();
    let status = 0, currentLeague = null;
    if (hasLeague) {
      currentLeague = await state.game.Leagues(leagueId);
      status = Number(currentLeague.status);
      setText("leagueState", statusLabel(status));
      setText("leaguePool", formatToken(currentLeague.prizePool));
      setText("winnerOne", currentLeague.recipientOne === window.ethers.constants.AddressZero ? "—" : currentLeague.recipientOne);
      setText("winnerTwo", currentLeague.recipientTwo === window.ethers.constants.AddressZero ? "—" : currentLeague.recipientTwo);
      const roster = status >= 2 ? await state.game.Get_League_Players(leagueId) : [];
      renderRoster(roster);
    } else {
      setText("leagueState", t("noLeague"));
      setText("leaguePool", "—"); setText("winnerOne", "—"); setText("winnerTwo", "—");
      renderRoster([]);
    }
    state.currentLeague = currentLeague;
    const pageCount = Math.min(Number(candidateCount), 32);
    let candidates = [];
    if (pageCount > 0) {
      const page = await state.game.Get_Daily_Candidates(utcDay, 0, pageCount);
      candidates = page.map((item) => ({ wallet: item.wallet, ownerId: item.ownerId.toString() }));
    }
    renderCandidates(candidates);
    $("registeredList").hidden = !candidates.length;
    $("leagueRosterCard").hidden = !(hasLeague && status >= 2);
    $("prizeResultCard").hidden = !(hasLeague && status === 3);
    $("selectionHelp").hidden = !(hasLeague && status === 1);
    $("startBtn").disabled = Number(candidateCount) < Number(gameConfig.capacity) || !poolReady;
    $("registerBtn").disabled = false;
    $("finalizeBtn").disabled = false;
    $("syncFundingBtn").disabled = false;
    $("claimPrizeBtn").disabled = !state._claimable || state._claimable.isZero();
    applyActionVisibility({ connected: state.connected, isOwner, registrationOpen: registerOpen && !attempted, startOpen: startOpen && !attempted, hasLeague, status, claimable: state._claimable });
    if (attempted && !hasLeague) setStatus("Today's start attempt has already been recorded; the contract may have skipped this day if the candidate pool was below capacity.", "warning");
    else if (!state.connected) setStatus(t("noWallet"));
    else setStatus(t("deployed"), "success");
    renderGames(gameId);
    setText("startWindowStatus", attempted ? "Start already attempted" : (startOpen ? t("startOpen") : t("startClosed")));
  } catch (error) {
    setStatus(error?.message || String(error), "error");
  }
}
function gameForCurrentDay() {
  return (new Date().getUTCDay() + 6) % 7 + 1;
}
async function callAction(name) {
  if (!state.connected) { setStatus(t("noWallet"), "warning"); return; }
  const contract = writeGame();
  const info = state.currentInfo;
  if (!info) { setStatus(t("loading")); return; }
  if (name === "register") return sendTransaction(t("register"), () => contract.Register_For_Today());
  if (name === "start") return sendTransaction(t("start"), () => contract.Start_League());
  if (name === "finalize") {
    const id = await state.game.League_For_Day(info.utcDay);
    if (id.isZero()) { setStatus(t("noLeague"), "warning"); return; }
    return sendTransaction(t("finalize"), () => contract.Finalize_League_Selection(id));
  }
  if (name === "sync") return sendTransaction(t("sync"), () => contract.Sync_Funding());
  if (name === "claim") return sendTransaction(t("claim"), () => contract.Claim_Prize());
}
function showNetworkAdmin() {
  const isFounder = state.connected && state.wallet &&
    state.wallet.toLowerCase() === NETWORK100_FOUNDER.toLowerCase();
  $("networkAdminSection").hidden = !isFounder || !!state.gameAddress;
}
async function linkGameContract() {
  if (!state.connected || !state.signer || !state.network100) {
    setStatus(t("noWallet"), "warning");
    return;
  }
  if (state.wallet.toLowerCase() !== NETWORK100_FOUNDER.toLowerCase()) {
    setStatus(t("founderOnly"), "error");
    return;
  }
  const address = $("newGameContractAddress").value.trim();
  if (!window.ethers.utils.isAddress(address) || address === window.ethers.constants.AddressZero) {
    setStatus("Enter a valid non-zero Game contract address.", "error");
    return;
  }
  try {
    const code = await state.readProvider.getCode(address);
    if (!code || code === "0x") {
      setStatus("The supplied address has no deployed contract bytecode.", "error");
      return;
    }
    const candidateGame = new window.ethers.Contract(address, window.FI_DAILY_LEAGUE_ABI.game, state.readProvider);
    const [linkedNetwork, gameStablecoin, networkStablecoin] = await Promise.all([
      candidateGame.Developers100(),
      candidateGame.FITD(),
      state.network100.Add_Approve_USDT()
    ]);
    if (linkedNetwork.toLowerCase() !== NETWORK100_ADDRESS.toLowerCase()) {
      setStatus("The candidate Game contract is linked to a different Network100 address.", "error");
      return;
    }
    if (gameStablecoin.toLowerCase() !== networkStablecoin.toLowerCase()) {
      setStatus("The candidate Game contract uses a different FITD token.", "error");
      return;
    }
  } catch (error) {
    setStatus(error?.message || String(error), "error");
    return;
  }
  await sendTransaction(t("linkGameContract"), () =>
    state.network100.connect(state.signer).Set_Game_Contract(address)
  );
}

async function rotateSigner() {
  const newSigner = $("newSignerAddress").value.trim();
  if (!window.ethers.utils.isAddress(newSigner) || newSigner === window.ethers.constants.AddressZero) {
    setStatus("Enter a valid non-zero EOA address.", "error"); return;
  }
  const code = await state.readProvider.getCode(newSigner);
  if (code !== "0x") { setStatus("The new result signer must be an EOA, not a contract.", "error"); return; }
  if (!state.cloudflareSignerAddress) {
    setStatus(t("cloudflareSignerUnavailable"), "error");
    return;
  }
  if (newSigner.toLowerCase() !== state.cloudflareSignerAddress.toLowerCase()) {
    setStatus(t("mustMatchCloudflareSigner"), "error");
    return;
  }
  const current = await state.game.Result_Signer();
  if (current.toLowerCase() === newSigner.toLowerCase()) { setStatus("This address is already the result signer.", "warning"); return; }
  await sendTransaction(t("rotate"), () => writeGame().Set_Result_Signer(newSigner));
}
function addListeners() {
  $("connectWalletBtn").addEventListener("click", connectWallet);
  $("refreshPortalBtn").addEventListener("click", refreshPortal);
  $("registerBtn").addEventListener("click", () => callAction("register"));
  $("startBtn").addEventListener("click", () => callAction("start"));
  $("finalizeBtn").addEventListener("click", () => callAction("finalize"));
  $("syncFundingBtn").addEventListener("click", () => callAction("sync"));
  $("claimPrizeBtn").addEventListener("click", () => callAction("claim"));
  $("rotateSignerBtn").addEventListener("click", rotateSigner);
  $("linkGameContractBtn").addEventListener("click", linkGameContract);
  document.addEventListener("fi-language-updated", () => {
    currentLanguage(); updateStaticLanguage(); refreshPortal();
  });
}
function updateStaticLanguage() {
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  $("connectWalletBtn").textContent = state.connected ? t("connected") : t("connect");
  renderGames(state.currentInfo ? Number(state.currentInfo.gameId) : gameForCurrentDay());
}
async function boot() {
  currentLanguage();
  updateStaticLanguage();
  addListeners();
  try { await refreshPortal(); }
  catch (error) { setStatus(error?.message || String(error), "error"); }
}
boot();
