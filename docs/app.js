const $ = selector => document.querySelector(selector);
const live = Boolean(settings.scriptUrl || (settings.url && settings.key));
const dialog = $("#room");
const form = $("form");
let rooms = catalog;
let selectedCategory = "Tümü";
let currentRoom;
let loadError = "";
let loading;

function node(tag, value = "") {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

async function rpc(name, data = {}) {
  if (name === "apply_room") return requestData(name, data);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    return await requestData(name, data, controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function requestData(name, data, signal) {
 if (settings.scriptUrl) {
   let result;
   try {
     const response = await fetch(settings.scriptUrl, {
       method: "POST",
       headers: {"Content-Type": "text/plain;charset=utf-8"},
       body: JSON.stringify({action: name, ...data}),
       credentials: "omit", signal
     });
     if (!response.ok) throw Error(response.statusText);
     result = await response.json();
   } catch {
     throw Error("Başvuru sistemine ulaşılamadı. Lütfen sayfayı yenileyin.");
   }
   if (result.error) throw Object.assign(Error(result.error), {code: result.code});
   return result.data;
 }
 const response=await fetch(settings.url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:settings.key,"Content-Type":"application/json"},signal,body:JSON.stringify(data)});
 if (!response.ok) {
   const error = await response.json().catch(() => null);
   if (error?.code === "P0100") throw Object.assign(Error(error.message), {code: "ROOM_FULL"});
   throw Error("İşlem tamamlanamadı. Bilgilerinizi ve bağlantınızı kontrol edin.");
 }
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

const capacity = 100;
const cards = new Map();
const requests = new Map();
const popular = $("#popular");
const ranking = $("#ranking");
let lastUpdate;
let refreshing = false;
const refreshInterval = 30000;
const hasCounts = room => Number.isInteger(room.memberCount) && Number.isInteger(room.teacherCount);
// Eski Apps Script sürümü eğitmensiz odada katılımcı kaydetmez.
const needsTeacher = room => !room.teacherCount && !room.teacherOptional;
const needsCount = room => room.open && (!hasCounts(room) || room.stale);
const rankLabels = {total: "başvuru", memberCount: "katılımcı", teacherCount: "eğitmen"};
let rankBy = "total";

function rankValue(room, key) {
  return key === "total" ? room.memberCount + room.teacherCount : room[key];
}

function renderRanking() {
  if (!popular.open) return;
  // Eski sürüm tek tek yanıt verir. Yavaş veya eksik bir oda listeyi engellemesin.
  const known = rooms.filter(hasCounts);
  const missing = rooms.filter(needsCount);
  const failed = missing.filter(room => room.countFailed);
  const pending = missing.length - failed.length;
  const leaders = known.filter(room => rankValue(room, rankBy) > 0)
    .sort((a, b) => rankValue(b, rankBy) - rankValue(a, rankBy) || a.title.localeCompare(b.title, "tr"))
    .slice(0, 5);

  for (const button of $("#rankBy").children) {
    const key = button.dataset.key;
    button.setAttribute("aria-pressed", key === rankBy);
    const count = known.reduce((sum, room) => sum + rankValue(room, key), 0);
    button.querySelector("strong").textContent = known.length ? count : "–";
  }

  const status = $("#rankStatus");
  $("#rankRetry").hidden = !loadError && !failed.length;
  if (!live) status.textContent = "Başvuru sistemi bağlı değil.";
  else if (loadError) status.textContent = known.length
    ? "Güncelleme başarısız. Son alınan sayılar gösteriliyor." : "Oda listesi alınamadı.";
  else if (!lastUpdate) status.textContent = "Oda listesi alınıyor…";
  else if (missing.length) {
    const total = rooms.filter(room => room.open || hasCounts(room)).length;
    const progress = (total - missing.length) + "/" + total + " oda güncellendi.";
    const warning = failed.length ? " " + failed.length + " oda yanıt vermedi." : "";
    status.textContent = "Geçici sıralama · " + progress + warning + (pending ? " Sayım sürüyor…" : "");
  } else if (!known.length) status.textContent = "Başvuruya açık oda bulunamadı.";
  else if (!leaders.length) status.textContent = "Henüz bu kategoride başvuru yok.";
  else status.textContent = (legacyCounts ? "Açık odalar · " : "") +
    lastUpdate.toLocaleTimeString("tr-TR") + " · 30 saniyede bir yenilenir";

  const focused = ranking.querySelector("button:focus")?.dataset.id;
  ranking.replaceChildren();
  for (const room of leaders) {
    const item = node("li");
    const button = node("button");
    const thumbnail = node("span");
    thumbnail.className = "cover";
    setArt(thumbnail, room.art);
    const content = node("span", room.title);
    const remaining = Math.max(0, capacity - room.memberCount);
    const availability = remaining ? remaining + " yer kaldı" : "Kontenjan doldu";
    content.append(node("em", room.memberCount + " katılımcı · " + room.teacherCount + " eğitmen"),
      node("em", room.open ? availability : "Başvuru kapalı"));
    const total = node("strong", rankValue(room, rankBy));
    total.append(node("em", rankLabels[rankBy]));
    button.append(thumbnail, content, total);
    button.dataset.id = room.id;
    button.onclick = () => {
      popular.close();
      openRoom(room);
    };
    item.append(button);
    ranking.append(item);
    if (focused === String(room.id)) button.focus({preventScroll: true});
  }
}

for (const button of $("#rankBy").children) {
  button.onclick = () => {
    rankBy = button.dataset.key;
    renderRanking();
  };
}
$("#rankRetry").onclick = () => {
  if (loadError) {
    refreshRooms();
  } else {
    for (const room of rooms) room.countFailed = false;
    loadVisibleCounts();
  }
  renderRanking();
};

async function openRanking() {
  popular.showModal();
  renderRanking();
  await loading;
  if (!popular.open) return;
  if (Date.now() - lastUpdate > refreshInterval) await refreshRooms();
  if (legacyCounts) loadVisibleCounts();
  renderRanking();
}

for (const button of document.querySelectorAll(".popularButton")) button.onclick = openRanking;


const visibleRooms = new Set();
let legacyCounts = false;
let pendingCounts = 0;

function renderCapacity(element, room) {
  const known = Number.isInteger(room.memberCount);
  const full = known && room.memberCount >= capacity;
  const remaining = Math.max(0, capacity - room.memberCount);
  const view = $("#capacityTemplate").content.cloneNode(true);
  view.querySelector(".participants").textContent = (known ? room.memberCount : "–") + "/" + capacity;
  view.querySelector(".instructors").textContent = room.teacherCount ?? "–";
  const progress = view.querySelector("progress");
  progress.hidden = !known;
  if (known) progress.value = room.memberCount;
  const status = view.querySelector(".available");
  if (room.open === false) status.textContent = "Başvuru kapalı";
  else if (known) status.textContent = full ? "Kontenjan doldu" : remaining + " yer kaldı";
  else if (room.open) status.textContent = room.countFailed ? "Sayı alınamadı" : "Yükleniyor…";
  element.classList.toggle("full", full);
  element.replaceChildren(view);
}

function updateCard(room) {
  const card = cards.get(room.id);
  if (!card) return;
  renderCapacity(card.querySelector(".cardStats"), room);
  const badge = card.querySelector(".open");
  badge.hidden = !room.open;
  badge.textContent = room.memberCount >= capacity || (room.teacherCount === 0 && needsTeacher(room)) ? "Eğitmen alımı" : "Başvuru açık";
}

function readDetail(room) {
  if (!requests.has(room)) {
    const request = rpc("room_detail", {rid: room.id}).then(detail => {
      room.memberCount = detail.names.length;
      room.teacherCount = detail.teachers.length;
      room.stale = room.countFailed = false;
      updateCard(room);
      return detail;
    }).catch(error => {
      if (needsCount(room)) {
        room.countFailed = true;
        updateCard(room);
      }
      throw error;
    }).finally(() => {
      requests.delete(room);
      if (!pendingCounts) renderRanking();
    });
    requests.set(room, request);
  }
  return requests.get(room);
}

// Eski Apps Script sürümünde liste toplamları yok. Sıralama açıldığında tüm açık odaları sorgula.
function loadVisibleCounts() {
  for (const room of popular.open ? rooms : visibleRooms) {
    if (pendingCounts >= (popular.open ? 4 : 2)) break;
    if (!needsCount(room) || room.countFailed || requests.has(room)) continue;
    pendingCounts++;
    readDetail(room).then(() => {
      lastUpdate = new Date();
    }, () => {
      // readDetail başarısız odaları işaretler. Sıradaki odalar yine yüklenir.
    }).finally(() => {
      pendingCounts--;
      renderRanking();
      loadVisibleCounts();
    });
  }
}

const cardObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const card = entry.target;
    const room = card.room;
    if (!entry.isIntersecting || !card.isConnected) {
      visibleRooms.delete(room);
      continue;
    }
    visibleRooms.add(room);
    playCover(card.querySelector(".cover"), room.art);
  }
  if (legacyCounts) loadVisibleCounts();
});

function createCard(room) {
  const card = node("article");
  card.className = "card";
  card.room = room;
  cards.set(room.id, card);
  const cover = node("div");
  cover.className = "cover";
  setArt(cover, room.art);
  const stats = node("div");
  stats.className = "cardStats";
  const actions = node("div");
  actions.className = "cardAction";
  const button = node("button", "Odayı incele ");
  button.setAttribute("aria-label", "Odayı incele – " + room.title);
  button.append(node("span", "→"));
  button.onclick = () => openRoom(room);
  card.onpointerenter = button.onfocus = () => playCover(cover, room.art);
  const badge = node("span");
  badge.className = "open";
  actions.append(button, badge);
  card.append(cover, node("small", room.category), node("h3", room.title), stats, actions);
  updateCard(room);
  cardObserver.observe(card);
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
  cardObserver.disconnect();
  visibleRooms.clear();
  cards.clear();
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
    const query = settings.scriptUrl ? {catalogIds: catalog.map(room => room.id)} : {};
    const active = await rpc("room_list", query);
    legacyCounts = active.some(room => room.open !== false && !hasCounts(room));
    const byId = new Map(active.map(item => [item.id, item]));
    const merged = catalog.map(item => {
      const match = byId.get(item.id);
      if (!match) return {...item, open: false};
      byId.delete(item.id);
      return { ...item, ...match, open: match.open !== false };
    });
    // Tabloda sonradan açılan odalar da önceki sürümde olduğu gibi listelenir.
    for (const item of byId.values()) {
      merged.push({ ...item, category: "Teknoloji", open: true, art: 2 });
    }
    lastUpdate = new Date();
    const sameCatalog = rooms.length === merged.length && rooms.every((room, i) =>
      room.id === merged[i].id && room.title === merged[i].title && room.open === merged[i].open);
    if (sameCatalog) {
      rooms.forEach((room, index) => {
        const next = merged[index];
        if (room.open && !hasCounts(next)) {
          room.countFailed = false;
          room.stale = true;
        }
        Object.assign(room, next);
        if (hasCounts(next)) {
          room.stale = room.countFailed = false;
          updateCard(room);
        }
      });
      if (legacyCounts) loadVisibleCounts();
      return;
    }
    rooms = merged;
  } catch (error) {
    loadError = error.message;
    return;
  }
  renderCards();
  if (legacyCounts && popular.open) loadVisibleCounts();
}

async function refreshRooms() {
  if (document.hidden || refreshing || !live || pendingCounts) return;
  refreshing = true;
  try {
    if (dialog.open) {
      const session = currentRoom;
      if (!session || session.submitting || form.hidden) return;
      const room = session.room;
      const previous = [room.memberCount, room.teacherCount];
      const detail = await readDetail(room).catch(() => null);
      if (!detail || currentRoom !== session || session.submitting) return;
      if (previous[0] !== room.memberCount || previous[1] !== room.teacherCount) {
        renderCapacity($("#roomCapacity"), room);
        const chosen = $("#options input:checked")?.value;
        showMembers(detail, room.title, chosen);
        updateFields();
      }
      return;
    }
    loading = loadRooms();
    await loading;
    renderRanking();
  } finally {
    refreshing = false;
  }
}

function showMembers(detail, roomTitle, chosen) {
  const members = $("#members");
  const options = $("#options");
  members.replaceChildren(node("h3", "Eğitmenler (" + detail.teachers.length + ")"));
  options.replaceChildren();
  for (const teacher of detail.teachers) {
    const row = node("div");
    row.className = "teacher";
    const photo = node("img");
    photo.alt = "";
    photo.src = teacher.photo;
    const caption = node("span", teacher.name);
    if (teacher.course && teacher.course !== roomTitle) caption.append(node("em", teacher.course));
    row.append(photo, caption);
    members.append(row);
    const option = node("label");
    const radio = node("input");
    radio.type = "radio";
    radio.name = "choice";
    radio.value = teacher.id;
    radio.checked = radio.value === chosen;
    radio.required = true;
    option.append(row.cloneNode(true), radio);
    options.append(option);
  }
  if (!detail.teachers.length) members.append(node("p", "Henüz eğitmen başvurusu yok."));
  members.append(node("h3", "Katılımcılar (" + detail.names.length + ")"), node("p", detail.names.join(", ")));
  $("#roster").hidden = false;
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
  const teacher = form.elements.role.value === "teacher";
  const full = currentRoom.room.memberCount >= capacity;
  const noTeacher = !currentRoom.room.teacherCount;
  const blocked = !teacher && (full || needsTeacher(currentRoom.room));
  $("#teacherFields").hidden = !teacher;
  $("#photo").disabled = !teacher;
  $("#teacherChoice").hidden = $("#teacherChoice").disabled = teacher || blocked || noTeacher;
  $("#fields").hidden = $("#submit").disabled = blocked;
  $("#pending").hidden = teacher || !(blocked || noTeacher);
  if (full) $("#pending").textContent = "100 kişilik katılımcı kontenjanı doldu. Eğitmen başvuruları devam ediyor.";
  else if (blocked) $("#pending").textContent = "İlk eğitmen kaydolduğunda katılımcı başvuruları açılacak. Eğitim vermek için Eğitmen’i seçin.";
  else $("#pending").textContent = "Bu odada henüz eğitmen yok. Eğitmen seçmeden başvurabilirsiniz.";
  $("#result").textContent = "";
}

function resetPhoto() {
  const preview = $("#preview");
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.removeAttribute("src");
  preview.hidden = true;
  $("#photoAction").textContent = "Fotoğraf seçin";
}

$("#photo").onchange = () => {
  resetPhoto();
  const file = $("#photo").files[0];
  if (!file) return;
  const preview = $("#preview");
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  $("#photoAction").textContent = "Fotoğrafı değiştir";
};

async function openRoom(room, submittedRole) {
  const session = {room};
  currentRoom = session;
  setArt($("#roomArt"), room.art);
  playCover($("#roomArt"), room.art);
  $("#category").textContent = room.category;
  $("#title").textContent = room.title;
  $("#description").textContent = room.description || "";
  $("#roster").hidden = true;
  $("#roster").open = false;
  $("#members").replaceChildren();
  $("#schedule").textContent = room.schedule || "Eğitim tarihi henüz belirlenmedi.";
  renderCapacity($("#roomCapacity"), room);
  $("#outcome").hidden = false;
  $("#nextStep").hidden = $("#successMark").hidden = $("#done").hidden = !submittedRole;
  $("#state").textContent = submittedRole ? "Başvurunuz alındı." : "Oda bilgileri yükleniyor…";
  if (submittedRole === "teacher") {
    $("#nextStep").textContent = "Eğitmen başvurunuz kaydedildi. Eğitim için seçilirseniz tarihi katılımcılarla birlikte belirleyeceksiniz.";
  } else if (submittedRole) {
    $("#nextStep").textContent = (room.teacherCount ? "Tercihiniz kaydedildi. Eğitim" : "Katılımcı kaydınız yapıldı. Eğitmeni ve eğitim") +
      " tarihini bu odadan veya Eğitim Takvimi’nden takip edebilirsiniz.";
  }
  $("#retry").hidden = true;
  form.hidden = true;
  form.reset();
  resetPhoto();
  form.elements.role.value = $('input[name="path"]:checked').value;
  for (const control of form.elements) control.disabled = false;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  await loading;
  if (currentRoom !== session) return;
  const active = rooms.find(item => item.id === room.id);
  if (loadError || !active?.open) {
    $("#state").textContent = loadError || "Bu oda için başvurular henüz açık değil.";
    $("#retry").hidden = !loadError;
    if (active) renderCapacity($("#roomCapacity"), active);
    return;
  }
  session.room = active;
  $("#title").textContent = active.title;
  $("#schedule").textContent = active.schedule || "Eğitim tarihi henüz belirlenmedi.";
  renderCapacity($("#roomCapacity"), active);
  try {
    const detail = await readDetail(active);
    if (currentRoom !== session) return;
    renderCapacity($("#roomCapacity"), active);
    showMembers(detail, active.title);
    $("#outcome").hidden = !submittedRole;
    form.hidden = Boolean(submittedRole);
    updateFields();
  } catch (error) {
    if (currentRoom !== session || submittedRole) return;
    $("#state").textContent = error.message;
    $("#retry").hidden = false;
  }
}

$("#retry").onclick = () => {
  loading = loadRooms();
  openRoom(currentRoom.room);
};
$("#roleOptions").onchange = updateFields;
$("#done").onclick = () => dialog.close();
dialog.onclose = () => {
  currentRoom = null;
  form.reset();
  resetPhoto();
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
  const room = session.room;
  const role = form.elements.role.value;
  const teacher = role === "teacher";
  const file = teacher ? $("#photo").files[0] : null;
  const application = {
    rid: room.id,
    person: $("#fullname").value.trim(),
    mail: $("#email").value.trim(),
    course_name: teacher ? room.title : null,
    choice: teacher ? null : $("#options input:checked")?.value ?? "",
    picture: null
  };
  session.submitting = true;
  const controls = [...form.elements].filter(control => !control.disabled);
  controls.forEach(control => control.disabled = true);
  $("#result").textContent = "Başvurunuz gönderiliyor…";
  try {
    if (file) application.picture = await profilePhoto(file);
    if (!teacher && legacyCounts) {
      await readDetail(room);
      if (room.memberCount >= capacity) throw Error("Kontenjan doldu.");
    }
    await rpc("apply_room", application);
    if (teacher) room.teacherCount++;
    else room.memberCount++;
    updateCard(room);
    renderRanking();
    if (currentRoom === session && dialog.open) await openRoom(room, role);
  } catch (error) {
    if (currentRoom !== session) return;
    session.submitting = false;
    controls.forEach(control => control.disabled = false);
    if (!teacher && (error.code === "ROOM_FULL" || room.memberCount >= capacity)) {
      room.memberCount = Math.max(room.memberCount, capacity);
      updateCard(room);
      renderCapacity($("#roomCapacity"), room);
      updateFields();
      return;
    }
    if (error.code === "CHOOSE_TEACHER") {
      // Form açıkken eğitmen listesi değişti. Yazılanları koruyup listeyi yenile.
      const detail = await readDetail(room).catch(() => null);
      if (currentRoom !== session) return;
      if (detail) {
        renderCapacity($("#roomCapacity"), room);
        showMembers(detail, room.title);
        updateFields();
      }
    }
    $("#result").textContent = error.message;
  }
};

selectCategory("Tümü");
loading = loadRooms();
setInterval(refreshRooms, refreshInterval);
document.addEventListener("visibilitychange", () => {
  if (!lastUpdate || Date.now() - lastUpdate > refreshInterval) refreshRooms();
});
