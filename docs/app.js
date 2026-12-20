const $=s=>document.querySelector(s);
const live=Boolean(settings.scriptUrl || (settings.url && settings.key));
const demo=["Yapay Zekâ Atölyesi","Robotik ve Kodlama","Dijital Tasarım"].map((title,i)=>({id:i+1,title}));
let rooms=[], room, teachers=[];
function node(tag,value){const e=document.createElement(tag);e.textContent=value;return e}
async function rpc(name,data={}){
 if (settings.scriptUrl) {
   let result;
   try {
     const response = await fetch(settings.scriptUrl, {
       method: "POST",
       headers: {"Content-Type": "text/plain;charset=utf-8"},
       body: JSON.stringify({action: name, ...data}),
       credentials: "omit"
     });
     if (!response.ok) throw Error(response.statusText);
     result = await response.json();
   } catch {
     throw Error("Başvuru sistemine ulaşılamadı. Lütfen sayfayı yenileyin.");
   }
   if (result.error) throw Error(result.error);
   return result.data;
 }
 const response=await fetch(settings.url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:settings.key,"Content-Type":"application/json"},body:JSON.stringify(data)});
 if(!response.ok)throw Error("İşlem tamamlanamadı. Bilgilerinizi ve bağlantınızı kontrol edin.");
 return response.status===204?null:response.text().then(t=>t?JSON.parse(t):null);
}
async function init(){try{
 if (live) $("#status").textContent = "Eğitim odaları yükleniyor…";
 rooms=live?await rpc("room_list"):demo;
 $("#status").textContent=live?(rooms.length?"Katılmak istediğiniz odayı seçin.":"Şu anda başvuruya açık oda bulunmuyor."):"Örnek odalar · Ders başlıkları kesinleştiğinde başvurular açılacaktır.";
 rooms.forEach((r,i)=>{const card=node("article",""),art=node("div",["✳","⌘","◈"][i%3]);art.className="art";art.style.setProperty("--color",["#316861","#8b6048","#514f73"][i%3]);const b=node("button","Odayı incele →");b.onclick=()=>openRoom(r);card.append(art,node("small","ÜCRETSİZ EĞİTİM"),node("h3",r.title),b);$("#cards").append(card)});
 }catch(e){$("#status").textContent=e.message}}
async function openRoom(r){room=r;teachers=[];$("form").reset();$("#result").textContent="";$("#title").textContent=r.title;$("#members").textContent="Yükleniyor…";$("#submit").disabled=true;$("dialog").showModal();try{const d=live?await rpc("room_detail",{rid:r.id}):{teachers:[],names:[]};if(room!==r)return;teachers=d.teachers;$("#members").replaceChildren(node("h3","Eğitmenler"));for(const t of teachers){const line=node("p",""),img=node("img","");img.src=t.photo;line.append(img,document.createTextNode(t.name+" · "+t.course));$("#members").append(line)}if(!teachers.length)$("#members").append("Henüz eğitmen başvurusu yok.");$("#members").append(node("h3","Katılımcılar ("+d.names.length+")"),node("p",d.names.join(", ")),node("p",r.schedule||"Takvim henüz belirlenmedi."));fields()}catch(e){$("#members").textContent=e.message}}
function fields(){const teacher=$("#role").selectedIndex===1;$("#extra").innerHTML=teacher?'<label>Eğitim adı<input id="course" required maxlength="120"></label><label>Profil fotoğrafı (JPEG veya PNG)<input type="file" required id="photo" accept="image/jpeg,image/png"></label>':'<label>Tercih ettiğiniz eğitmen<select required id="choice"></select></label>';if(!teacher){$("#choice").add(new Option("Eğitmen seçin",""));teachers.forEach(t=>$("#choice").add(new Option(t.name+" · "+t.course,t.id)))}$("#submit").disabled=!live||(!teacher&&!teachers.length);$("#result").textContent=live?"":"Örnek odalarda başvurular kapalıdır."}
$("#role").onchange=fields;$("#close").onclick=()=>$("dialog").close();
$("dialog").onclose=()=>{ room=null; };
// Excel ve Google E-Tablolar hücrelerine sığacak bir profil resmi üret.
async function profilePhoto(file) {
  if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 10000000) {
    throw Error("En fazla 10 MB boyutunda JPEG veya PNG seçin.");
  }
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 180 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.65, 0.45]) {
      const photo = canvas.toDataURL("image/jpeg", quality);
      if (photo.length <= 32000) return photo;
    }
    throw Error("Daha küçük bir fotoğraf seçin.");
  } finally {
    URL.revokeObjectURL(img.src);
  }
}

$("form").onsubmit = async event => {
  event.preventDefault();
  if (!live || $("#submit").disabled) return;
  const target = room;
  const file = $("#photo")?.files[0];
  const application = {
    rid: target.id,
    person: $("#fullname").value.trim(),
    mail: $("#email").value.trim(),
    course_name: $("#course")?.value.trim() || null,
    choice: $("#choice")?.value || null,
    picture: null
  };
  const controls = [...$("form").elements];
  controls.forEach(control => control.disabled = true);
  $("#result").textContent = "Başvurunuz gönderiliyor…";
  try {
    if (file) application.picture = await profilePhoto(file);
    await rpc("apply_room", application);
    if (room !== target || !$("dialog").open) return;
    await openRoom(target);
    if (room === target) $("#result").textContent = "Başvurunuz alındı.";
  } catch (err) {
    if (room === target) {
      $("#result").textContent = err.message;
      $("#submit").disabled = false;
    }
  } finally {
    controls.forEach(control => {
      if (control.id !== "submit") control.disabled = false;
    });
  }
};
init();
