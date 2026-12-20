const $ = selector => document.querySelector(selector);
const live = Boolean(settings.scriptUrl || (settings.url && settings.key));
const dialog = $("#room");
const form = $("form");
let rooms = catalog;
let selectedCategory = "Tümü";
let currentRoom;
let loadError = "";
let loading;
let teachers = [];

function node(tag, value = "") {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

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
function normalize(text) {
  return text.toLocaleLowerCase("tr").replaceAll("ı", "i")
    .normalize("NFD").replace(/\p{M}/gu, "").trim();
}

// Her görsel dosyası iki sütunda altı ayrı eğitim kapağı içerir.
function setArt(element, art) {
  const cell = art % 6;
  element.style.setProperty("--art", "url(art/rooms-" + (Math.floor(art / 6) + 1) + ".webp)");
  element.style.setProperty("--x", cell % 2 ? "99.3%" : ".7%");
  element.style.setProperty("--y", ["2%", "50%", "98%"][Math.floor(cell / 2)]);
}

function createCard(room) {
  const card = node("article");
  card.className = "card";
  const cover = node("div");
  cover.className = "cover";
  setArt(cover, room.art);
  const actions = node("div");
  actions.className = "cardAction";
  const button = node("button", "Odayı incele ");
  button.setAttribute("aria-label", "Odayı incele – " + room.title);
  button.append(node("span", "→"));
  button.onclick = () => openRoom(room);
  actions.append(button);
  if (room.open) {
    const badge = node("span", "Başvuru açık");
    badge.className = "open";
    actions.append(badge);
  }
  card.append(cover, node("small", room.category), node("h3", room.title), actions);
  return card;
}

function renderCards() {
  const words = normalize($("#query").value).split(/\s+/);
  const matches = rooms.filter(room => {
    if (selectedCategory !== "Tümü" && selectedCategory !== room.category) return false;
    const terms = normalize(room.title + " " + room.category).split(/[^a-z0-9]+/);
    return words.every(word => terms.some(term => term.startsWith(word)));
  });
  $("#count").textContent = matches.length;
  $("#cards").replaceChildren(...matches.map(createCard));
  $("#empty").hidden = matches.length > 0;
}

function selectCategory(category) {
  selectedCategory = category;
  for (const button of $("#filters").children) {
    button.setAttribute("aria-pressed", button.textContent === category);
  }
  renderCards();
}

for (const category of ["Tümü", "Yapay Zekâ", "Yazılım", "Tasarım", "Eğitim", "Veri Bilimi", "Teknoloji"]) {
  const button = node("button", category);
  button.onclick = () => selectCategory(category);
  $("#filters").append(button);
}
$("#query").oninput = renderCards;
$("#clear").onclick = () => {
  $("#query").value = "";
  selectCategory("Tümü");
  $("#query").focus();
};

async function loadRooms() {
  loadError = "";
  if (!live) return;
  try {
    const active = await rpc("room_list");
    const byId = new Map(active.map(item => [item.id, item]));
    const merged = catalog.map(item => {
      const match = byId.get(item.id);
      if (!match) return item;
      byId.delete(item.id);
      return { ...item, ...match, open: true };
    });
    // Tabloda sonradan açılan odalar da önceki sürümde olduğu gibi listelenir.
    for (const item of byId.values()) {
      merged.push({ ...item, category: "Teknoloji", open: true, art: 2 });
    }
    rooms = merged;
  } catch (error) {
    loadError = error.message;
  }
  renderCards();
}

function showMembers(detail, roomTitle) {
  teachers = detail.teachers;
  const members = $("#members");
  members.replaceChildren(node("h3", "Eğitmenler"));
  const choice = $("#choice");
  choice.replaceChildren(new Option("Eğitmen seçin", ""));
  for (const teacher of teachers) {
    const row = node("div");
    row.className = "teacher";
    const photo = node("img");
    photo.alt = "";
    photo.src = teacher.photo;
    const caption = node("div");
    const customCourse = teacher.course && teacher.course !== roomTitle;
    caption.append(node("strong", teacher.name));
    if (customCourse) caption.append(node("p", teacher.course));
    row.append(photo, caption);
    members.append(row);
    const label = customCourse ? teacher.name + " · " + teacher.course : teacher.name;
    choice.add(new Option(label, teacher.id));
  }
  if (!teachers.length) members.append(node("p", "Henüz eğitmen başvurusu yok."));
  members.append(node("h3", "Katılımcılar (" + detail.names.length + ")"), node("p", detail.names.join(", ")));
}

function updateGuide() {
  const role = $('input[name="path"]:checked').value;
  for (const section of document.querySelectorAll("[data-path]")) {
    section.hidden = section.dataset.path !== role;
  }
}
$(".rolePicker").onchange = updateGuide;
window.addEventListener("pageshow", updateGuide);

function updateFields() {
  const teacher = $("#role").value === "teacher";
  $("#teacherFields").hidden = !teacher;
  $("#photo").disabled = !teacher;
  $("#choiceLabel").hidden = teacher || !teachers.length;
  $("#choice").disabled = teacher || !teachers.length;
  $("#pending").hidden = teacher || teachers.length > 0;
  $("#submit").disabled = !teacher && teachers.length === 0;
  $("#result").textContent = "";
}

async function openRoom(room, submittedRole) {
  const confirmation = submittedRole ? "Başvurunuz alındı." : "";
  const session = { id: room.id };
  currentRoom = session;
  setArt($("#roomArt"), room.art);
  $("#category").textContent = room.category;
  $("#title").textContent = room.title;
  $("#description").textContent = room.description || "";
  $("#members").replaceChildren();
  $("#schedule").textContent = "";
  $("#nextStep").hidden = !submittedRole;
  if (submittedRole) {
    $("#nextStep").textContent = submittedRole === "teacher"
      ? "Katılımcılar artık sizi seçebilir. Eğitimi vermek üzere seçilirseniz tarihi katılımcılarla birlikte belirleyeceksiniz."
      : "Tercihiniz kaydedildi. Eğitim tarihi kesinleştiğinde bu odadan veya Eğitim Takvimi’nden takip edebilirsiniz.";
  }
  $("#retry").hidden = true;
  form.hidden = true;
  form.reset();
  $("#role").value = $('input[name="path"]:checked').value;
  for (const control of form.elements) control.disabled = false;
  $("#state").textContent = confirmation || "Başvuru durumu kontrol ediliyor…";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  await loading;
  if (currentRoom !== session) return;
  const active = rooms.find(item => item.id === room.id);
  if (loadError || !active?.open) {
    $("#state").textContent = loadError || "Bu oda için başvurular henüz açık değil.";
    $("#retry").hidden = !loadError;
    return;
  }
  session.title = active.title;
  $("#title").textContent = active.title;
  $("#schedule").textContent = active.schedule || "Eğitim tarihi henüz belirlenmedi.";
  try {
    const detail = await rpc("room_detail", {rid: active.id});
    if (currentRoom !== session) return;
    showMembers(detail, active.title);
    $("#state").textContent = confirmation;
    form.hidden = Boolean(confirmation);
    updateFields();
  } catch (error) {
    if (currentRoom !== session) return;
    $("#state").textContent = (confirmation + " " + error.message).trim();
    $("#retry").hidden = false;
  }
}

$("#retry").onclick = () => {
  const room = rooms.find(item => item.id === currentRoom.id);
  loading = loadRooms();
  openRoom(room);
};
$("#role").onchange = updateFields;
dialog.onclose = () => {
  currentRoom = null;
  form.reset();
};
for (const button of document.querySelectorAll(".close")) {
  button.onclick = () => button.closest("dialog").close();
}
async function showCalendar() {
  $("#calendar").showModal();
  const events = $("#events");
  events.textContent = "Takvim yükleniyor…";
  await loading;
  const scheduled = rooms.filter(room => room.schedule);
  events.textContent = loadError || (scheduled.length ? "" : "Henüz tarihi kesinleşmiş bir eğitim yok.");
  for (const room of scheduled) {
    const button = node("button", room.title);
    button.append(node("span", room.schedule));
    button.onclick = () => {
      $("#calendar").close();
      openRoom(room);
    };
    events.append(button);
  }
}
$("#calendarButton").onclick = showCalendar;
$(".calendarLink").onclick = showCalendar;

// Excel ve Google E-Tablolar hücrelerine sığacak bir profil resmi üret.
async function profilePhoto(file) {
  if (file.size > 10000000) {
    throw Error("En fazla 10 MB boyutunda bir fotoğraf seçin.");
  }
  if (!["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"].includes(file.type)) {
    throw Error("JPEG, PNG, WebP, HEIC veya HEIF biçiminde bir fotoğraf seçin.");
  }
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode().catch(() => {
      throw Error("Fotoğraf bu tarayıcıda açılamadı. JPEG veya PNG biçiminde bir fotoğraf seçin.");
    });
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

form.onsubmit = async event => {
  event.preventDefault();
  if (form.hidden || $("#submit").disabled || !currentRoom) return;
  const session = currentRoom;
  const role = $("#role").value;
  const teacher = role === "teacher";
  const file = teacher ? $("#photo").files[0] : null;
  const application = {
    rid: session.id,
    person: $("#fullname").value.trim(),
    mail: $("#email").value.trim(),
    course_name: teacher ? session.title : null,
    choice: teacher ? null : $("#choice").value,
    picture: null
  };
  const controls = [...form.elements].filter(control => !control.disabled);
  controls.forEach(control => control.disabled = true);
  $("#result").textContent = "Başvurunuz gönderiliyor…";
  try {
    if (file) application.picture = await profilePhoto(file);
    await rpc("apply_room", application);
    if (currentRoom !== session || !dialog.open) return;
    const room = rooms.find(item => item.id === session.id);
    await openRoom(room, role);
  } catch (error) {
    if (currentRoom !== session) return;
    controls.forEach(control => control.disabled = false);
    $("#result").textContent = error.message;
  }
};

selectCategory("Tümü");
loading = loadRooms();
