(() => {
  const $ = (id) => document.getElementById(id);
  const configured = window.SUPABASE_URL && window.SUPABASE_ANON_KEY &&
    !window.SUPABASE_URL.includes("PASTE_") && !window.SUPABASE_ANON_KEY.includes("PASTE_");
  const db = configured && window.supabase ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
  let opportunities = [], currentSession = null;
  const slugify = (s) => String(s||"").toLowerCase().trim().replace(/[^a-z0-9\u0600-\u06ff]+/g,"-").replace(/^-+|-+$/g,"") || "opportunity";
  const pageUrl = (slug) => `${location.origin}${location.pathname}?opportunity=${encodeURIComponent(slug)}`;

  $("year").textContent = new Date().getFullYear();
  $("menuToggle").addEventListener("click", () => $("mainNav").classList.toggle("open"));
  document.querySelectorAll("#mainNav a").forEach(a => a.addEventListener("click", () => $("mainNav").classList.remove("open")));
  $("adminOpen").addEventListener("click", () => openModal("adminModal"));
  document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => closeModal(b.dataset.close)));
  document.querySelectorAll(".modal-backdrop").forEach(b => b.addEventListener("click", e => { if(e.target===b)b.hidden=true; }));
  $("searchInput").addEventListener("input", renderCards);
  $("categoryFilter").addEventListener("change", renderCards);
  $("levelFilter").addEventListener("change", renderCards);

  function openModal(id){ $(id).hidden=false; }
  function closeModal(id){ $(id).hidden=true; }
  function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
  function safe(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function validUrl(url){try{const u=new URL(url);return ["https:","http:"].includes(u.protocol)?u.href:"#";}catch{return "#";}}

  async function loadOpportunities(){
    if(!db){$("opportunityGrid").innerHTML='<div class="loading">برای نمایش زنده فرصت‌ها، تنظیمات اتصال پایگاه داده در فایل config.js باید تکمیل شود.</div>';return;}
    const {data,error}=await db.from("opportunities").select("*").eq("published",true).order("created_at",{ascending:false});
    if(error){$("opportunityGrid").innerHTML='<div class="loading">بارگذاری اطلاعات موفق نشد. تنظیمات Supabase را بررسی کنید.</div>';return;}
    opportunities=data||[];renderCards();
    const requestedSlug = new URLSearchParams(location.search).get("opportunity");
    if(requestedSlug){ const match=opportunities.find(o=>(o.slug||slugify(o.title))===requestedSlug); if(match) showDetail(match.id); }
    setupAds();
  }
  function renderCards(){
    const q=$("searchInput").value.trim().toLowerCase(), cat=$("categoryFilter").value, mode=$("levelFilter").value;
    const list=opportunities.filter(o=>(cat==="all"||o.category===cat)&&(mode==="all"||o.mode===mode)&&[o.title,o.organization,o.summary,o.details].join(" ").toLowerCase().includes(q));
    $("resultsCount").textContent=`${list.length} فرصت`;
    $("emptyState").hidden=list.length!==0;
    $("opportunityGrid").innerHTML=list.map(o=>`<article class="op-card">
      <div class="op-meta"><span class="badge">${safe(o.category)}</span><span class="mode">${safe(o.mode)}</span></div>
      <h3>${safe(o.title)}</h3><div class="org">${safe(o.organization||"فرصت آموزشی")}</div>
      <p>${safe(o.summary||"برای دیدن جزئیات این فرصت کلیک کنید.")}</p>
      <div class="op-bottom"><span class="deadline">${o.deadline?"مهلت: "+safe(o.deadline):"مهلت را بررسی کنید"}</span><button class="details-btn" data-detail="${safe(o.id)}">جزئیات بیشتر ←</button></div>
    </article>`).join("");
    document.querySelectorAll("[data-detail]").forEach(b=>b.addEventListener("click",()=>showDetail(b.dataset.detail)));
  }
  function showDetail(id){
    const o=opportunities.find(x=>String(x.id)===String(id));if(!o)return;
    const official=validUrl(o.official_url), secondary=o.secondary_url?validUrl(o.secondary_url):"";
    const slug=o.slug||slugify(o.title);
    const shareUrl=pageUrl(slug);
    const shareText=`${o.title}\n${o.summary||""}\nجزئیات و شرایط در مسیر موفقیت: ${shareUrl}`;
    const wa=`https://wa.me/?text=${encodeURIComponent(shareText)}`;
    $("detailContent").innerHTML=`<span class="badge">${safe(o.category)} · ${safe(o.mode)}</span><h2>${safe(o.title)}</h2><div class="org">${safe(o.organization||"")}</div>
      <div class="detail-info"><span>مهلت: ${safe(o.deadline||"در منبع رسمی بررسی شود")}</span><span>آغاز: ${safe(o.start_date||"اعلام نشده")}</span><span>کشور: ${safe(o.country||"اعلام نشده")}</span><span>هزینه درخواست: ${safe(o.application_fee||"نامشخص")}</span><span>تمویل: ${safe(o.funding||"نامشخص")}</span></div>
      <h3>معرفی فرصت</h3><p>${safe(o.summary||"")}</p><h3>شرایط واجد شرایط بودن</h3><p>${safe(o.eligibility||"شرایط را در منبع رسمی بررسی کنید.")}</p><h3>مدارک مورد نیاز</h3><p>${safe(o.documents||"در منبع رسمی بررسی شود.")}</p><h3>مزایا</h3><p>${safe(o.benefits||"جزئیات مزایا در منبع رسمی درج شده است.")}</p><h3>جزئیات بیشتر</h3><p>${safe(o.details||"جزئیات بیشتری ثبت نشده است.")}</p>
      <div class="detail-links"><a class="btn btn-primary" href="${official}" target="_blank" rel="noopener noreferrer">Apply Now | درخواست بده ↗</a>${secondary?`<a class="btn btn-light" href="${secondary}" target="_blank" rel="noopener noreferrer">منبع دوم ↗</a>`:""}<a class="btn btn-light" href="${wa}" target="_blank" rel="noopener noreferrer">اشتراک در واتساپ</a><button class="btn btn-light" id="copyOpportunityLink">کاپی لینک صفحه</button></div>`;
    const copyBtn=$("copyOpportunityLink"); if(copyBtn) copyBtn.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(shareUrl);toast("لینک اختصاصی کاپی شد.");}catch{toast("لینک صفحه: "+shareUrl);}});
    openModal("detailModal");
  }

  $("loginBtn").addEventListener("click",login);
  async function login(){
    $("loginMessage").textContent="";
    if(!db){$("loginMessage").textContent="ابتدا تنظیمات Supabase را در config.js تکمیل کنید.";return;}
    const email=$("adminEmail").value.trim(),password=$("adminPassword").value;
    const {data,error}=await db.auth.signInWithPassword({email,password});
    if(error){$("loginMessage").textContent="ورود انجام نشد. ایمیل، رمز عبور و دسترسی مدیر را بررسی کنید.";return;}
    currentSession=data.session;
    const {data:admin,error:adminError}=await db.from("admin_users").select("user_id").eq("user_id",data.user.id).maybeSingle();
    if(adminError||!admin){await db.auth.signOut();currentSession=null;$("loginMessage").textContent="این حساب اجازه مدیریت سایت را ندارد.";return;}
    $("adminLoginView").hidden=true;$("adminDashboard").hidden=false;await loadAdminList();
  }
  $("logoutBtn").addEventListener("click",async()=>{if(db)await db.auth.signOut();currentSession=null;$("adminDashboard").hidden=true;$("adminLoginView").hidden=false;$("adminPassword").value="";closeModal("adminModal");});
  async function loadAdminList(){
    const {data,error}=await db.from("opportunities").select("*").order("created_at",{ascending:false});
    if(error){$("adminList").textContent="دریافت فهرست ممکن نشد.";return;}
    $("adminList").innerHTML=(data||[]).map(o=>`<div class="admin-row"><span>${safe(o.title)} ${o.published?"":"(پیش‌نویس)"}</span><button data-edit="${safe(o.id)}">ویرایش</button><button class="delete" data-delete="${safe(o.id)}">حذف</button></div>`).join("")||"هنوز فرصتی ثبت نشده است.";
    document.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editOpportunity(b.dataset.edit)));
    document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteOpportunity(b.dataset.delete)));
  }
  function editOpportunity(id){
    db.from("opportunities").select("*").eq("id",id).single().then(({data,error})=>{
      if(error||!data)return;
      $("editId").value=data.id;$("fTitle").value=data.title||"";$("fOrg").value=data.organization||"";
      $("fCategory").value=data.category||"بورسیه";$("fMode").value=data.mode||"آنلاین";
      $("fDeadline").value=data.deadline||"";$("fStart").value=data.start_date||"";$("fCountry").value=data.country||"";$("fFee").value=data.application_fee||"نامشخص";$("fFunding").value=data.funding||"نامشخص";
      $("fEligibility").value=data.eligibility||"";$("fDocuments").value=data.documents||"";$("fBenefits").value=data.benefits||"";$("fSummary").value=data.summary||"";$("fDetails").value=data.details||"";
      $("fOfficial").value=data.official_url||"";$("fSecondary").value=data.secondary_url||"";$("fImage").value=data.image_url||"";
      $("saveBtn").textContent="ذخیره تغییرات";$("cancelEdit").hidden=false;
      $("opportunityForm").scrollIntoView({behavior:"smooth",block:"start"});
    });
  }
  function resetForm(){$("opportunityForm").reset();$("editId").value="";$("saveBtn").textContent="انتشار فرصت";$("cancelEdit").hidden=true;}
  $("cancelEdit").addEventListener("click",resetForm);
  $("opportunityForm").addEventListener("submit",async e=>{
    e.preventDefault();$("formMessage").textContent="";
    if(!currentSession){$("formMessage").textContent="لطفاً دوباره وارد شوید.";return;}
    const title=$("fTitle").value.trim();
    const record={title,slug:slugify(title),country:$("fCountry").value.trim(),application_fee:$("fFee").value,funding:$("fFunding").value,eligibility:$("fEligibility").value.trim(),documents:$("fDocuments").value.trim(),benefits:$("fBenefits").value.trim(),organization:$("fOrg").value.trim(),category:$("fCategory").value,mode:$("fMode").value,deadline:$("fDeadline").value.trim(),start_date:$("fStart").value.trim(),summary:$("fSummary").value.trim(),details:$("fDetails").value.trim(),official_url:validUrl($("fOfficial").value.trim()),secondary_url:$("fSecondary").value.trim()?validUrl($("fSecondary").value.trim()):null,image_url:$("fImage").value.trim()?validUrl($("fImage").value.trim()):null,published:true};
    const id=$("editId").value;
    const result=id?await db.from("opportunities").update(record).eq("id",id):await db.from("opportunities").insert(record);
    if(result.error){$("formMessage").textContent="ذخیره نشد. اتصال یا دسترسی مدیر را بررسی کنید.";return;}
    resetForm();await loadOpportunities();await loadAdminList();toast("فرصت با موفقیت ذخیره شد.");
  });
  async function deleteOpportunity(id){
    if(!confirm("آیا مطمئن هستید که این فرصت حذف شود؟"))return;
    const {error}=await db.from("opportunities").delete().eq("id",id);
    if(error){toast("حذف انجام نشد.");return;}await loadOpportunities();await loadAdminList();toast("فرصت حذف شد.");
  }
  function setupAds(){
    const cfg=window.SUCCESS_PATH_ADS||{};
    if(!cfg.enabled||!cfg.client||!cfg.topSlot||!cfg.bottomSlot)return;
    ["topAd","bottomAd"].forEach((id,i)=>{const box=$(id);if(!box)return;box.hidden=false;const ins=box.querySelector("ins");ins.dataset.adClient=cfg.client;ins.dataset.adSlot=i===0?cfg.topSlot:cfg.bottomSlot;});
    const script=document.createElement("script");script.async=true;script.crossOrigin="anonymous";script.src=`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cfg.client)}`;script.onload=()=>document.querySelectorAll(".adsbygoogle").forEach(()=>{try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){}});document.head.appendChild(script);
  }
  loadOpportunities();
})();