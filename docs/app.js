const $=s=>document.querySelector(s);
const live=Boolean(settings.url && settings.key);
const demo=["Yapay Zekâ Atölyesi","Robotik ve Kodlama","Dijital Tasarım"].map((title,i)=>({id:i+1,title}));
let rooms=[], room, teachers=[];
function node(tag,value){const e=document.createElement(tag);e.textContent=value;return e}
async function rpc(name,data={}){
 const response=await fetch(settings.url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:settings.key,"Content-Type":"application/json"},body:JSON.stringify(data)});
 if(!response.ok)throw Error("İşlem tamamlanamadı. Bilgilerinizi ve bağlantınızı kontrol edin.");
 return response.status===204?null:response.text().then(t=>t?JSON.parse(t):null);
}
async function init(){try{
 rooms=live?await rpc("room_list"):demo;
 $("#status").textContent=live?"Katılmak istediğiniz odayı seçin.":"Örnek odalar · Ders başlıkları kesinleştiğinde başvurular açılacaktır.";
 rooms.forEach((r,i)=>{const card=node("article",""),art=node("div",["✳","⌘","◈"][i%3]);art.className="art";art.style.setProperty("--color",["#316861","#8b6048","#514f73"][i%3]);const b=node("button","Odayı incele →");b.onclick=()=>openRoom(r);card.append(art,node("small","ÜCRETSİZ EĞİTİM"),node("h3",r.title),b);$("#cards").append(card)});
 }catch(e){$("#status").textContent=e.message}}
async function openRoom(r){room=r;teachers=[];$("form").reset();$("#result").textContent="";$("#title").textContent=r.title;$("#members").textContent="Yükleniyor…";$("#submit").disabled=true;$("dialog").showModal();try{const d=live?await rpc("room_detail",{rid:r.id}):{teachers:[],names:[]};if(room!==r)return;teachers=d.teachers;$("#members").replaceChildren(node("h3","Eğitmenler"));for(const t of teachers){const line=node("p",""),img=node("img","");img.src=t.photo;line.append(img,document.createTextNode(t.name+" · "+t.course));$("#members").append(line)}if(!teachers.length)$("#members").append("Henüz eğitmen başvurusu yok.");$("#members").append(node("h3","Katılımcılar ("+d.names.length+")"),node("p",d.names.join(", ")),node("p",r.schedule||"Takvim henüz belirlenmedi."));fields()}catch(e){$("#members").textContent=e.message}}
function fields(){const teacher=$("#role").selectedIndex===1;$("#extra").innerHTML=teacher?'<label>Eğitim adı<input id="course" required maxlength="120"></label><label>Profil fotoğrafı (JPEG veya PNG, en fazla 300 KB)<input type="file" required id="photo" accept="image/jpeg,image/png"></label>':'<label>Tercih ettiğiniz eğitmen<select required id="choice"></select></label>';if(!teacher){$("#choice").add(new Option("Eğitmen seçin",""));teachers.forEach(t=>$("#choice").add(new Option(t.name+" · "+t.course,t.id)))}$("#submit").disabled=!live||(!teacher&&!teachers.length);$("#result").textContent=live?"":"Örnek odalarda başvurular kapalıdır."}
$("#role").onchange=fields;$("#close").onclick=()=>$("dialog").close();
$("form").onsubmit=async e=>{e.preventDefault();const target=room;$("#submit").disabled=true;try{let photo=null;if($("#photo")){const f=$("#photo").files[0];if(f.size>300000)throw Error("Lütfen 300 KB altında bir fotoğraf seçin.");photo=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(f)})}await rpc("apply_room",{rid:target.id,person:$("#fullname").value.trim(),mail:$("#email").value.trim(),course_name:$("#course")?.value.trim()||null,picture:photo,choice:$("#choice")?.value||null});$("dialog").close();await openRoom(target);$("#result").textContent="Başvurunuz alındı."}catch(err){$("#result").textContent=err.message;$("#submit").disabled=false}};init();
