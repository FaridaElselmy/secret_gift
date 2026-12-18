(() => {
  const cfg = window.APP_CONFIG || {};
  const $ = id => document.getElementById(id);
  const panels = ["createPanel","joinPanel","waitingPanel","resultPanel"];
  const params = new URLSearchParams(location.search);
  let roomId = params.get("room");
  let participantId = localStorage.getItem(roomId ? `gift-participant-${roomId}` : "gift-participant-pending");
  let pollTimer = null;
  let lastCount = 0;

  function show(id){ panels.forEach(p => $(p).classList.toggle("hidden",p!==id)); }
  function toast(message){ const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); }
  function configured(){ return cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("PASTE_") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("PASTE_"); }
  function newId(){ return crypto.randomUUID(); }

  async function api(body){
    if(!configured()) throw new Error("The app hasn't been connected to its free backend yet. Follow the setup guide.");
    const response = await fetch(`${cfg.SUPABASE_URL}/functions/v1/gift-room`,{
      method:"POST",
      headers:{"Content-Type":"application/json","apikey":cfg.SUPABASE_ANON_KEY,"Authorization":`Bearer ${cfg.SUPABASE_ANON_KEY}`},
      body:JSON.stringify(body)
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok || data.error) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  }

  async function createRoom(){
    const btn=$("createBtn"); btn.disabled=true; btn.textContent="Creating your room…";
    try{
      const data=await api({action:"create"});
      roomId=data.room_id;
      history.replaceState({}, "", `${location.pathname}?room=${roomId}`);
      participantId=null;
      setupRoom();
    }catch(e){toast(e.message);}
    finally{btn.disabled=false;btn.innerHTML='Create room <span>↗</span>';}
  }

  function setupRoom(){
    $("roomLabel").textContent=`Private room · ${roomId.slice(0,6).toUpperCase()}`;
    $("shareBtn").onclick=shareRoom;
    $("refreshBtn").onclick=refreshStatus;
    show("joinPanel");
    refreshStatus();
  }

  function shareRoom(){
    const url=location.href;
    const msg=`Join our secret gift check 🎁 Enter your name and the one gift you're buying. Nobody can see anyone else's choice: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`,"_blank","noopener");
  }

  $("createBtn").addEventListener("click",createRoom);

  $("giftForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const name=$("personName").value.trim();
    const gift=$("giftName").value.trim();
    if(!name || !gift){$("submitStatus").textContent="Please fill in both fields.";return;}
    const btn=$("submitBtn"); btn.disabled=true; btn.textContent="Submitting privately…"; $("submitStatus").textContent="";
    try{
      if(!participantId){participantId=newId();localStorage.setItem(`gift-participant-${roomId}`,participantId);}
      const data=await api({action:"submit",room_id:roomId,participant_id:participantId,name,gift});
      $("giftForm").reset();
      show("waitingPanel");
      updateProgress(data.submitted_count);
      if(data.complete) showResult(data.duplicate);
      else startPolling();
    }catch(err){$("submitStatus").textContent=err.message;}
    finally{btn.disabled=false;btn.innerHTML='Submit my secret <span>↗</span>';}
  });

  function updateProgress(count){
    lastCount=count;
    $("progressFill").style.width=`${Math.min(100,count/4*100)}%`;
    $("progressText").textContent=`${count} of 4 people submitted`;
    $("countLabel").textContent=`${count} / 4 joined`;
  }
  async function refreshStatus(){
    if(!roomId)return;
    try{
      const data=await api({action:"status",room_id:roomId});
      updateProgress(data.submitted_count);
      if(data.complete) showResult(data.duplicate);
    }catch(e){ if(!configured()) toast(e.message); }
  }
  function startPolling(){
    if(pollTimer)clearInterval(pollTimer);
    pollTimer=setInterval(refreshStatus,5000);
    refreshStatus();
  }
  function showResult(duplicate){
    if(pollTimer)clearInterval(pollTimer);
    updateProgress(4);
    $("resultIcon").textContent=duplicate?"!":"✦";
    $("resultTitle").textContent=duplicate?"A duplicate was found":"All gifts are unique!";
    $("resultCopy").textContent=duplicate
      ?"At least two people chose the same gift. We won't reveal the gift or who chose it."
      :"All four gift choices are different. The surprises are safe!";
    $("resultPill").textContent="4 entries checked · gift names stay secret";
    show("resultPanel");
  }

  if(!roomId){show("createPanel");}
  else{
    participantId=localStorage.getItem(`gift-participant-${roomId}`);
    if(participantId){
      show("waitingPanel");
      $("shareBtn").onclick=shareRoom;
      $("refreshBtn").onclick=refreshStatus;
      startPolling();
    }else setupRoom();
  }
})();