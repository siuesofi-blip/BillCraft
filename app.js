const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const DB_KEY = "billcraft_v1_data";
const defaults = {business:{businessName:"",email:"",phone:"",address:"",currency:"DZD",tax:"0"},clients:[],products:[],invoices:[],quotes:[],expenses:[],recurring:[],stockMoves:[],schemaVersion:3};
function normalizeDB(raw={}){const x=raw&&typeof raw==="object"?raw:{},products=Array.isArray(x.products)?x.products:[],attachIds=lines=>(Array.isArray(lines)?lines:[]).map(line=>{const item={...line};if(!item.productId){const p=products.find(p=>String(p.name||"").trim().toLowerCase()===String(item.name||"").trim().toLowerCase());if(p&&p.trackStock)item.productId=p.id}return item});return {...structuredClone(defaults),...x,business:{...defaults.business,...(x.business&&typeof x.business==="object"?x.business:{})},clients:Array.isArray(x.clients)?x.clients:[],products,invoices:(Array.isArray(x.invoices)?x.invoices:[]).map(i=>({...i,items:attachIds(i.items)})),quotes:(Array.isArray(x.quotes)?x.quotes:[]).map(q=>({...q,items:attachIds(q.items)})),expenses:Array.isArray(x.expenses)?x.expenses:[],recurring:Array.isArray(x.recurring)?x.recurring:[],stockMoves:Array.isArray(x.stockMoves)?x.stockMoves:[],schemaVersion:3}}
let db = loadDB(), currentLang = localStorage.getItem("bc_lang") || "ar", lineCount=0;
let cloud=null,currentUser=null,syncTimer=null,authMode="signin",syncQueue=Promise.resolve(),sessionActivation=null,conflictRecoveryData=null;

const translations = {
 ar:{currency:"العملة",workspace:"مساحة العمل",dashboard:"لوحة التحكم",invoices:"الفواتير",clients:"العملاء",products:"المنتجات والخدمات",settings:"الإعدادات",overview:"نظرة عامة",welcome:"مرحباً بك في BillCraft",welcomeSub:"أنشئ فواتير احترافية وتابع نشاطك التجاري بسهولة.",newInvoice:"فاتورة جديدة",totalInvoices:"إجمالي الفواتير",allTime:"كل الفترات",paidAmount:"المبالغ المحصلة",paidInvoices:"الفواتير المدفوعة",pendingAmount:"المبالغ المستحقة",unpaidInvoices:"الفواتير غير المدفوعة",recentInvoices:"أحدث الفواتير",recentSub:"آخر الفواتير التي أنشأتها",viewAll:"عرض الكل ←",invoiceNo:"رقم الفاتورة",client:"العميل",date:"التاريخ",amount:"المبلغ",status:"الحالة",noInvoices:"لا توجد فواتير بعد. أنشئ فاتورتك الأولى.",quickTip:"نصيحة سريعة",tipText:"أضف بيانات نشاطك التجاري من الإعدادات لتظهر تلقائياً على فواتيرك القادمة.",openSettings:"فتح الإعدادات",salesDocs:"مستندات البيع",manageInvoices:"أنشئ فواتيرك ونظّم مستنداتك.",dueDate:"تاريخ الاستحقاق",actions:"إجراءات",searchInvoices:"ابحث برقم الفاتورة أو اسم العميل...",allStatuses:"كل الحالات",paid:"مدفوعة",unpaid:"غير مدفوعة",directory:"دليل العملاء",clientsSub:"احتفظ ببيانات عملائك للرجوع إليها بسرعة.",addClient:"إضافة عميل",searchClients:"ابحث عن عميل...",catalog:"كتالوجك",productsSub:"أضف العناصر التي تبيعها لتستخدمها في الفواتير.",addProduct:"إضافة عنصر",itemName:"اسم العنصر",description:"الوصف",unitPrice:"سعر الوحدة",preferences:"التفضيلات",settingsSub:"خصص بيانات نشاطك التجاري والفواتير.",businessProfile:"بيانات النشاط التجاري",businessAssets:"الشعار والتوقيع والختم",logoLabel:"شعار النشاط",signatureLabel:"صورة التوقيع",stampLabel:"صورة الختم",mediaHelp:"ارفع صوراً اختيارية لتظهر في الفواتير وعروض الأسعار. تُضغط الصور تلقائياً وتُحفظ ضمن بيانات حسابك.",removeLogo:"إزالة الشعار",removeSignature:"إزالة التوقيع",removeStamp:"إزالة الختم",businessName:"اسم النشاط التجاري",email:"البريد الإلكتروني",phone:"رقم الهاتف",address:"العنوان",defaultCurrency:"العملة الافتراضية",taxDefault:"الضريبة الافتراضية (%)",saveSettings:"حفظ الإعدادات",dataManagement:"إدارة البيانات",dataDesc:"تتم مزامنة بياناتك مع حسابك سحابياً. نزّل نسخة احتياطية دورياً.",backup:"تنزيل نسخة احتياطية",restore:"استعادة نسخة احتياطية",clearData:"حذف جميع البيانات",offlineReady:"جاهز للعمل دون إنترنت",invoiceItems:"عناصر الفاتورة",addLine:"إضافة سطر",discount:"الخصم (%)",tax:"الضريبة (%)",notes:"ملاحظات",cancel:"إلغاء",saveInvoice:"حفظ الفاتورة",actions:"إجراءات",payments:"الدفعات",overdueInvoices:"الفواتير المتأخرة",overdue:"متأخرة",exportCSV:"تصدير CSV",draft:"مسودة",sent:"مرسل",accepted:"مقبول",rejected:"مرفوض",expired:"منتهي",partialPaid:"مدفوعة جزئياً",quotes:"عروض الأسعار",quotesSub:"أنشئ عروض الأسعار وأرسلها ثم حوّل المقبول منها إلى فواتير.",newQuote:"عرض سعر جديد",quoteNumber:"رقم العرض",quoteClient:"العميل",quoteDate:"التاريخ",quoteExpiry:"صالح حتى",quoteAmount:"المبلغ",quoteStatus:"الحالة",quoteActions:"إجراءات"},
 en:{currency:"Currency",workspace:"Workspace",dashboard:"Dashboard",invoices:"Invoices",clients:"Clients",products:"Products & services",settings:"Settings",overview:"OVERVIEW",welcome:"Welcome to BillCraft",welcomeSub:"Create professional invoices and manage your business with ease.",newInvoice:"New invoice",totalInvoices:"Total invoices",allTime:"All time",paidAmount:"Amount collected",paidInvoices:"Paid invoices",pendingAmount:"Outstanding amount",unpaidInvoices:"Unpaid invoices",overdueInvoices:"Overdue invoices",overdue:"Overdue",exportCSV:"Export CSV",recentInvoices:"Recent invoices",recentSub:"The latest invoices you created",viewAll:"View all →",invoiceNo:"Invoice #",client:"Client",date:"Date",amount:"Amount",status:"Status",noInvoices:"No invoices yet. Create your first invoice.",quickTip:"Quick tip",tipText:"Add your business details in Settings to show them automatically on future invoices.",openSettings:"Open settings",salesDocs:"SALES DOCUMENTS",manageInvoices:"Create invoices and organize your documents.",dueDate:"Due date",actions:"Actions",searchInvoices:"Search by invoice number or client...",allStatuses:"All statuses",paid:"Paid",unpaid:"Unpaid",directory:"CLIENT DIRECTORY",clientsSub:"Keep client details handy for quick access.",addClient:"Add client",searchClients:"Search clients...",catalog:"YOUR CATALOG",productsSub:"Add items you sell to use them in invoices.",addProduct:"Add item",itemName:"Item name",description:"Description",unitPrice:"Unit price",preferences:"PREFERENCES",settingsSub:"Customize your business details and invoices.",businessProfile:"Business profile",businessAssets:"Business identity assets",logoLabel:"Business logo",signatureLabel:"Signature image",stampLabel:"Stamp image",mediaHelp:"Upload optional images to appear on invoices and quotes. Images are optimized and saved with your account.",removeLogo:"Remove logo",removeSignature:"Remove signature",removeStamp:"Remove stamp",businessName:"Business name",email:"Email",phone:"Phone",address:"Address",defaultCurrency:"Default currency",taxDefault:"Default tax (%)",saveSettings:"Save settings",dataManagement:"Data management",dataDesc:"Your data syncs securely with your account. Download a backup regularly.",backup:"Download backup",restore:"Restore backup",clearData:"Delete all data",offlineReady:"Ready to work offline",invoiceItems:"Invoice items",addLine:"Add line",discount:"Discount (%)",tax:"Tax (%)",notes:"Notes",cancel:"Cancel",saveInvoice:"Save invoice",payments:"Payments",draft:"Draft",sent:"Sent",accepted:"Accepted",rejected:"Rejected",expired:"Expired",partialPaid:"Partially paid",quotes:"Quotes",quotesSub:"Create quotes, send them to clients, and convert accepted quotes into invoices.",newQuote:"New quote",quoteNumber:"Quote #",quoteClient:"Client",quoteDate:"Date",quoteExpiry:"Valid until",quoteAmount:"Amount",quoteStatus:"Status",quoteActions:"Actions"},
 fr:{currency:"Devise",workspace:"Espace de travail",dashboard:"Tableau de bord",invoices:"Factures",clients:"Clients",products:"Produits et services",settings:"Paramètres",overview:"APERÇU",welcome:"Bienvenue sur BillCraft",welcomeSub:"Créez des factures professionnelles et gérez votre activité facilement.",newInvoice:"Nouvelle facture",totalInvoices:"Total des factures",allTime:"Toutes périodes",paidAmount:"Montant encaissé",paidInvoices:"Factures payées",pendingAmount:"Montant à recevoir",unpaidInvoices:"Factures impayées",overdueInvoices:"Factures en retard",overdue:"En retard",exportCSV:"Exporter CSV",recentInvoices:"Factures récentes",recentSub:"Les dernières factures créées",viewAll:"Tout voir →",invoiceNo:"N° facture",client:"Client",date:"Date",amount:"Montant",status:"Statut",noInvoices:"Aucune facture. Créez votre première facture.",quickTip:"Conseil rapide",tipText:"Ajoutez les informations de votre entreprise dans Paramètres pour les afficher sur vos factures.",openSettings:"Ouvrir les paramètres",salesDocs:"DOCUMENTS DE VENTE",manageInvoices:"Créez vos factures et organisez vos documents.",dueDate:"Date d'échéance",actions:"Actions",searchInvoices:"Rechercher par numéro ou client...",allStatuses:"Tous les statuts",paid:"Payée",unpaid:"Impayée",directory:"ANNUAIRE CLIENTS",clientsSub:"Conservez les coordonnées de vos clients.",addClient:"Ajouter un client",searchClients:"Rechercher un client...",catalog:"VOTRE CATALOGUE",productsSub:"Ajoutez vos articles pour les utiliser dans les factures.",addProduct:"Ajouter un article",itemName:"Nom de l'article",description:"Description",unitPrice:"Prix unitaire",preferences:"PRÉFÉRENCES",settingsSub:"Personnalisez les informations de votre entreprise.",businessProfile:"Profil de l'entreprise",businessAssets:"Identité de l’entreprise",logoLabel:"Logo de l’entreprise",signatureLabel:"Image de signature",stampLabel:"Image du cachet",mediaHelp:"Ajoutez des images facultatives pour les factures et devis. Elles sont optimisées et enregistrées dans votre compte.",removeLogo:"Supprimer le logo",removeSignature:"Supprimer la signature",removeStamp:"Supprimer le cachet",businessName:"Nom de l'entreprise",email:"E-mail",phone:"Téléphone",address:"Adresse",defaultCurrency:"Devise par défaut",taxDefault:"Taxe par défaut (%)",saveSettings:"Enregistrer",dataManagement:"Gestion des données",dataDesc:"Vos données sont synchronisées avec votre compte. Téléchargez régulièrement une sauvegarde.",backup:"Télécharger une sauvegarde",restore:"Restaurer une sauvegarde",clearData:"Supprimer toutes les données",offlineReady:"Prêt à fonctionner hors ligne",invoiceItems:"Articles de la facture",addLine:"Ajouter une ligne",discount:"Remise (%)",tax:"Taxe (%)",notes:"Notes",cancel:"Annuler",saveInvoice:"Enregistrer la facture",payments:"Paiements",draft:"Brouillon",sent:"Envoyé",accepted:"Accepté",rejected:"Refusé",expired:"Expiré",partialPaid:"Partiellement payée",quotes:"Devis",quotesSub:"Créez des devis, envoyez-les aux clients et convertissez les devis acceptés en factures.",newQuote:"Nouveau devis",quoteNumber:"N° devis",quoteClient:"Client",quoteDate:"Date",quoteExpiry:"Valable jusqu’au",quoteAmount:"Montant",quoteStatus:"Statut",quoteActions:"Actions"}
};

function loadDB(){try{return normalizeDB(JSON.parse(localStorage.getItem(DB_KEY)||"{}"))}catch{return normalizeDB()}}
function saveDB(){db=normalizeDB(db);const key=DB_KEY+(currentUser?"_"+currentUser.id:"");const previous=Date.parse(localStorage.getItem(key+"_updated")||"")||0;const stamp=new Date(Math.max(Date.now(),previous+1)).toISOString();try{const serialized=JSON.stringify(db);localStorage.setItem(key,serialized);localStorage.setItem(key+"_updated",stamp)}catch(err){setSyncStatus("تعذر الحفظ على هذا الجهاز — صدّر نسخة احتياطية فوراً","error");console.error("BillCraft local save:",err);renderAll();return false}renderAll();if(currentUser&&cloud){clearTimeout(syncTimer);syncTimer=setTimeout(()=>{void syncCloud()},700)}return true}
function setSyncStatus(message,state="ok"){const el=$("#syncStatus");if(el){el.querySelector("span").textContent=message;el.dataset.state=state}}
function showAuth(message="",warning=false){document.body.classList.add("auth-required");$("#authScreen").hidden=false;$("#authMessage").textContent=message;$("#setupWarning").hidden=!warning}
function hideAuth(){document.body.classList.remove("auth-required");$("#authScreen").hidden=true}
function queueCloudSync(){if(!currentUser||!cloud)return;syncCloud()}
async function syncCloud(){
 if(!currentUser||!cloud)return;
 const userId=currentUser.id;
 setSyncStatus("جارٍ فحص النسخة السحابية وحفظ التغييرات…","busy");
 const job=async()=>{
  if(!currentUser||currentUser.id!==userId||!cloud)return;
  const key=DB_KEY+"_"+userId,raw=localStorage.getItem(key);
  const snapshot=raw?normalizeDB(JSON.parse(raw)):normalizeDB(db);
  const stamp=localStorage.getItem(key+"_updated")||"";
  const localTime=Date.parse(stamp);
  if(!Number.isFinite(localTime))throw new Error("تعذر تحديد إصدار البيانات المحلية؛ نزّل نسخة احتياطية قبل المتابعة.");
  const remote=await cloud.from("billcraft_data").select("updated_at").eq("user_id",userId).maybeSingle();
  if(remote.error)throw remote.error;
  let write;
  if(remote.data){
   const remoteStamp=remote.data.updated_at||"",remoteTime=Date.parse(remoteStamp);
   if(BillCraftSyncSafety.shouldRejectRemoteWrite(remoteStamp,stamp)){
    const conflict=new Error("توجد نسخة سحابية مساوية أو أحدث من بيانات هذا الجهاز. لم أستبدلها.");
    conflict.name="BillCraftConflictError";throw conflict;
   }
   write=await cloud.from("billcraft_data").update({payload:snapshot,updated_at:stamp})
    .eq("user_id",userId).eq("updated_at",remoteStamp).select("updated_at").maybeSingle();
   if(write.error)throw write.error;
   if(!write.data){const conflict=new Error("تغيرت النسخة السحابية أثناء الحفظ من جهاز آخر. لم يتم استبدالها.");conflict.name="BillCraftConflictError";throw conflict}
  }else{
   write=await cloud.from("billcraft_data").insert({user_id:userId,payload:snapshot,updated_at:stamp}).select("updated_at").single();
   if(write.error){
    if(BillCraftSyncSafety.isUniqueViolation(write.error)){const conflict=new Error("أنشأ جهاز آخر نسخة سحابية في الوقت نفسه. لم أستبدل بياناته.");conflict.name="BillCraftConflictError";throw conflict}
    throw write.error;
   }
  }
  const verify=await cloud.from("billcraft_data").select("payload,updated_at").eq("user_id",userId).maybeSingle();
  if(verify.error)throw verify.error;
  if(!verify.data||verify.data.updated_at!==stamp||JSON.stringify(normalizeDB(verify.data.payload))!==JSON.stringify(snapshot)){
   const conflict=new Error("تغيرت النسخة السحابية قبل تأكيد الحفظ. أعد تحميل أحدث نسخة لتجنب فقدان التعديلات.");
   conflict.name="BillCraftConflictError";throw conflict;
  }
  if(currentUser&&currentUser.id===userId){
   if(localStorage.getItem(key+"_updated")===stamp)setSyncStatus("تم الحفظ السحابي والتحقق منه","ok");
   else{setSyncStatus("هناك تغييرات أحدث تنتظر المزامنة…","busy");clearTimeout(syncTimer);syncTimer=setTimeout(()=>void syncCloud(),900)}
  }
 };
 syncQueue=syncQueue.catch(()=>{}).then(job).catch(err=>{
  if(err?.name==="BillCraftConflictError")setSyncStatus(err.message,"conflict");
  else setSyncStatus("فشل الحفظ السحابي — احتفظ بنسخة احتياطية","error");
  console.error("BillCraft cloud sync:",err);
 });
 return syncQueue;
}
async function saveRecoveryCopy(key,data){
 conflictRecoveryData=normalizeDB(data);
 try{localStorage.setItem(key+"_recovery_backup",JSON.stringify({savedAt:new Date().toISOString(),data:conflictRecoveryData}));return true}
 catch(err){console.warn("BillCraft recovery backup could not be stored:",err);return false}
}
async function loadLatestCloudData(user){
 const key=DB_KEY+"_"+user.id;
 const r=await cloud.from("billcraft_data").select("payload,updated_at").eq("user_id",user.id).maybeSingle();
 if(r.error)throw r.error;
 if(!r.data||!r.data.payload)throw Error("لا توجد نسخة سحابية قابلة للاستعادة.");
 const raw=localStorage.getItem(key);
 if(raw){try{await saveRecoveryCopy(key,JSON.parse(raw))}catch{}}
 db=normalizeDB(r.data.payload);
 localStorage.setItem(key,JSON.stringify(db));
 localStorage.setItem(key+"_updated",r.data.updated_at||new Date().toISOString());
 fillSettings();renderAll();setSyncStatus("تم تحميل أحدث نسخة سحابية دون الكتابة فوقها","ok");
}
async function loadCloudData(user){
 conflictRecoveryData=null;
 setSyncStatus("جارٍ تحميل بياناتك…","busy");
 const key=DB_KEY+"_"+user.id,cached=localStorage.getItem(key),localStamp=localStorage.getItem(key+"_updated");
 let localData=null;
 if(cached){try{localData=normalizeDB(JSON.parse(cached))}catch{localData=null}}
 const r=await cloud.from("billcraft_data").select("payload,updated_at").eq("user_id",user.id).maybeSingle();
 if(r.error)throw r.error;
 const remote=r.data,cloudStamp=remote&&remote.updated_at||"";
 let conflictDetected=false;
 if(remote&&remote.payload){
  const localTime=Date.parse(localStamp||""),cloudTime=Date.parse(cloudStamp||"");
  const localSerialized=localData?JSON.stringify(localData):"",remoteData=normalizeDB(remote.payload),remoteSerialized=JSON.stringify(remoteData);
  if(localData&&Number.isFinite(localTime)&&Number.isFinite(cloudTime)&&localTime>cloudTime){
   const w=await cloud.from("billcraft_data").update({payload:localData,updated_at:localStamp})
    .eq("user_id",user.id).eq("updated_at",cloudStamp).select("updated_at").maybeSingle();
   if(w.error)throw w.error;
   if(w.data){
    const check=await cloud.from("billcraft_data").select("payload,updated_at").eq("user_id",user.id).maybeSingle();
    if(check.error)throw check.error;
    if(check.data&&check.data.updated_at===localStamp&&JSON.stringify(normalizeDB(check.data.payload))===JSON.stringify(localData)){db=localData;localStorage.setItem(key,JSON.stringify(db));localStorage.setItem(key+"_updated",localStamp)}
    else{
     await saveRecoveryCopy(key,localData);
     if(!check.data?.payload)throw Error("تغيرت النسخة السحابية أثناء تسجيل الدخول وتعذر جلب أحدث بياناتها.");
     db=normalizeDB(check.data.payload);localStorage.setItem(key,JSON.stringify(db));localStorage.setItem(key+"_updated",check.data.updated_at);conflictDetected=true;
    }
   }else{
    await saveRecoveryCopy(key,localData);
    db=remoteData;localStorage.setItem(key,JSON.stringify(db));localStorage.setItem(key+"_updated",cloudStamp);conflictDetected=true;
   }
  }else{
   if(localData&&localSerialized!==remoteSerialized){
    await saveRecoveryCopy(key,localData);
    conflictDetected=true;
   }
   db=remoteData;localStorage.setItem(key,JSON.stringify(db));localStorage.setItem(key+"_updated",cloudStamp||new Date().toISOString());
  }
 }else{
  db=localData||(!localStorage.getItem("bc_legacy_migrated")?loadDB():structuredClone(defaults));
  const stamp=localStamp||new Date().toISOString();
  const w=await cloud.from("billcraft_data").insert({user_id:user.id,payload:db,updated_at:stamp}).select("updated_at").single();
  if(w.error){
   if(!BillCraftSyncSafety.isUniqueViolation(w.error))throw w.error;
   await saveRecoveryCopy(key,db);
   const latest=await cloud.from("billcraft_data").select("payload,updated_at").eq("user_id",user.id).maybeSingle();
   if(latest.error)throw latest.error;
   if(!latest.data?.payload)throw w.error;
   db=normalizeDB(latest.data.payload);localStorage.setItem(key,JSON.stringify(db));localStorage.setItem(key+"_updated",latest.data.updated_at||new Date().toISOString());conflictDetected=true;
  }else{
   localStorage.setItem("bc_legacy_migrated","1");
   localStorage.setItem(key,JSON.stringify(db));localStorage.setItem(key+"_updated",w.data.updated_at||stamp);
  }
 }
 fillSettings();renderAll();
 if(conflictDetected)setSyncStatus("تم تحميل النسخة السحابية وحفظ نسخة استرداد محلية؛ راجع التعارض قبل متابعة العمل","conflict");
 else setSyncStatus("تمت المزامنة الآن","ok");
}
async function activateSession(session){if(sessionActivation)return sessionActivation;currentUser=session.user;sessionActivation=(async()=>{try{await loadCloudData(currentUser);hideAuth()}catch(err){if(!navigator.onLine){const cached=localStorage.getItem(DB_KEY+"_"+currentUser.id);if(cached){try{db=normalizeDB(JSON.parse(cached));fillSettings();renderAll();hideAuth();setSyncStatus("وضع عدم الاتصال — ستتم المزامنة عند عودة الإنترنت","busy");return}catch{}}}currentUser=null;showAuth("تعذر تحميل بيانات الحساب: "+(err.message||"تحقق من إعداد قاعدة البيانات"))}})();try{return await sessionActivation}finally{sessionActivation=null}}
function renderAuthMode(){const s=authMode==="signup",r=authMode==="reset",n=authMode==="newpassword",login=authMode==="signin";$("#authTitle").textContent=s?"إنشاء حساب جديد":r?"استعادة كلمة المرور":n?"تعيين كلمة مرور جديدة":"تسجيل الدخول";$("#authDescription").textContent=r?"أدخل بريدك لإرسال رابط الاستعادة.":n?"أدخل كلمة مرور جديدة لحسابك.":s?"أنشئ حساباً لحفظ فواتيرك ومزامنتها بأمان.":"سجّل الدخول للوصول إلى فواتيرك ومزامنة بياناتك.";$("#authSubmit").textContent=s?"إنشاء حساب":r?"إرسال رابط الاستعادة":n?"حفظ كلمة المرور الجديدة":"تسجيل الدخول";$("#passwordLabel").hidden=r;$("#passwordLabel span").textContent=n?"كلمة المرور الجديدة":"كلمة المرور";$("#authPassword").placeholder=n?"أدخل كلمة مرور جديدة":s?"6 أحرف على الأقل":"أدخل كلمة المرور";$("#authPassword").autocomplete=n||s?"new-password":"current-password";$("#authPassword").required=!r;$("#authPassword").minLength=s?6:0;$("#authPassword").value="";$("#authMode").textContent=login?"ليس لديك حساب؟ إنشاء حساب":"لديك حساب؟ تسجيل الدخول";$("#authMode").hidden=r||n;$("#forgotPassword").hidden=r||n;$("#resendVerification").hidden=r||n}
function authError(e){const m=String(e&&e.message||"حدث خطأ");if(/invalid login credentials/i.test(m))return"البريد أو كلمة المرور غير صحيحة.";if(/already registered/i.test(m))return"هذا البريد مسجل بالفعل. سجّل الدخول.";return m}
async function initCloudAuth(){
 const form=$("#authForm");
 if(!form)return;
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!cloud){$("#authMessage").textContent="الاتصال السحابي لم يجهز بعد. حدّث الصفحة وحاول مجدداً.";return}
  const email=$("#authEmail").value.trim(),password=$("#authPassword").value,b=$("#authSubmit");
  b.disabled=true;$("#authMessage").textContent="يرجى الانتظار…";
  try{
   let r;
   if(authMode==="signup")r=await cloud.auth.signUp({email,password,options:{emailRedirectTo:"https://siuesofi-blip.github.io/BillCraft/"}});
   else if(authMode==="signin")r=await cloud.auth.signInWithPassword({email,password});
   else if(authMode==="newpassword"){
    r=await cloud.auth.updateUser({password});
    if(!r.error){authMode="signin";$("#authMessage").textContent="تم تغيير كلمة المرور. سجّل الدخول الآن.";renderAuthMode();return}
   }else r=await cloud.auth.resetPasswordForEmail(email,{redirectTo:"https://siuesofi-blip.github.io/BillCraft/"});
   if(r.error)throw r.error;
   if(authMode==="signup"&&!r.data.session)$("#authMessage").textContent="تم إنشاء الحساب. تحقق من بريدك ثم سجّل الدخول.";
   else if(authMode==="reset")$("#authMessage").textContent="إذا كان البريد مسجلاً فسيصلك رابط الاستعادة.";
   else if(r.data.session)await activateSession(r.data.session);
  }catch(err){$("#authMessage").textContent=authError(err)}
  finally{b.disabled=false}
 });
 $("#authMode").onclick=()=>{authMode=authMode==="signup"?"signin":"signup";renderAuthMode()};
 $("#forgotPassword").onclick=()=>{
  authMode="reset";renderAuthMode();
  const email=$("#authEmail").value.trim();
  if(email){$("#authForm").requestSubmit()}
  else{$("#authMessage").textContent="أدخل بريدك الإلكتروني أولاً، ثم اضغط «إرسال رابط الاستعادة»." ;$("#authEmail").focus()}
 };
 $("#resendVerification").onclick=async()=>{
  const email=$("#authEmail").value.trim();
  if(!email){$("#authMessage").textContent="أدخل بريدك الإلكتروني أولاً.";$("#authEmail").focus();return}
  if(!cloud){$("#authMessage").textContent="الاتصال السحابي غير جاهز. حدّث الصفحة وحاول مجدداً.";return}
  const b=$("#resendVerification");b.disabled=true;$("#authMessage").textContent="جارٍ طلب رسالة تحقق جديدة…";
  try{const r=await cloud.auth.resend({type:"signup",email,options:{emailRedirectTo:"https://siuesofi-blip.github.io/BillCraft/"}});if(r.error)throw r.error;$("#authMessage").textContent="إذا كان الحساب يحتاج إلى تأكيد، فستصلك رسالة جديدة. افحص الوارد والرسائل غير المرغوب فيها."}
  catch(err){$("#authMessage").textContent=authError(err)}finally{b.disabled=false}
 };
 const cfg=window.BILLCRAFT_SUPABASE||{};
 if(!cfg.url||!cfg.anonKey){showAuth("إعداد الاتصال السحابي ناقص. راجع إعدادات BillCraft.",true);return}
 for(let attempt=0;attempt<20&&(!window.supabase||!window.supabase.createClient);attempt++)await new Promise(resolve=>setTimeout(resolve,250));
 if(!window.supabase||!window.supabase.createClient){showAuth("تعذر تحميل مكتبة تسجيل الدخول. تحقق من الإنترنت ثم حدّث الصفحة.",false);return}
 try{cloud=window.supabase.createClient(cfg.url,cfg.anonKey)}
 catch(err){showAuth("تعذر تهيئة الاتصال السحابي: "+(err.message||"خطأ غير معروف"));return}
 cloud.auth.onAuthStateChange((event,session)=>{
  if(event==="PASSWORD_RECOVERY"){authMode="newpassword";showAuth("أدخل كلمة مرور جديدة.");renderAuthMode()}
  if(event==="SIGNED_IN"&&session&&!currentUser)activateSession(session);
  if(event==="SIGNED_OUT"){currentUser=null;showAuth("تم تسجيل الخروج.")}
 });
 try{const s=await cloud.auth.getSession();if(s.error)throw s.error;if(s.data.session)await activateSession(s.data.session);else showAuth()}
 catch(err){showAuth("تعذر التحقق من جلسة الحساب: "+authError(err))}
}
function t(k){return (translations[currentLang]||translations.ar)[k]||translations.ar[k]||k}
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function money(n,c=db.business.currency||"DZD"){try{return new Intl.NumberFormat(currentLang==="ar"?"ar-DZ":currentLang==="fr"?"fr-FR":"en-US",{style:"currency",currency:c,maximumFractionDigits:2}).format(Number(n)||0)}catch{return (Number(n)||0).toFixed(2)+" "+c}}
function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function navigate(page){$$(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));$$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("#pageTitle").textContent=t(page);$("#sidebar").classList.remove("open");}
function renderAll(){renderDashboard();renderInvoices();renderClients();renderProducts();populateClientSelect();applyLanguage()}
function isOverdue(inv){return inv.status!=="paid"&&!!inv.dueDate&&inv.dueDate<today()}
function statusTag(inv){const state=inv.status==="paid"?"paid":isOverdue(inv)?"overdue":"unpaid";return `<span class="status ${state}">${t(state)}</span>`}
function currencyTotals(list,amountOf=i=>Number(i.total)||0){const sums={};list.forEach(i=>{const c=i.currency||db.business.currency||"DZD";sums[c]=(sums[c]||0)+(Number(amountOf(i))||0)});return Object.entries(sums).sort(([a],[b])=>a.localeCompare(b)).map(([c,n])=>money(n,c)).join(" · ")||money(0)}
function invoiceCollected(i){return i.status==="paid"?(Number(i.total)||0):Math.min(Number(i.total)||0,Math.max(0,Number(i.paidAmount)||0))}
function invoiceOutstanding(i){return Math.max(0,(Number(i.total)||0)-invoiceCollected(i))}
function renderDashboard(){
 $("#statCount").textContent=db.invoices.length;
 const paid=db.invoices.filter(i=>invoiceCollected(i)>0),pending=db.invoices.filter(i=>invoiceOutstanding(i)>0),overdue=db.invoices.filter(isOverdue);
 $("#statPaid").textContent=currencyTotals(paid,invoiceCollected);$("#statPending").textContent=currencyTotals(pending,invoiceOutstanding);$("#statOverdue").textContent=overdue.length;
 const rows=db.invoices.slice().sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);
 $("#recentTable").innerHTML=rows.length?rows.map(i=>`<tr><td><b>${esc(i.number)}</b></td><td>${esc(clientName(i.clientId))}</td><td>${esc(i.date)}</td><td>${money(i.total,i.currency)}</td><td>${statusTag(i)}</td><td><button class="action-btn" data-action="preview" data-id="${i.id}">PDF</button></td></tr>`).join(""):`<tr><td colspan="6" class="empty-cell">${t("noInvoices")}</td></tr>`;
}
function clientName(id){return db.clients.find(c=>c.id===id)?.name||"—"}
function renderInvoices(){
 const q=($("#invoiceSearch")?.value||"").toLowerCase(),filter=$("#statusFilter")?.value||"all";
 let list=db.invoices.filter(i=>(i.number+" "+clientName(i.clientId)).toLowerCase().includes(q)&&(filter==="all"||(filter==="overdue"?isOverdue(i):i.status===filter))).sort((a,b)=>b.createdAt-a.createdAt);
 $("#invoiceTable").innerHTML=list.length?list.map(i=>`<tr><td><b>${esc(i.number)}</b></td><td>${esc(clientName(i.clientId))}</td><td>${esc(i.date)}</td><td>${esc(i.dueDate||"—")}</td><td>${money(i.total,i.currency)}</td><td>${statusTag(i)}</td><td><button class="action-btn" data-action="preview" data-id="${i.id}">PDF</button><button class="action-btn" data-action="toggle" data-id="${i.id}" ${i.status==="paid"?"disabled":""} title="${i.status==="paid"?"Paid":"Mark as paid"}">✓</button><button class="action-btn" data-action="edit" data-id="${i.id}">✎</button><button class="action-btn" data-action="delete" data-id="${i.id}">×</button></td></tr>`).join(""):`<tr><td colspan="8" class="empty-cell">${t("noInvoices")}</td></tr>`;
}
function renderClients(){
 const q=($("#clientSearch")?.value||"").toLowerCase(),list=db.clients.filter(c=>(c.name+" "+c.email+" "+c.phone).toLowerCase().includes(q));
 $("#clientGrid").innerHTML=list.length?list.map(c=>`<article class="client-card"><div class="client-avatar">${esc(c.name.slice(0,1).toUpperCase())}</div><h3>${esc(c.name)}</h3><p>${esc(c.email||"—")}</p><p>${esc(c.phone||"—")}</p><p>${esc(c.address||"")}</p><div class="card-actions"><button class="action-btn" data-action="edit-client" data-id="${c.id}">✎</button><button class="action-btn" data-action="delete-client" data-id="${c.id}">×</button></div></article>`).join(""):`<div class="panel empty-cell">${currentLang==="ar"?"لا يوجد عملاء بعد.":currentLang==="fr"?"Aucun client pour le moment.":"No clients yet."}</div>`;
}
function renderProducts(){
 const table=$("#productTable");if(!table)return;const head=table.closest("table")?.querySelector("thead tr");if(head&&head.children.length===4)head.insertAdjacentHTML("beforeend",`<th>${currentLang==="ar"?"المخزون":"Stock"}</th>`);table.innerHTML=db.products.length?db.products.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.description||"—")}</td><td>${money(p.price)}</td><td><button class="action-btn" data-action="edit-product" data-id="${p.id}">✎</button><button class="action-btn" data-action="delete-product" data-id="${p.id}">×</button></td><td>${p.trackStock?Number(p.stock||0):"—"}</td></tr>`).join(""):`<tr><td colspan="5" class="empty-cell">${currentLang==="ar"?"لم تضف منتجات أو خدمات بعد.":currentLang==="fr"?"Aucun article ajouté.":"No products or services added yet."}</td></tr>`;
}
function populateClientSelect(){const s=$("#invoiceClient");if(!s)return;const old=s.value;s.innerHTML=`<option value="">${currentLang==="ar"?"— اختر عميلاً —":currentLang==="fr"?"— Choisir un client —":"— Select a client —"}</option>`+db.clients.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");s.value=old}
function applyLanguage(){
 document.documentElement.lang=currentLang;document.documentElement.dir=currentLang==="ar"?"rtl":"ltr";$("#languageSelect").value=currentLang;
 $$("[data-i18n]").forEach(el=>{const k=el.dataset.i18n;if(t(k))el.textContent=t(k)});
 document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=t(el.dataset.i18nPlaceholder));
 const stockHead=$("#productTable")?.closest("table")?.querySelector("thead tr")?.children[4];if(stockHead)stockHead.textContent=currentLang==="ar"?"المخزون":currentLang==="fr"?"Stock":"Stock";
 $("#pageTitle").textContent=t($(".nav-item.active")?.dataset.page||"dashboard");
}
function openInvoice(inv=null){
 $("#invoiceForm").reset();$("#invoiceLines").innerHTML="";lineCount=0;
 const f=$("#invoiceForm");f.elements.id.value=inv?.id||"";f.elements.number.value=inv?.number||`BC-${String(Date.now()).slice(-6)}`;f.elements.date.value=inv?.date||today();f.elements.currency.value=inv?.currency||db.business.currency||"DZD";f.elements.dueDate.value=inv?.dueDate||"";f.elements.discount.value=inv?.discount||0;f.elements.tax.value=inv?.tax??db.business.tax??0;f.elements.notes.value=inv?.notes||"";
 populateClientSelect();f.elements.clientId.value=inv?.clientId||"";
 (inv?.items||[{name:"",qty:1,price:0}]).forEach(addInvoiceLine);
 $("#modalTitle").textContent=inv?(currentLang==="ar"?"تعديل الفاتورة":currentLang==="fr"?"Modifier la facture":"Edit invoice"):t("newInvoice");
 $("#modalBackdrop").classList.add("show");
}
function addInvoiceLine(item={}){lineCount++;let catalog=$("#billcraftCatalog");if(!catalog){catalog=document.createElement("datalist");catalog.id="billcraftCatalog";document.body.append(catalog)}catalog.innerHTML=db.products.map(p=>`<option value="${esc(p.name)}"></option>`).join("");const row=document.createElement("div");row.className="invoice-line";row.dataset.productId=item.productId||db.products.find(p=>String(p.name||"").trim().toLowerCase()===String(item.name||"").trim().toLowerCase()&&p.trackStock)?.id||"";row.innerHTML=`<input class="line-name" list="billcraftCatalog" placeholder="${currentLang==="ar"?"اسم المنتج أو الخدمة":"Item name"}" value="${esc(item.name||"")}"><input class="line-qty" type="number" min="1" step="1" value="${item.qty||1}" aria-label="Quantity"><input class="line-price" type="number" min="0" step=".01" value="${item.price||0}" aria-label="Price"><span class="line-total">${money((item.qty||1)*(item.price||0))}</span><button type="button" class="remove-line">×</button>`;$("#invoiceLines").append(row);
 const updateTotal=()=>row.querySelector(".line-total").textContent=money((+row.querySelector(".line-qty").value||0)*(+row.querySelector(".line-price").value||0));
 row.querySelector(".line-name").addEventListener("change",()=>{const found=db.products.find(p=>p.name.toLowerCase()===row.querySelector(".line-name").value.trim().toLowerCase());if(found){row.dataset.productId=found.id;row.querySelector(".line-price").value=found.price;updateTotal()}else row.dataset.productId=""});
 row.querySelector(".remove-line").onclick=()=>{row.remove();if(!$("#invoiceLines").children.length)addInvoiceLine()};row.querySelectorAll("input").forEach(x=>x.addEventListener("input",updateTotal));
}
function closeInvoice(){$("#modalBackdrop").classList.remove("show")}
function stockProductForLine(line,oldLine=false){if(line.productId){const exact=db.products.find(p=>p.id===line.productId);if(exact)return exact}const name=String(line.name||"").trim().toLowerCase();return db.products.find(p=>p.trackStock&&String(p.name||"").trim().toLowerCase()===name)||null}
function invoiceStockPlan(old,items){const oldQty={},newQty={};const add=(map,lines,oldLines)=>lines.forEach(line=>{const p=stockProductForLine(line,oldLines);if(p&&(oldLines||p.trackStock))map[p.id]=(map[p.id]||0)+(Number(line.qty)||0)});if(old?.stockApplied)add(oldQty,old.items||[],true);add(newQty,items,false);const changes=[];for(const p of db.products){const delta=(oldQty[p.id]||0)-(newQty[p.id]||0);if(delta<0&&Number(p.stock||0)<-delta)return {error:currentLang==="ar"?"المخزون غير كافٍ للمنتج: "+p.name:currentLang==="fr"?"Stock insuffisant pour : "+p.name:"Insufficient stock for: "+p.name};if(delta)changes.push({p,delta})}return {changes}}
function applyStockChanges(plan,note){plan.changes.forEach(x=>{x.p.stock=(Number(x.p.stock)||0)+x.delta;db.stockMoves=db.stockMoves||[];db.stockMoves.push({id:crypto.randomUUID(),productId:x.p.id,name:x.p.name,date:today(),delta:x.delta,note})})}
function restoreInvoiceStock(inv){if(!inv?.stockApplied)return;const plan=invoiceStockPlan(inv,[]);if(!plan.error)applyStockChanges(plan,"Restore stock: invoice "+inv.number);inv.stockApplied=false}
$("#invoiceForm").addEventListener("submit",e=>{e.preventDefault();const f=e.currentTarget;const items=$$(".invoice-line",$("#invoiceLines")).map(r=>({name:r.querySelector(".line-name").value.trim(),productId:r.dataset.productId||"",qty:+r.querySelector(".line-qty").value||1,price:+r.querySelector(".line-price").value||0})).filter(x=>x.name);if(!items.length){toast(currentLang==="ar"?"أضف عنصراً واحداً على الأقل.":"Add at least one item.");return}
 const subtotal=items.reduce((s,x)=>s+x.qty*x.price,0),discount=Math.min(100,Math.max(0,+f.elements.discount.value||0)),tax=Math.max(0,+f.elements.tax.value||0),afterDiscount=subtotal*(1-discount/100),total=afterDiscount*(1+tax/100);
 const oldId=f.elements.id.value,old=db.invoices.find(i=>i.id===oldId),number=f.elements.number.value.trim();if(db.invoices.some(i=>i.number.toLowerCase()===number.toLowerCase()&&i.id!==oldId)){toast(currentLang==="ar"?"رقم الفاتورة مستخدم بالفعل. اختر رقماً آخر.":currentLang==="fr"?"Ce numéro de facture existe déjà.":"This invoice number is already in use.");return}if(!f.elements.date.value){toast(currentLang==="ar"?"يرجى إدخال تاريخ الفاتورة.":"Please enter the invoice date.");return}if(items.some(x=>x.qty<=0||x.price<0)){toast(currentLang==="ar"?"تحقق من الكمية والسعر.":"Check item quantities and prices.");return}const stockPlan=invoiceStockPlan(old,items);if(stockPlan.error){toast(stockPlan.error);return}applyStockChanges(stockPlan,"Invoice "+number);const previousPaid=old?(old.paidAmount==null&&old.status==="paid"?(Number(old.total)||0):Number(old.paidAmount)||0):0;const inv={id:oldId||crypto.randomUUID(),number,date:f.elements.date.value,dueDate:f.elements.dueDate.value,clientId:f.elements.clientId.value,items,subtotal,discount,tax,total,currency:f.elements.currency.value||db.business.currency||"DZD",notes:f.elements.notes.value,status:previousPaid>=total?"paid":"unpaid",paidAmount:previousPaid,payments:old?.payments||[],createdAt:old?.createdAt||Date.now(),stockApplied:true};
 if(old)db.invoices=db.invoices.map(i=>i.id===oldId?inv:i);else db.invoices.push(inv);saveDB();closeInvoice();toast(currentLang==="ar"?"تم حفظ الفاتورة بنجاح":"Invoice saved successfully");});
function openSmall(title,html,onSave){$("#smallModalTitle").textContent=title;const form=$("#smallForm");form.innerHTML=html+`<div class="modal-footer"><button type="button" class="btn btn-ghost" id="smallCancel">${t("cancel")}</button><button class="btn btn-primary" type="submit">${currentLang==="ar"?"حفظ":currentLang==="fr"?"Enregistrer":"Save"}</button></div>`;$("#smallModalBackdrop").classList.add("show");$("#smallCancel").onclick=()=>$("#smallModalBackdrop").classList.remove("show");form.onsubmit=e=>{e.preventDefault();onSave(new FormData(form));$("#smallModalBackdrop").classList.remove("show")}}
function clientForm(c=null){openSmall(c?(currentLang==="ar"?"تعديل العميل":"Edit client"):t("addClient"),`<label><span>${t("client")} *</span><input name="name" required value="${esc(c?.name||"")}"></label><label><span>${t("email")}</span><input name="email" type="email" value="${esc(c?.email||"")}"></label><label><span>${t("phone")}</span><input name="phone" value="${esc(c?.phone||"")}"></label><label><span>${t("address")}</span><textarea name="address">${esc(c?.address||"")}</textarea></label>`,d=>{const x={id:c?.id||crypto.randomUUID(),name:d.get("name").trim(),email:d.get("email"),phone:d.get("phone"),address:d.get("address")};if(c)db.clients=db.clients.map(z=>z.id===c.id?x:z);else db.clients.push(x);saveDB();toast(currentLang==="ar"?"تم حفظ العميل":"Client saved")})}
function productForm(p=null){openSmall(p?(currentLang==="ar"?"تعديل العنصر":"Edit item"):t("addProduct"),`<label><span>${t("itemName")} *</span><input name="name" required value="${esc(p?.name||"")}"></label><label><span>${t("description")}</span><textarea name="description">${esc(p?.description||"")}</textarea></label><label><span>${t("unitPrice")} *</span><input name="price" type="number" min="0" step=".01" required value="${p?.price||0}"></label><label><span>${currentLang==="ar"?"تكلفة الوحدة":currentLang==="fr"?"Coût unitaire":"Unit cost"}</span><input name="cost" type="number" min="0" step=".01" value="${p?.cost||0}"></label><label><span>${currentLang==="ar"?"كمية المخزون":currentLang==="fr"?"Quantité en stock":"Stock quantity"}</span><input name="stock" type="number" min="0" step=".01" value="${p?.stock||0}"></label><label><span>${currentLang==="ar"?"تنبيه انخفاض المخزون عند":currentLang==="fr"?"Seuil d’alerte de stock":"Low stock alert at"}</span><input name="lowStock" type="number" min="0" step=".01" value="${p?.lowStock||0}"></label><label><span><input name="trackStock" type="checkbox" ${p?.trackStock?"checked":""} style="width:auto"> ${currentLang==="ar"?"تتبع المخزون وخصم الكمية عند إصدار الفاتورة":currentLang==="fr"?"Suivre le stock et déduire les quantités à la facturation":"Track stock and deduct quantity when invoiced"}</span></label>`,d=>{const x={id:p?.id||crypto.randomUUID(),name:d.get("name").trim(),description:d.get("description"),price:+d.get("price"),cost:+d.get("cost")||0,stock:+d.get("stock")||0,lowStock:+d.get("lowStock")||0,trackStock:d.get("trackStock")==="on"};if(db.products.some(z=>z.id!==x.id&&String(z.name||"").trim().toLowerCase()===x.name.toLowerCase())){toast(currentLang==="ar"?"يوجد منتج بهذا الاسم بالفعل.":"A product with this name already exists.");return}const before=p?Number(p.stock)||0:0;if(p)db.products=db.products.map(z=>z.id===p.id?x:z);else db.products.push(x);if(x.trackStock&&x.stock!==before) {db.stockMoves=db.stockMoves||[];db.stockMoves.push({id:crypto.randomUUID(),productId:x.id,name:x.name,date:today(),delta:x.stock-before,note:p?"Product form stock adjustment":"Opening stock"})}saveDB();toast(currentLang==="ar"?"تم حفظ العنصر":currentLang==="fr"?"Article enregistré":"Item saved")})}
function previewInvoice(id){const i=db.invoices.find(x=>x.id===id);if(!i)return;const b=db.business;const w=window.open("","_blank");if(!w){toast("Allow pop-ups to print the invoice");return}const rows=i.items.map(x=>`<tr><td>${esc(x.name)}</td><td>${x.qty}</td><td>${money(x.price,i.currency)}</td><td>${money(x.qty*x.price,i.currency)}</td></tr>`).join("");w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(i.number)}</title><style>body{font-family:Arial,sans-serif;color:#222;padding:35px;max-width:850px;margin:auto}header{display:flex;justify-content:space-between;border-bottom:3px solid #7650b8;padding-bottom:20px}h1{color:#7650b8}table{width:100%;border-collapse:collapse;margin-top:25px}th,td{text-align:left;padding:12px;border-bottom:1px solid #ddd}th{background:#f2eef8}.meta{display:flex;justify-content:space-between;margin:28px 0}.totals{margin:22px 0 0 auto;width:260px}.totals div{display:flex;justify-content:space-between;padding:7px}.grand{font-size:20px;font-weight:bold;border-top:2px solid #7650b8}.notes{margin-top:30px;color:#555}@media print{button{display:none}}</style></head><body><header><div><h1>${esc(b.businessName||"BillCraft")}</h1><p>${esc(b.address||"")}</p><p>${esc(b.email||"")} ${esc(b.phone||"")}</p></div><div><h2>INVOICE</h2><b>${esc(i.number)}</b></div></header><div class="meta"><div><b>Bill to</b><p>${esc(clientName(i.clientId))}</p></div><div><p>Date: ${esc(i.date)}</p><p>Due: ${esc(i.dueDate||"—")}</p></div></div><table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><div class="totals"><div><span>Subtotal</span><b>${money(i.subtotal,i.currency)}</b></div><div><span>Discount (${i.discount}%)</span><b>− ${money(i.subtotal*i.discount/100,i.currency)}</b></div><div><span>Tax (${i.tax}%)</span><b>${money(i.subtotal*(1-i.discount/100)*i.tax/100,i.currency)}</b></div><div class="grand"><span>Total</span><b>${money(i.total,i.currency)}</b></div></div><p class="notes">${esc(i.notes||"")}</p><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);w.document.close()}
document.addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(!b)return;const id=b.dataset.id,act=b.dataset.action;if(act==="preview")previewInvoice(id);if(act==="toggle"){const i=db.invoices.find(x=>x.id===id);if(i&&i.status!=="paid"){const remaining=invoiceOutstanding(i);if(remaining>0){i.payments=i.payments||[];i.payments.push({id:crypto.randomUUID(),amount:remaining,date:today(),method:"manual"});i.paidAmount=invoiceCollected(i)+remaining;i.status="paid";saveDB()}}}if(act==="edit")openInvoice(db.invoices.find(x=>x.id===id));if(act==="delete"&&confirm(currentLang==="ar"?"هل تريد حذف هذه الفاتورة؟ ستتم إعادة الكميات المصروفة إلى المخزون.":currentLang==="fr"?"Supprimer cette facture ? Le stock vendu sera restauré.":"Delete this invoice? Sold stock quantities will be restored.")){const inv=db.invoices.find(x=>x.id===id);restoreInvoiceStock(inv);db.invoices=db.invoices.filter(x=>x.id!==id);saveDB()}if(act==="edit-client")clientForm(db.clients.find(x=>x.id===id));if(act==="delete-client"&&confirm(currentLang==="ar"?"حذف العميل؟":"Delete client?")){db.clients=db.clients.filter(x=>x.id!==id);saveDB()}if(act==="edit-product")productForm(db.products.find(x=>x.id===id));if(act==="delete-product"){const p=db.products.find(x=>x.id===id),used=p&&(db.invoices||[]).some(i=>i.stockApplied&&(i.items||[]).some(line=>line.productId===id||(!line.productId&&String(line.name||"").trim().toLowerCase()===String(p.name||"").trim().toLowerCase())));if(used){toast(currentLang==="ar"?"لا يمكن حذف منتج مرتبط بفواتير أثرت في المخزون.":"Cannot delete a product referenced by stock-applied invoices.");return}if(confirm(currentLang==="ar"?"حذف العنصر؟":"Delete item?")){db.products=db.products.filter(x=>x.id!==id);saveDB()}}});
$$(".nav-item").forEach(b=>b.onclick=()=>navigate(b.dataset.page));$$("[data-goto]").forEach(b=>b.onclick=()=>navigate(b.dataset.goto));
$("#newInvoiceTop").onclick=$("#newInvoiceBtn").onclick=()=>openInvoice();$("#addLine").onclick=()=>addInvoiceLine();$("#closeModal").onclick=$("#cancelModal").onclick=closeInvoice;$("#modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeInvoice()});
$("#addClientBtn").onclick=()=>clientForm();$("#addProductBtn").onclick=()=>productForm();$("#closeSmallModal").onclick=()=>$("#smallModalBackdrop").classList.remove("show");
function exportInvoicesCSV(){
 const headers=currentLang==="ar"?["رقم الفاتورة","العميل","التاريخ","تاريخ الاستحقاق","الحالة","العملة","المجموع","العناصر"]:currentLang==="fr"?["Numéro","Client","Date","Échéance","Statut","Devise","Total","Articles"]:["Invoice #","Client","Date","Due date","Status","Currency","Total","Items"];
 const rows=db.invoices.map(i=>[i.number,clientName(i.clientId),i.date,i.dueDate||"",i.status==="paid"?(currentLang==="ar"?"مدفوعة":currentLang==="fr"?"Payée":"Paid"):isOverdue(i)?t("overdue"):(currentLang==="ar"?"غير مدفوعة":currentLang==="fr"?"Impayée":"Unpaid"),i.currency||db.business.currency||"DZD",i.total,i.items.map(x=>x.name+" × "+x.qty).join(" | ")]);
 const cell=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
 const content="\\uFEFF"+[headers,...rows].map(r=>r.map(cell).join(",")).join("\\r\\n");
 const url=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="billcraft-invoices-"+today()+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$("#invoiceSearch").oninput=renderInvoices;$("#statusFilter").onchange=renderInvoices;$("#exportInvoicesCSV").onclick=exportInvoicesCSV;$("#clientSearch").oninput=renderClients;function downloadRowsCSV(name,headers,rows){const cell=v=>'"'+String(v??"").replace(/"/g,'""')+'"',data="\uFEFF"+[headers,...rows].map(row=>row.map(cell).join(",")).join("\r\n"),url=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}$("#exportClientsCSV").onclick=()=>downloadRowsCSV("billcraft-clients.csv",["Name","Email","Phone","Address"],db.clients.map(c=>[c.name,c.email,c.phone,c.address]));$("#exportProductsCSV").onclick=()=>downloadRowsCSV("billcraft-products.csv",["Name","Description","Price","Currency","Cost","Stock","Track stock"],db.products.map(p=>[p.name,p.description,p.price,db.business.currency,p.cost,p.stock,p.trackStock?"Yes":"No"]));$("#menuBtn").onclick=()=>$("#sidebar").classList.toggle("open");
$("#languageSelect").onchange=e=>{currentLang=e.target.value;localStorage.setItem("bc_lang",currentLang);renderAll()};
$("#settingsForm").addEventListener("submit",e=>{e.preventDefault();const d=new FormData(e.currentTarget),media={logo:db.business.logo||"",signature:db.business.signature||"",stamp:db.business.stamp||""};db.business={...db.business,...Object.fromEntries(d.entries()),...media};saveDB();$("#settingsMessage").textContent=currentLang==="ar"?"تم الحفظ بنجاح":"Saved successfully";setTimeout(()=>$("#settingsMessage").textContent="",2500)});
async function optimizeBusinessImage(file){if(!file||!file.type.startsWith("image/"))throw Error("اختر ملف صورة صالحاً");if(file.size>8*1024*1024)throw Error("حجم الصورة الأصلي يجب ألا يتجاوز 8MB");const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error("تعذرت قراءة الصورة"));reader.readAsDataURL(file)});const img=await new Promise((resolve,reject)=>{const el=new Image();el.onload=()=>resolve(el);el.onerror=()=>reject(Error("ملف الصورة غير صالح"));el.src=data});const scale=Math.min(1,900/Math.max(img.width,img.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL("image/jpeg",.78)}
["logo","signature","stamp"].forEach(kind=>{const input=$("#business"+kind[0].toUpperCase()+kind.slice(1));if(!input)return;input.addEventListener("change",async()=>{const file=input.files[0];if(!file)return;try{const data=await optimizeBusinessImage(file);db.business[kind]=data;saveDB();renderBusinessImage(kind);toast(currentLang==="ar"?"تم حفظ الصورة ومزامنتها":"Image saved and synced")}catch(err){toast(err.message||"Image upload failed")}input.value=""})});
function renderBusinessImage(kind){const img=$("#"+kind+"Preview"),remove=$("#remove"+kind[0].toUpperCase()+kind.slice(1));if(!img)return;const src=(db.business||{})[kind]||"";img.src=src;img.hidden=!src;if(remove)remove.hidden=!src}
["logo","signature","stamp"].forEach(renderBusinessImage);
document.addEventListener("click",e=>{const b=e.target.closest("[data-remove-business-image]");if(!b)return;const kind=b.dataset.removeBusinessImage;if(!["logo","signature","stamp"].includes(kind))return;db.business[kind]="";saveDB();renderBusinessImage(kind);toast(currentLang==="ar"?"تم حذف الصورة":"Image removed")});
function fillSettings(){const f=$("#settingsForm");Object.entries(db.business).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v});["logo","signature","stamp"].forEach(renderBusinessImage)}
function validateBackupData(data){if(!data||typeof data!=="object"||Array.isArray(data)||!data.business||typeof data.business!=="object"||Array.isArray(data.business))return false;for(const key of ["clients","products","invoices","quotes","expenses","recurring","stockMoves"]){if(data[key]!==undefined&&(!Array.isArray(data[key])||data[key].length>100000))return false}for(const key of ["clients","products","invoices","quotes","expenses","recurring","stockMoves"]){if((data[key]||[]).some(x=>!x||typeof x!=="object"||Array.isArray(x)))return false}for(const inv of data.invoices||[]){if(inv.items!==undefined&&!Array.isArray(inv.items))return false;if((inv.items||[]).some(x=>!x||typeof x!=="object"||!Number.isFinite(Number(x.qty))||!Number.isFinite(Number(x.price))))return false;if(inv.total!==undefined&&!Number.isFinite(Number(inv.total)))return false}for(const p of data.products||[]){if(p.name!==undefined&&typeof p.name!=="string")return false;if(p.price!==undefined&&!Number.isFinite(Number(p.price)))return false}return true}
$("#exportData").onclick=()=>{try{const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="billcraft-backup-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);toast(currentLang==="ar"?"تم تجهيز النسخة الاحتياطية":"Backup downloaded")}catch(err){toast(currentLang==="ar"?"تعذر إنشاء النسخة الاحتياطية":"Could not create backup")}};
$("#importData").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>20*1024*1024)throw Error("size");const data=JSON.parse(await file.text());if(!validateBackupData(data))throw Error("shape");if(!confirm(currentLang==="ar"?"ستستبدل هذه النسخة جميع بيانات حسابك الحالية على هذا الجهاز والسحابة. هل أنشأت نسخة احتياطية من بياناتك الحالية وتريد المتابعة؟":currentLang==="fr"?"Cette sauvegarde remplacera les données actuelles sur cet appareil et dans le cloud. Continuer ?":"This backup will replace your current data on this device and in the cloud. Continue?"))return;db=normalizeDB(data);saveDB();fillSettings();await syncCloud();const failed=$("#syncStatus")?.dataset.state==="error";toast(failed?(currentLang==="ar"?"تمت الاستعادة محلياً لكن تعذرت مزامنة السحابة. احتفظ بالنسخة وأعد المحاولة.":"Restored locally, but cloud sync failed. Keep the backup and retry."):(currentLang==="ar"?"تمت استعادة النسخة ومزامنتها":"Backup restored and synced"))}catch(err){toast(currentLang==="ar"?"ملف النسخة غير صالح أو يتجاوز الحجم المسموح (20MB)":"Invalid backup file or size exceeds 20MB")}finally{e.target.value=""}};
$("#clearData").onclick=()=>{if(confirm(currentLang==="ar"?"سيتم حذف كل بيانات BillCraft من هذا الجهاز. هل أنت متأكد؟":"Delete all BillCraft data on this device?")){db=structuredClone(defaults);saveDB();fillSettings();toast(currentLang==="ar"?"تم حذف البيانات":"Data cleared")}};
$("#avatarBtn").onclick=()=>navigate("settings");
$("#signOutBtn").onclick=async()=>{if(cloud){await syncCloud();if($("#syncStatus")?.dataset.state==="error"){toast(currentLang==="ar"?"تعذر تأكيد الحفظ. أعد الاتصال ثم حاول تسجيل الخروج.":currentLang==="fr"?"Enregistrement non confirmé. Reconnectez-vous avant de vous déconnecter.":"Save not confirmed. Reconnect and try signing out again.");return}await cloud.auth.signOut()}};
fillSettings();renderAll();
renderAuthMode();initCloudAuth();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
window.addEventListener("online",()=>{if(currentUser)syncCloud()});

// BillCraft Quotes module
let quoteEditorMode=false;
function quoteT(ar,en,fr){return currentLang==="ar"?ar:currentLang==="fr"?fr:en}
function renderQuotes(){const body=$("#quoteTable");if(!body)return;db.quotes=db.quotes||[];const rows=db.quotes.slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));body.innerHTML=rows.length?rows.map(q=>{const st=q.expiry&&q.expiry<today()&&q.status!=="accepted"&&q.status!=="rejected"?"expired":q.status||"draft";const labels={draft:t("draft"),sent:t("sent"),accepted:t("accepted"),rejected:t("rejected"),expired:t("expired")};return "<tr><td><b>"+esc(q.number)+"</b></td><td>"+esc(clientName(q.clientId))+"</td><td>"+esc(q.date)+"</td><td>"+esc(q.expiry||"—")+"</td><td>"+money(q.total,q.currency)+"</td><td><span class=\"status "+st+"\">"+(labels[st]||st)+"</span></td><td><button class=\"action-btn\" data-qaction=\"preview\" data-id=\""+q.id+"\">PDF</button><button class=\"action-btn\" data-qaction=\"edit\" data-id=\""+q.id+"\">✎</button><select class=\"quote-status-select\" data-qaction=\"status\" data-id=\""+q.id+"\"><option value=\"draft\" "+(st==="draft"?"selected":"")+">"+t("draft")+"</option><option value=\"sent\" "+(st==="sent"?"selected":"")+">"+t("sent")+"</option><option value=\"accepted\" "+(st==="accepted"?"selected":"")+">"+t("accepted")+"</option><option value=\"rejected\" "+(st==="rejected"?"selected":"")+">"+t("rejected")+"</option></select><button class=\"action-btn\" data-qaction=\"convert\" data-id=\""+q.id+"\">"+quoteT("فاتورة","Invoice","Facture")+"</button><button class=\"action-btn\" data-qaction=\"delete\" data-id=\""+q.id+"\">×</button></td></tr>"}).join(""):"<tr><td colspan=\"7\" class=\"empty-cell\">"+quoteT("لا توجد عروض أسعار بعد.","No quotes yet.","Aucun devis.")+"</td></tr>"}
const baseRenderAll=renderAll;renderAll=function(){baseRenderAll();renderQuotes()};
function openQuoteEditor(q){quoteEditorMode=true;openInvoice();const f=$("#invoiceForm");f.elements.id.value=q?q.id:"";f.elements.number.value=q?q.number:"QT-"+String(Date.now()).slice(-6);f.elements.date.value=q?q.date:today();f.elements.dueDate.value=q?q.expiry:"";f.elements.currency.value=q?q.currency:(db.business.currency||"DZD");f.elements.clientId.value=q?q.clientId:"";f.elements.discount.value=q?q.discount||0:0;f.elements.tax.value=q?q.tax:(db.business.tax||0);f.elements.notes.value=q?q.notes||"":"";$("#invoiceLines").innerHTML="";(q?q.items:[{name:"",qty:1,price:0}]).forEach(addInvoiceLine);$("#modalTitle").textContent=quoteT("عرض سعر جديد","New quote","Nouveau devis");}
document.addEventListener("submit",function(e){if(e.target.id!=="invoiceForm"||!quoteEditorMode)return;e.preventDefault();e.stopImmediatePropagation();const f=e.target,items=$$(".invoice-line",$("#invoiceLines")).map(r=>({name:r.querySelector(".line-name").value.trim(),productId:r.dataset.productId||"",qty:+r.querySelector(".line-qty").value||1,price:+r.querySelector(".line-price").value||0})).filter(x=>x.name);if(!items.length){toast(quoteT("أضف عنصراً واحداً على الأقل.","Add at least one item.","Ajoutez au moins un article."));return}const number=f.elements.number.value.trim(),id=f.elements.id.value,existing=(db.quotes||[]).find(q=>q.id===id);if((db.quotes||[]).some(q=>q.number.toLowerCase()===number.toLowerCase()&&q.id!==id)){toast(quoteT("رقم العرض مستخدم.","Quote number already used.","Numéro de devis déjà utilisé."));return}const subtotal=items.reduce((s,x)=>s+x.qty*x.price,0),discount=Math.min(100,Math.max(0,+f.elements.discount.value||0)),tax=Math.max(0,+f.elements.tax.value||0),total=subtotal*(1-discount/100)*(1+tax/100);const q={id:id||crypto.randomUUID(),number,date:f.elements.date.value,expiry:f.elements.dueDate.value,clientId:f.elements.clientId.value,items,subtotal,discount,tax,total,currency:f.elements.currency.value,notes:f.elements.notes.value,status:existing?existing.status:"draft",createdAt:existing?existing.createdAt:Date.now(),convertedTo:existing?.convertedTo||""};db.quotes=db.quotes||[];if(existing)db.quotes=db.quotes.map(x=>x.id===id?q:x);else db.quotes.push(q);quoteEditorMode=false;saveDB();closeInvoice();toast(quoteT("تم حفظ عرض السعر.","Quote saved.","Devis enregistré."));},true);
document.addEventListener("click",function(e){const b=e.target.closest("[data-qaction]");if(!b)return;const q=(db.quotes||[]).find(x=>x.id===b.dataset.id);if(!q)return;const act=b.dataset.qaction;if(act==="edit")openQuoteEditor(q);if(act==="status"){q.status=b.value;saveDB();renderQuotes()}if(act==="delete"&&confirm(quoteT("حذف عرض السعر؟","Delete this quote?","Supprimer ce devis ?"))){db.quotes=db.quotes.filter(x=>x.id!==q.id);saveDB();renderQuotes()}if(act==="convert"){if(q.convertedTo){toast(quoteT("تم تحويل هذا العرض مسبقاً إلى فاتورة.","This quote was already converted.","Ce devis a déjà été converti."));return}if(q.status!=="accepted"){toast(quoteT("غيّر الحالة إلى مقبول أولاً.","Mark the quote accepted first.","Marquez le devis accepté d’abord."));return}const items=(q.items||[]).map(line=>({...line,productId:line.productId||db.products.find(p=>String(p.name||"").trim().toLowerCase()===String(line.name||"").trim().toLowerCase())?.id||""}));const plan=invoiceStockPlan(null,items);if(plan.error){toast(plan.error);return}const n="BC-"+String(Date.now()).slice(-6);applyStockChanges(plan,"Quote conversion "+q.number);db.invoices.push({...q,items,id:crypto.randomUUID(),number:n,dueDate:"",status:"unpaid",paidAmount:0,payments:[],stockApplied:true,quoteId:q.id,createdAt:Date.now()});q.convertedTo=n;saveDB();toast(quoteT("تم تحويل العرض إلى فاتورة وتحديث المخزون.","Quote converted and stock updated.","Devis converti et stock mis à jour."))}});
$("#newQuoteBtn").addEventListener("click",()=>openQuoteEditor(null));

// Reset quote mode when leaving the quote editor or opening a regular invoice.
document.addEventListener("click",function(e){const id=e.target.closest("button")?.id;if(id==="newInvoiceBtn"||id==="newInvoiceTop"||id==="closeModal"||id==="cancelModal")quoteEditorMode=false;});
document.addEventListener("change",function(e){const s=e.target.closest("select[data-qaction=status]");if(!s)return;const q=(db.quotes||[]).find(x=>x.id===s.dataset.id);if(q){q.status=s.value;saveDB();renderQuotes()}});
renderQuotes();


function openBusinessDocumentPreview(doc,kind){
 const b=db.business||{},q=kind==="quote",lang=currentLang;
 const L=lang==="ar"?{title:q?"عرض سعر":"فاتورة",client:"العميل",date:"التاريخ",expiry:q?"صالح حتى":"تاريخ الاستحقاق",item:"العنصر",qty:"الكمية",price:"سعر الوحدة",sum:"الإجمالي",sub:"المجموع الفرعي",discount:"الخصم",tax:"الضريبة",total:"المجموع النهائي",notes:"ملاحظات",print:"طباعة",close:"إغلاق",thanks:"شكراً لتعاملك معنا"}:lang==="fr"?{title:q?"DEVIS":"FACTURE",client:"Client",date:"Date",expiry:q?"Valable jusqu'au":"Échéance",item:"Article",qty:"Qté",price:"Prix unitaire",sum:"Total",sub:"Sous-total",discount:"Remise",tax:"Taxe",total:"Total général",notes:"Notes",print:"Imprimer",close:"Fermer",thanks:"Merci pour votre confiance"}:{title:q?"QUOTATION":"INVOICE",client:"Bill to",date:"Date",expiry:q?"Valid until":"Due date",item:"Item",qty:"Qty",price:"Unit price",sum:"Line total",sub:"Subtotal",discount:"Discount",tax:"Tax",total:"Grand total",notes:"Notes",print:"Print",close:"Close",thanks:"Thank you for your business"};
 const w=window.open("","_blank");if(!w){toast(lang==="ar"?"اسمح بالنوافذ المنبثقة للمعاينة":"Allow pop-ups to preview");return}
 const cur=doc.currency||b.currency||"DZD",sub=Number(doc.subtotal)||0,dis=Number(doc.discount)||0,tax=Number(doc.tax)||0;
 const rows=(doc.items||[]).map((x,n)=>"<tr><td>"+(n+1)+"</td><td>"+esc(x.name)+"</td><td>"+(Number(x.qty)||0)+"</td><td>"+money(x.price,cur)+"</td><td>"+money((Number(x.qty)||0)*(Number(x.price)||0),cur)+"</td></tr>").join("");
 const imgTag=(src,cls,alt)=>src?'<img class="'+cls+'" src="'+src+'" alt="'+alt+'">' : "";
 const css="*{box-sizing:border-box}body{margin:0;background:#f1eef4;color:#28232e;font:14px/1.55 Arial,Tahoma,sans-serif}.tools{position:sticky;top:0;display:flex;justify-content:center;gap:10px;padding:14px;background:#171321}.tools button{border:0;border-radius:9px;padding:11px 20px;font-weight:bold;cursor:pointer}.print{background:#9368df;color:white}.close{background:#382e45;color:white}.paper{width:min(900px,calc(100% - 30px));min-height:1050px;margin:25px auto;background:white;padding:48px;box-shadow:0 8px 35px #0001}.bar{height:6px;background:linear-gradient(90deg,#7045b6,#b18aff);margin:-48px -48px 35px}.head{display:flex;justify-content:space-between;gap:20px;border-bottom:1px solid #e9e4ee;padding-bottom:22px}.brand{font-size:25px;color:#7045b6;margin:0}.muted{font-size:12px;color:#777}.doctype{text-align:end;color:#7045b6}.doctype h2{margin:0 0 8px}.meta{display:flex;justify-content:space-between;gap:20px;margin:28px 0}.client{background:#f8f6fa;padding:15px;border-radius:9px;min-width:40%}.dates{text-align:end}.dates p{margin:5px 0}table{width:100%;border-collapse:collapse;margin-top:20px}th{background:#f0ebf7;text-align:start;padding:12px;color:#514263}td{padding:12px;border-bottom:1px solid #eee;font-size:12px}.totals{width:min(330px,100%);margin:25px 0 0 auto}.totals div{display:flex;justify-content:space-between;padding:8px 3px;border-bottom:1px solid #eee}.grand{font-size:19px;font-weight:bold;color:#7045b6;border-top:2px solid #7045b6}.notes{margin-top:30px;padding:15px;background:#faf9fb;border-inline-start:3px solid #9368df;white-space:pre-wrap}.foot{text-align:center;color:#888;border-top:1px solid #eee;margin-top:45px;padding-top:15px;font-size:11px}.brand-logo{display:block;max-width:145px;max-height:85px;object-fit:contain;margin-bottom:12px}.signatures{display:flex;justify-content:flex-end;gap:24px;margin-top:55px;break-inside:avoid}.signatures>div{min-width:140px;text-align:center;color:#555;font-size:11px}.signatures img{display:block;max-width:150px;max-height:75px;object-fit:contain;margin:0 auto 8px}.signatures span{display:block;border-top:1px solid #aaa;padding-top:6px}@media(max-width:600px){.paper{width:100%;margin:0;padding:22px}.bar{margin:-22px -22px 25px}.brand{font-size:19px}.meta{gap:8px}.client{padding:10px}}@page{size:A4;margin:14mm}@media print{body{background:white}.tools{display:none}.paper{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}.bar{margin:0 0 24px}.head,.meta,table,.totals,.notes,.foot,tr{break-inside:avoid}thead{display:table-header-group}}";
 const html='<!doctype html><html lang="'+lang+'" dir="'+(lang==="ar"?"rtl":"ltr")+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(doc.number)+'</title><style>'+css+'</style></head><body><div class="tools"><button class="print" onclick="window.print()">▣ '+L.print+'</button><button class="close" onclick="window.close()">✕ '+L.close+'</button></div><main class="paper"><div class="bar"></div><header class="head"><div>'+imgTag(b.logo,"brand-logo","Business logo")+'<h1 class="brand">'+esc(b.businessName||"BillCraft")+'</h1><div class="muted">'+esc(b.address||"")+'</div><div class="muted">'+esc(b.email||"")+(b.phone?" · "+esc(b.phone):"")+'</div></div><div class="doctype"><h2>'+L.title+'</h2><b>'+esc(doc.number)+'</b></div></header><section class="meta"><div class="client"><b>'+L.client+'</b><div>'+esc(clientName(doc.clientId))+'</div></div><div class="dates"><p><b>'+L.date+':</b> '+esc(doc.date||"—")+'</p><p><b>'+L.expiry+':</b> '+esc(q?(doc.expiry||"—"):(doc.dueDate||"—"))+'</p></div></section><table><thead><tr><th>#</th><th>'+L.item+'</th><th>'+L.qty+'</th><th>'+L.price+'</th><th>'+L.sum+'</th></tr></thead><tbody>'+rows+'</tbody></table><section class="totals"><div><span>'+L.sub+'</span><b>'+money(sub,cur)+'</b></div><div><span>'+L.discount+' ('+dis+'%)</span><b>− '+money(sub*dis/100,cur)+'</b></div><div><span>'+L.tax+' ('+tax+'%)</span><b>'+money(sub*(1-dis/100)*tax/100,cur)+'</b></div><div class="grand"><span>'+L.total+'</span><b>'+money(doc.total,cur)+'</b></div></section>'+(doc.notes?'<section class="notes"><b>'+L.notes+'</b><div>'+esc(doc.notes)+'</div></section>':'')+(b.signature||b.stamp?'<section class="signatures">'+(b.signature?'<div>'+imgTag(b.signature,"","Signature")+'<span>'+(lang==="ar"?"التوقيع":lang==="fr"?"Signature":"Signature")+'</span></div>':"")+(b.stamp?'<div>'+imgTag(b.stamp,"","Stamp")+'<span>'+(lang==="ar"?"الختم":lang==="fr"?"Cachet":"Stamp")+'</span></div>':"")+'</section>':"")+'<footer class="foot">'+L.thanks+'</footer></main></body></html>';
 w.document.open();w.document.write(html);w.document.close();
}
function previewInvoice(id){const x=(db.invoices||[]).find(v=>v.id===id);if(x)openBusinessDocumentPreview(x,"invoice")}
function previewQuote(id){const x=(db.quotes||[]).find(v=>v.id===id);if(x)openBusinessDocumentPreview(x,"quote")}
document.addEventListener("click",function(e){const x=e.target.closest("[data-qaction=preview]");if(x)previewQuote(x.dataset.id)});



// BillCraft V30: authentication initialization, manual sync, and PWA support.
(()=>{
 const syncButton=$("#syncNowBtn"),installButton=$("#installAppBtn");
 let installPrompt=null;
 if(syncButton)syncButton.addEventListener("click",async()=>{
   if(!navigator.onLine){toast(currentLang==="ar"?"لا يوجد اتصال بالإنترنت. ستتم المزامنة عند عودته.":"Sync will resume when online.");return}
   if(!currentUser||!cloud){toast(currentLang==="ar"?"سجّل الدخول أولاً.":"Please sign in first.");return}
   syncButton.disabled=true;
   try{
    if($("#syncStatus")?.dataset.state==="conflict"){
     const recoveryKey=DB_KEY+"_"+currentUser.id+"_recovery_backup";
     let backupData=conflictRecoveryData||db;
     try{const saved=JSON.parse(localStorage.getItem(recoveryKey)||"null");if(saved?.data&&!conflictRecoveryData)backupData=normalizeDB(saved.data)}catch{}
     const msg=currentLang==="ar"?"يوجد تعارض بين نسختين. سيتم تنزيل نسخة احتياطية من بيانات هذا الجهاز أولاً، ثم تحميل النسخة السحابية الأحدث دون استبدالها ببيانات الجهاز. هل تريد المتابعة؟":currentLang==="fr"?"Conflit détecté. Une sauvegarde locale sera téléchargée avant de charger la dernière version cloud. Continuer ?":"A conflict exists. A local backup will be downloaded before loading the latest cloud copy without overwriting it. Continue?";
     if(!confirm(msg))return;
     const blob=new Blob([JSON.stringify(backupData,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
     a.href=url;a.download="billcraft-conflict-recovery-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
     await loadLatestCloudData(currentUser);
     conflictRecoveryData=null;
     toast(currentLang==="ar"?"تم تنزيل النسخة الاحتياطية وتحميل أحدث نسخة سحابية.":"Backup downloaded and latest cloud copy loaded.");
    }else{
     await syncCloud();
     const state=$("#syncStatus")?.dataset.state;
     toast(state==="conflict"?(currentLang==="ar"?"اكتُشف تعارض؛ لم يتم استبدال النسخة السحابية. اضغط مزامنة مرة أخرى لمراجعته بأمان.":"Conflict detected; cloud data was not overwritten. Press Sync again to review safely."):state==="error"?(currentLang==="ar"?"فشلت المزامنة. احتفظ بنسخة احتياطية.":"Sync failed. Keep a backup."):(currentLang==="ar"?"تم التحقق من الحفظ السحابي.":"Cloud save verified."));
    }
   }catch(err){toast(currentLang==="ar"?"تعذر حل التعارض. احتُفظ بالبيانات المحلية.":"Could not resolve conflict. Local data was kept.");console.error(err)}
   finally{syncButton.disabled=false}
  });window.addEventListener("offline",()=>setSyncStatus(currentLang==="ar"?"غير متصل — ستتم المزامنة لاحقاً":currentLang==="fr"?"Hors ligne — synchronisation ultérieure":"Offline — sync will resume later","busy"));
 window.addEventListener("online",()=>{if(currentUser&&cloud)syncCloud();else setSyncStatus(currentLang==="ar"?"متصل بالإنترنت":currentLang==="fr"?"Connecté":"Online","ok")});
 window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;if(installButton)installButton.hidden=false});
 if(installButton)installButton.addEventListener("click",async()=>{
  if(!installPrompt){toast(currentLang==="ar"?"استخدم قائمة المتصفح ثم اختر إضافة إلى الشاشة الرئيسية.":currentLang==="fr"?"Utilisez le menu du navigateur puis Ajouter à l'écran d'accueil.":"Use your browser menu and choose Add to Home screen.");return}
  installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;installButton.hidden=true;
 });
 window.addEventListener("appinstalled",()=>{if(installButton)installButton.hidden=true;toast(currentLang==="ar"?"تم تثبيت BillCraft.":currentLang==="fr"?"BillCraft est installé.":"BillCraft installed.")});
 if(installButton&&window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)installButton.hidden=true;
})();

