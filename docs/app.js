const $ = selector => document.querySelector(selector);
const live = Boolean(settings.scriptUrl || (settings.url && settings.key));
const dialog = $("#room");
const form = $("#application");
// aydinlatma.html içindeki metin tarihi. Metin değişince ikisi birlikte güncellenir.
const consentText = "2026-12-29";
// Kartlar, konu seçilse de seçilmese de Türkçe alfabeye göre dizilir.
const alphabetical = list => [...list].sort((a, b) => a.title.localeCompare(b.title, "tr"));
let rooms = alphabetical(catalog);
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
  // Kayıt işlemlerini yarıda kesme. Sonucu belirsiz kalır.
  if (["apply_room", "update_application", "cancel_application", "confirm_attendance", "send_message", "move_application"].includes(name)) return requestData(name, data);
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
   // Aynı anda çok kişi başvurunca betik "meşgul" der ve kayıt yapmaz. Kısa aralıklarla yeniden dene.
   for (let attempt = 0; ; attempt++) {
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
     if (attempt >= 3 || !result.error?.startsWith("Sistem meşgul")) break;
     await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
   }
   if (result.error) throw Object.assign(Error(result.error), {code: result.code, refused: true});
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
let deadline = settings.deadline ? Date.parse(settings.deadline) : null;
const expired = () => deadline !== null && Date.now() >= deadline;
const dateText = value => new Date(value).toLocaleString("tr-TR", {
  day: "numeric", month: "long", weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul"
});
const deadlineText = () => dateText(deadline);
const dayText = value => new Date(value).toLocaleDateString("tr-TR", {
  day: "numeric", month: "long", weekday: "long", timeZone: "Europe/Istanbul"
});
let trainingAt = settings.trainingAt ? Date.parse(settings.trainingAt) : null;
let linkFrom = null;
const scheduleText = room => room.schedule || (trainingAt ? dateText(trainingAt) : "Eğitim tarihi henüz belirlenmedi.");
let opensAt = settings.opensAt ? Date.parse(settings.opensAt) : null;
const upcoming = () => opensAt !== null && Date.now() < opensAt;
// Başlangıç saatini bekleyen oda, yöneticinin kapattığı odadan ayrı gösterilir.
const teachersOnly = () => rooms.some(room => room.teacherOnly);
const closedText = room => room.soon ? "Yakında açılacak" : "Başvuru kapalı";

// Başvuru kodları yalnızca bu tarayıcıda, oda koduna göre saklanır.
let codes = {};
try {
  codes = JSON.parse(localStorage.getItem("basvuru-kodlari")) || {};
} catch {
  // Depolama kapalıysa kodlar sayfa açık kaldığı sürece bellekte tutulur.
}
function saveCode(id, code) {
  if (code) codes[id] = code;
  else delete codes[id];
  try {
    localStorage.setItem("basvuru-kodlari", JSON.stringify(codes));
  } catch {}
}
function newCode(role) {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const random = Array.from(crypto.getRandomValues(new Uint8Array(10)), byte => letters[byte % 32]).join("");
  return (role === "teacher" ? "E-" : "K-") + random.slice(0, 5) + "-" + random.slice(5);
}

const cards = new Map();
const requests = new Map();
const popular = $("#popular");
const ranking = $("#ranking");
let lastUpdate;
let refreshing = false;
const refreshInterval = 30000;
const isFull = room => room.memberCount >= capacity;
// Yeni betik 100 kişiden sonra yedek başvuru alır. Eski betik katılımcı başvurusunu kapatır.
const reserves = room => room.waitlist ? Math.max(0, room.memberCount - capacity) : 0;
const memberText = room => Math.min(room.memberCount, room.waitlist ? capacity : Infinity) + " katılımcı" +
  (reserves(room) ? " · " + reserves(room) + " yedek" : "");
const hasCounts = room => Number.isInteger(room.memberCount) && Number.isInteger(room.teacherCount);
// Eski Apps Script sürümü eğitmensiz odada katılımcı kaydetmez.
const needsTeacher = room => !room.teacherCount && !room.teacherOptional;
const needsCount = room => room.open && (!hasCounts(room) || room.stale);
const rankLabels = {total: "başvuru", memberCount: "katılımcı"};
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
  // Sayısı bilinmeyen kapalı odalar listenin sonunda yer alır.
  const order = room => hasCounts(room) ? rankValue(room, rankBy) : -1;
  const ranked = rooms.filter(room => hasCounts(room) || room.open === false)
    .sort((a, b) => order(b) - order(a) || a.title.localeCompare(b.title, "tr"));

  for (const button of $("#rankBy").children) {
    const key = button.dataset.key;
    button.setAttribute("aria-pressed", key === rankBy);
    // Eğitmenler yüklendiyse başvuru yerine kişi sayısını göster.
    const count = key === "topTeachers" ? votedRooms().length
      : key === "teacherCount" && !missingTeachers().length ? teacherPeople().length : known.reduce((sum, room) => sum + rankValue(room, key), 0);
    button.querySelector("strong").textContent = known.length ? count : "–";
  }
  // Eski betik oylanan eğitmenleri göndermez.
  $("#rankBy [data-key=topTeachers]").hidden = !rooms.some(room => room.topTeachers);
  const teacherView = rankBy === "teacherCount";
  const votedView = rankBy === "topTeachers";
  $("#popularKind").textContent = teacherView ? "Eğitmen listesi" : votedView ? "Katılımcıların tercihi" : "Başvuru sıralaması";
  $("#popularTitle").textContent = teacherView ? "Eğitmenler" : votedView ? "En Çok Oylanan Eğitmenler" : "Popüler Eğitimler";
  ranking.hidden = teacherView || votedView;
  $("#teacherList").hidden = !teacherView;
  $("#topList").hidden = $("#topNote").hidden = !votedView;
  if (votedView) {
    renderVoted();
    return;
  }
  if (teacherView) {
    renderTeachers();
    return;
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
  else status.textContent = (legacyCounts ? "Açık odalar · " : "") +
    lastUpdate.toLocaleTimeString("tr-TR") + (upcoming() ? " · 5 dakikada bir yenilenir" : " · 30 saniyede bir yenilenir");

  const focused = ranking.querySelector("button:focus")?.dataset.id;
  ranking.replaceChildren();
  for (const room of ranked) {
    const item = node("li");
    const button = node("button");
    const thumbnail = node("span");
    thumbnail.className = "cover";
    setArt(thumbnail, room.art);
    const content = node("span", room.title);
    const remaining = Math.max(0, capacity - room.memberCount);
    const availability = remaining ? remaining + " yer kaldı" : room.waitlist ? "Yedek liste açık" : "Kontenjan doldu";
    if (hasCounts(room)) content.append(node("em", memberText(room) + " · " + room.teacherCount + " eğitmen"));
    content.append(node("em", !room.open ? closedText(room) : room.teacherOnly ? "Eğitmen alımı açık" : availability));
    const total = node("strong", hasCounts(room) ? rankValue(room, rankBy) : "–");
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

// Birden fazla odada adı geçen eğitmen listede bir kez yer alır.
function teacherPeople() {
  const people = new Map();
  for (const room of rooms) {
    for (const teacher of room.teachers || []) {
      const key = normalize(teacher.name).replace(/\s+/g, " ");
      if (!people.has(key)) people.set(key, {...teacher, rooms: new Set()});
      people.get(key).rooms.add(room);
    }
  }
  return [...people.values()].map(person => ({...person, rooms: [...person.rooms]}))
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

let teachersLoading = false;
let teachersFailed = false;
let shownTeachers = "";

// Sayısı değişen veya eğitmenleri henüz alınmamış odalar.
const missingTeachers = () => rooms.filter(room =>
  (room.teachers?.length || 0) !== (room.teacherCount || 0) && (room.open || room.hasCodes || expired()));

async function loadTeachers() {
  if (!live || teachersLoading || !missingTeachers().length) return;
  teachersLoading = true;
  teachersFailed = false;
  renderRanking();
  try {
    if (rooms.some(room => room.hasCodes)) {
      const list = await rpc("teacher_list");
      for (const room of rooms) {
        room.teachers = list.filter(teacher => teacher.rid === room.id);
        room.teacherCount = room.teachers.length;
        updateCard(room);
      }
    } else {
      // Eski Apps Script sürümünde toplu liste yok. Odaları dörder dörder oku.
      const queue = missingTeachers();
      await Promise.all([1, 2, 3, 4].map(async () => {
        while (queue.length) await readDetail(queue.shift()).catch(() => teachersFailed = true);
      }));
    }
  } catch {
    teachersFailed = true;
  }
  teachersLoading = false;
  renderRanking();
}

function renderTeachers() {
  const teachers = teacherPeople();
  const loaded = rooms.reduce((sum, room) => sum + (room.teachers?.length || 0), 0);
  const total = rooms.reduce((sum, room) => sum + (room.teacherCount || 0), 0);
  const status = $("#rankStatus");
  $("#rankRetry").hidden = !loadError && !teachersFailed;
  if (!live) status.textContent = "Başvuru sistemi bağlı değil.";
  else if (teachersLoading || pendingCounts || (!lastUpdate && !loadError)) status.textContent = "Eğitmenler yükleniyor…" +
    (loaded ? " " + loaded + "/" + total : "");
  else if (loadError || teachersFailed) status.textContent = teachers.length
    ? "Bazı eğitmenler alınamadı. " + loaded + "/" + total + " başvuru gösteriliyor." : "Eğitmen listesi alınamadı.";
  else if (!teachers.length) status.textContent = "Henüz eğitmen başvurusu yok.";
  else status.textContent = "Ada göre sıralı. Odasını açmak için eğitmene dokunun.";

  // Liste aynıysa fotoğrafları yeniden çizme.
  const key = teachers.map(teacher => teacher.id + teacher.name + teacher.rooms.map(room => room.id)).join();
  if (key === shownTeachers) return;
  shownTeachers = key;
  const list = $("#teacherList");
  const focused = list.querySelector("button:focus")?.dataset.id;
  list.replaceChildren(...teachers.map(teacher => {
    const item = node("li");
    const button = node("button");
    const photo = node("img");
    photo.alt = "";
    photo.src = teacher.photo;
    const caption = node("span", teacher.name);
    caption.append(node("em", teacher.rooms.map(room => room.title).join(", ")));
    button.append(photo, caption, node("i", "\uEA1F"));
    button.lastChild.setAttribute("aria-hidden", "true");
    button.className = "teacher";
    button.dataset.id = teacher.id;
    button.onclick = () => {
      popular.close();
      openRoom(rooms.find(room => room.id === teacher.rooms[0].id) || teacher.rooms[0]);
    };
    item.append(button);
    return item;
  }));
  if (focused) list.querySelector('[data-id="' + CSS.escape(focused) + '"]')?.focus({preventScroll: true});
}

for (const button of $("#rankBy").children) {
  button.onclick = () => {
    rankBy = button.dataset.key;
    renderRanking();
    if (rankBy === "teacherCount") loadTeachers();
  };
}
$("#rankRetry").onclick = async () => {
  if (rankBy === "teacherCount") {
    if (loadError) await refreshRooms();
    loadTeachers();
  } else if (loadError) {
    refreshRooms();
  } else {
    for (const room of rooms) room.countFailed = false;
    loadVisibleCounts();
  }
  renderRanking();
};

const votedRooms = () => rooms.filter(room => room.topTeachers?.length);

// Odalar ada göre sıralanır, hiçbir eğitmen diğer odalardakilerin önüne geçmez.
function renderVoted() {
  const voted = votedRooms();
  $("#rankRetry").hidden = !loadError;
  $("#rankStatus").textContent = loadError ? "Güncelleme başarısız. Son alınan sonuçlar gösteriliyor."
    : voted.length ? "Odalar ada göre sıralı. Açmak için odaya dokunun."
      : "Henüz sonuç yok. Bir odada en az iki eğitmen ve üç oy olunca sonuç burada görünür.";
  const list = $("#topList");
  const focused = list.querySelector("button:focus")?.dataset.id;
  list.replaceChildren(...voted.map(room => {
    const item = node("li");
    const button = node("button");
    const thumbnail = node("span");
    thumbnail.className = "cover";
    setArt(thumbnail, room.art);
    const caption = node("span", room.title);
    caption.append(node("em", room.topTeachers.join(", ") + (room.topTeachers.length > 1 ? " (eşit oy)" : "")));
    button.append(thumbnail, caption, node("i", "\uEA1F"));
    button.lastChild.setAttribute("aria-hidden", "true");
    button.dataset.id = room.id;
    button.onclick = () => {
      popular.close();
      openRoom(room);
    };
    item.append(button);
    return item;
  }));
  if (focused) list.querySelector('[data-id="' + CSS.escape(focused) + '"]')?.focus({preventScroll: true});
}

async function openRanking() {
  popular.showModal();
  renderRanking();
  await loading;
  if (!popular.open) return;
  if (Date.now() - lastUpdate > refreshInterval) await refreshRooms();
  if (legacyCounts) loadVisibleCounts();
  renderRanking();
  if (rankBy === "teacherCount") loadTeachers();
}

for (const button of document.querySelectorAll(".popularButton")) button.onclick = openRanking;


const visibleRooms = new Set();
let legacyCounts = false;
let pendingCounts = 0;

function renderCapacity(element, room) {
  const known = Number.isInteger(room.memberCount);
  const full = known && isFull(room);
  const remaining = Math.max(0, capacity - room.memberCount);
  const view = $("#capacityTemplate").content.cloneNode(true);
  view.querySelector(".participants").textContent = (known ? room.memberCount - reserves(room) : "–") + "/" + capacity;
  view.querySelector(".instructors").textContent = room.teacherCount ?? "–";
  const progress = view.querySelector("progress");
  progress.hidden = !known;
  if (known) progress.value = Math.min(room.memberCount, capacity);
  const status = view.querySelector(".available");
  if (room.open === false) status.textContent = closedText(room);
  else if (room.teacherOnly) status.textContent = "Eğitmen alımı açık";
  else if (known && !full) status.textContent = remaining + " yer kaldı";
  else if (known) status.textContent = !room.waitlist ? "Kontenjan doldu"
    : reserves(room) ? reserves(room) + " yedek" : "Yedek liste açık";
  else if (room.open) status.textContent = room.countFailed ? "Sayı alınamadı" : "Yükleniyor…";
  element.classList.toggle("full", full);
  element.replaceChildren(view);
}

function updateCard(room) {
  const card = cards.get(room.id);
  if (!card) return;
  renderCapacity(card.querySelector(".cardStats"), room);
  const badge = card.querySelector(".badge");
  const applied = room.hasCodes && codes[room.id];
  badge.hidden = room.open === undefined && !applied;
  badge.classList.toggle("open", Boolean(room.open || applied));
  badge.classList.toggle("soon", Boolean(room.soon && !applied));
  if (applied) badge.textContent = "Başvurunuz var";
  else if (!room.open) badge.textContent = closedText(room);
  else if (room.teacherOnly) badge.textContent = "Eğitmen alımı";
  else if (isFull(room) && room.waitlist) badge.textContent = "Yedek başvuru";
  else badge.textContent = isFull(room) || (room.teacherCount === 0 && needsTeacher(room)) ? "Eğitmen alımı" : "Başvuru açık";
}

function readDetail(room) {
  if (!requests.has(room)) {
    const request = rpc("room_detail", {rid: room.id}).then(detail => {
      room.memberCount = detail.names.length;
      room.teacherCount = detail.teachers.length;
      room.teachers = detail.teachers;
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
  // Düğme bütün kartı kaplar.
  const button = node("button");
  button.setAttribute("aria-label", "Odayı incele – " + room.title);
  button.onclick = () => openRoom(room);
  card.onpointerenter = button.onfocus = () => playCover(cover, room.art);
  const badge = node("span");
  badge.className = "badge";
  card.append(cover, node("small", room.category), node("h3", room.title), stats, badge, button);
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

// Başvurular sıfırlandıysa önceden başvuranlar uyarılır.
let restarted;
function updateRestart() {
  $("#restart").hidden = !restarted;
  if (!restarted) return;
  // Eğitmenler katılımcılardan önce başvurdu. Yanlışlıkla yeniden başvurmasınlar diye sıfırlama günü yazılır.
  const start = new Date(restarted + "T00:00:00+03:00")
    .toLocaleDateString("tr-TR", {day: "numeric", month: "long", timeZone: "Europe/Istanbul"});
  $("#restart").textContent = upcoming()
    ? "Başvurular sıfırdan başlıyor. Daha önce başvurduysanız yeniden başvurmanız gerekecek."
    : "Başvurular " + start + " günü sıfırdan başladı. Bu tarihten önce başvurduysanız yeniden başvurmanız gerekir.";
}

// Yeni betik, başlangıç saatine kadar odanın yalnızca eğitmen başvurusu aldığını bildirir.
// Önceki betiklerde oda o saate kadar herkese kapalı görünür.
function openState(room) {
  if (room.teacherOnly) return {soon: false, open: !expired(), teacherOnly: upcoming()};
  const allowed = room.open !== false || room.soon === true;
  const soon = allowed && (room.soon === true || upcoming());
  return {soon, open: allowed && !soon && !expired(), teacherOnly: false};
}

async function loadRooms() {
  loadError = "";
  if (!live) return;
  try {
    const query = settings.scriptUrl ? {catalogIds: catalog.map(room => room.id)} : {};
    const active = await rpc("room_list", query);
    legacyCounts = active.some(room => room.open !== false && !hasCounts(room));
    // Tablodaki tarih config.js içindekinin yerine geçer. Eski betik tarih göndermez.
    const sent = active.find(room => room.deadline !== undefined);
    if (sent) deadline = sent.deadline ? Date.parse(sent.deadline) : null;
    const start = active.find(room => room.opensAt !== undefined);
    // Tablodaki ilk saat değiştirilmediyse config.js içindeki saat geçerli kalır.
    if (start && start.opensAt !== settings.replacedOpensAt) opensAt = start.opensAt ? Date.parse(start.opensAt) : null;
    const training = active.find(room => room.trainingAt !== undefined);
    if (training) {
      trainingAt = training.trainingAt ? Date.parse(training.trainingAt) : null;
      linkFrom = training.linkFrom ? Date.parse(training.linkFrom) : null;
    }
    updateCountdown();
    restarted = active.find(room => room.restartedAt)?.restartedAt || settings.restartedAt;
    updateRestart();
    $("#checkButton").hidden = !active.some(room => room.checkByMail);
    const messages = active.some(room => room.messages);
    for (const element of document.querySelectorAll(".writeRow, .writeButton")) element.hidden = !messages;
    const byId = new Map(active.map(item => [item.id, item]));
    for (const [old, id] of Object.entries(mergedRooms)) {
      // Tablo henüz birleştirilmediyse kalkan oda gösterilmez. Birleştirildiyse başvuru kodu yeni odaya geçer.
      if (byId.delete(old) || !codes[old]) continue;
      if (!codes[id]) saveCode(id, codes[old]);
      saveCode(old);
    }
    let merged = catalog.map(item => {
      const match = byId.get(item.id);
      if (!match) return {...item, open: false};
      byId.delete(item.id);
      const title = match.title && match.title !== item.was ? match.title : item.title;
      return { ...item, ...match, title, ...openState(match) };
    });
    // Tabloda sonradan açılan odalar da önceki sürümde olduğu gibi listelenir.
    for (const item of byId.values()) {
      merged.push({ ...item, category: "Teknoloji", ...openState(item), art: 2 });
    }
    merged = alphabetical(merged);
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
    updateCountdown();
  } catch (error) {
    loadError = error.message;
    return;
  }
  renderCards();
  if (legacyCounts && popular.open) loadVisibleCounts();
}

async function refreshRooms() {
  if (document.hidden || refreshing || !live || pendingCounts) return;
  // Başlangıç beklenirken sayılar az değişir. Betiği açılış anına kadar yorma.
  if (upcoming() && lastUpdate && Date.now() - lastUpdate < 300000) return;
  refreshing = true;
  try {
    if (dialog.open) {
      const session = currentRoom;
      if (!session || session.submitting) return;
      const room = session.room;
      if (session.panel === "mine") {
        if (session.application.link || Date.now() - session.checked < 50000) return;
        const application = await readApplication(room, session.application.code).catch(() => null);
        if (application && currentRoom === session && session.panel === "mine") showApplication(session, application);
        return;
      }
      if (session.panel !== "application") return;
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
    if (popular.open && rankBy === "teacherCount") loadTeachers();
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
    // Eski betik eğitim içeriğini göndermez.
    if (teacher.content !== undefined) {
      const topics = node("span", teacher.content || "Eğitim içeriği henüz eklenmedi.");
      topics.className = "topics";
      caption.append(topics);
    }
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
  // Katılımcı başvuruları başlayana kadar form yalnızca eğitmen içindir.
  if (currentRoom.room.teacherOnly && !currentRoom.editing) form.elements.role.value = "teacher";
  const teacher = form.elements.role.value === "teacher";
  const editing = currentRoom.editing;
  const waiting = currentRoom.room.teacherOnly;
  $("#roleOptions").hidden = Boolean(editing || waiting);
  $("#formTitle").textContent = editing ? "Başvurunuzu düzenleyin" : waiting ? "Eğitmen olarak başvur" : "Odaya başvur";
  const full = !editing && isFull(currentRoom.room);
  const waitlist = full && currentRoom.room.waitlist;
  const noTeacher = !currentRoom.room.teacherCount;
  const blocked = !teacher && !editing && ((full && !waitlist) || needsTeacher(currentRoom.room));
  $("#teacherFields").hidden = !teacher;
  $("#photo").disabled = !teacher;
  const asksContent = teacher && currentRoom.room.teacherContent;
  $("#contentField").hidden = $("#content").disabled = !asksContent;
  $("#choiceNote").hidden = !currentRoom.room.teacherContent;
  $("#teacherChoice").hidden = $("#teacherChoice").disabled = teacher || blocked || noTeacher;
  $("#fields").hidden = $("#submit").disabled = blocked;
  $("#pending").hidden = teacher || !(blocked || noTeacher || waitlist);
  $("#submitLabel").textContent = editing ? "Değişiklikleri kaydet"
    : waitlist && !teacher ? "Yedek listeye başvur" : "Başvuruyu gönder";
  if (waitlist) $("#pending").textContent = "100 kişilik asil liste doldu. Başvurunuz yedek listeye alınacak." +
    (noTeacher ? " Odada henüz eğitmen yok, seçim yapmadan başvurabilirsiniz." : "");
  else if (full) $("#pending").textContent = "100 kişilik katılımcı kontenjanı doldu. Eğitmen başvuruları devam ediyor.";
  else if (blocked) $("#pending").textContent = "İlk eğitmen kaydolduğunda katılımcı başvuruları açılacak. Eğitim vermek için Eğitmen’i seçin.";
  else $("#pending").textContent = "Bu odada henüz eğitmen yok. Eğitmen seçmeden başvurabilirsiniz.";
  $("#sameTime").hidden = Boolean(editing);
  $("#consent").hidden = $("#consent").disabled = Boolean(editing);
  $("#publicConsent").hidden = $("#publicConsent input").disabled = !teacher;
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

// Sağ bölümde aynı anda tek ekran görünür.
function showPanel(session, name, focus) {
  session.panel = name;
  for (const id of ["outcome", "soon", "rules", "application", "codeForm", "mine"]) $("#" + id).hidden = id !== name;
  if (!focus) return;
  $("#" + name + " h3").focus({preventScroll: true});
  $(".registration").scrollIntoView({block: "nearest"});
  if ($(".registration").getBoundingClientRect().top < dialog.getBoundingClientRect().top) {
    $(".registration").scrollIntoView();
  }
}

// Kod bu odada bulunamazsa null döner.
async function readApplication(room, code) {
  try {
    return await rpc("my_application", {rid: room.id, code});
  } catch (error) {
    if (error.code === "NOT_FOUND") return null;
    throw error;
  }
}

function showForm(session, application) {
  session.editing = application;
  form.reset();
  resetPhoto();
  for (const control of form.elements) control.disabled = false;
  form.elements.role.value = application ? "member" : $('input[name="path"]:checked').value;
  $("#cancelEdit").hidden = !application;
  if (application) {
    $("#fullname").value = application.name;
    $("#email").value = application.mail;
    for (const option of form.querySelectorAll('input[name="choice"]')) {
      option.checked = option.value === application.choice;
    }
  }
  updateFields();
}

function showCodeForm(session) {
  const open = session.room.open;
  $("#codeForm").reset();
  $("#codeResult").textContent = "";
  $("#codeTitle").textContent = open ? "Başvurunuzu açın" : "Başvurular kapandı";
  $("#codeHint").textContent = open
    ? "Başvurunuzu görmek veya düzenlemek için size verilen kodu girin."
    : "Bu odaya yeni başvuru alınmıyor. Başvurduysanız eğitim bağlantısını görmek için kodunuzu girin.";
  $("#codeBack").hidden = !open;
  if (session.room.openByMail) {
    $("#codeLost").textContent = "Kodunuzu kaybettiyseniz katılımcı başvurunuzu e-postanızla ve adınızla açabilirsiniz. Eğitmenler organizatöre yazmalı.";
  }
}

function showApplication(session, application, title) {
  const room = session.room;
  session.application = application;
  session.checked = Date.now();
  room.memberCount = application.memberCount;
  room.teacherCount = application.teacherCount;
  room.open = application.open;
  room.schedule = application.schedule;
  updateCard(room);
  renderCapacity($("#roomCapacity"), room);
  $("#schedule").textContent = scheduleText(room);

  updateCountdown();

  const member = application.role === "member";
  // Betik katılım durumu göndermiyorsa eski akış geçerlidir.
  const status = member ? application.status : undefined;
  const reserve = status === "reserve";
  const roles = {reserve: "Yedek katılımcı", main: "Asil katılımcı", called: "Asil katılımcı", confirmed: "Asil katılımcı"};
  $("#mineRole").textContent = member ? roles[status] || "Katılımcı başvurusu" : "Eğitmen başvurusu";
  if (title || session.panel !== "mine") $("#mineTitle").textContent = title || "Başvurunuz";
  $("#mineName").textContent = application.name;
  $("#mineMail").textContent = application.mail;
  $("#mineChoice").hidden = !member;
  $("#mineChoice dd").textContent = application.teacherName || (application.teacherLeft ? "Seçtiğiniz eğitmen ayrıldı" : "Henüz seçilmedi");
  const top = application.topTeachers || [];
  // Başvurular kapanınca eğitimi kimin vereceği kesinleşir.
  const leader = application.leader || "";
  $("#mineTop").hidden = !leader && !top.length;
  $("#mineTop dt").textContent = leader ? "Eğitimi verecek eğitmen" : top.length > 1 ? "En çok oylanan eğitmenler" : "En çok oylanan eğitmen";
  $("#mineTop dd").textContent = leader || top.join(", ");
  $("#mineCode").textContent = application.code;

  const link = /^https?:\/\//i.test(application.link) ? application.link : "";
  const rank = "Yedek listede " + application.reserveRank + ". sıradasınız";
  // Eski betik bağlantı gününü göndermez, o zaman gün yazılmaz.
  const linkFrom = application.linkFrom ? Date.parse(application.linkFrom) : null;
  const linkDay = linkFrom && Date.now() < linkFrom ? dayText(linkFrom) + " günü" : "";
  const confirmNote = !status ? "" : linkDay
    ? " Eğitim bağlantısını " + linkDay + " bu sayfada bulabilirsiniz. Görmek için o gün katılımınızı onaylayın."
    : " Bağlantı paylaşılınca katılımınızı bu sayfadan onaylamanız gerekir.";
  let state = "Başvurular devam ediyor";
  let hint = (deadline ? "Son başvuru: " + deadlineText() + "." : "") + (confirmNote || (linkDay
    ? " Odada en çok tercih edilen eğitmen siz olursanız eğitim bağlantısını " + linkDay + " bu sayfadan siz paylaşacaksınız."
    : " Başvurular kapandıktan sonra eğitime buradan katılacaksınız."));
  if (!member && leader) {
    state = !application.isLeader ? "Eğitimi " + leader + " verecek" : link ? "Eğitim bağlantınız hazır" : "Eğitimi siz vereceksiniz";
    if (!application.isLeader) {
      hint = "Eğitmen, katılımcıların tercihine göre belirlendi. İlginiz için teşekkür ederiz." +
        (link ? " Dilerseniz eğitime aşağıdaki düğmeden katılabilirsiniz." : "");
    } else if (link) {
      hint = "Katılımcılar katılımını onaylayınca bağlantıyı görür. Eğitim saatinde siz de aşağıdaki düğmeden girin.";
    } else {
      hint = application.canShareLink ? "Toplantınızı oluşturup eğitim bağlantısını aşağıdan paylaşın. Katılımcılar eğitime bu sayfadan girecek."
        : "Eğitim bağlantısını " + linkDay + " bu sayfadan siz paylaşacaksınız.";
    }
  } else if (link) {
    state = status ? "Katılımınız onaylandı" : "Eğitim bağlantınız hazır";
    hint = "Eğitime aşağıdaki düğmeden katılabilirsiniz. Bağlantıyı lütfen paylaşmayın.";
  } else if (status === "called") {
    state = "Katılımınızı onaylayın";
    hint = (application.confirmBy ? "Son onay: " + dateText(application.confirmBy) + ". " : "") +
      "Onaylamazsanız yeriniz sıradaki yedek katılımcıya geçer.";
  } else if (status === "expired") {
    state = "Onay süreniz doldu";
    hint = application.canConfirm ? "Hâlâ boş yer var. Şimdi onaylarsanız eğitime katılabilirsiniz."
      : "Yeriniz sıradaki yedek katılımcıya geçti.";
  } else if (status === "declined") {
    state = "Eğitime katılmayacağınızı bildirdiniz";
    hint = application.canConfirm ? "Fikriniz değiştiyse boş yer varken yeniden onaylayabilirsiniz."
      : "Yeriniz sıradaki yedek katılımcıya geçti.";
  } else if (reserve) {
    state = rank;
    hint = "Asil listede yer açılırsa sıra size gelir ve katılımınızı bu sayfadan onaylarsınız." +
      (application.linkShared ? " Bu sayfayı düzenli olarak kontrol edin." : "");
  } else if (member && !room.teacherCount) {
    // Eğitmeni olmayan odada bağlantı günü için söz verilmez.
    state = "Odada henüz eğitmen yok";
    hint = room.open ? (deadline ? "Son başvuru: " + deadlineText() + ". " : "") + "Eğitmen katılınca başvurunuzu düzenleyip seçebilirsiniz. Eğitim bağlantısı o zaman bu sayfada paylaşılır."
      : "Başvurular kapandı. Eğitmen bulunursa eğitim bağlantısını bu sayfada görürsünüz.";
  } else if (!room.open) {
    state = "Eğitim bağlantısı bekleniyor";
    hint = (leader ? "Eğitimi " + leader + " verecek." : "Başvurular kapandı.") + (confirmNote || " Bağlantı eklendiğinde eğitime buradan katılacaksınız.");
  } else if (application.teacherLeft) {
    state = "Seçtiğiniz eğitmen odadan ayrıldı";
    hint = "Başvurunuz ve sıranız korunuyor. " + (room.teacherCount
      ? "Başvurunuzu düzenleyerek başka bir eğitmen seçebilirsiniz." : "Odaya yeni bir eğitmen katılınca seçim yapabilirsiniz.");
  } else if (member && !application.choice && room.teacherCount) {
    state = "Odaya eğitmen katıldı";
    hint = "Başvurunuzu düzenleyerek eğitmeninizi seçebilirsiniz.";
  } else if (application.content === "") {
    state = "Eğitim içeriğinizi yazın";
    hint = "Bu alan zorunludur. Katılımcılar eğitmenini anlatacağı konulara bakarak seçer.";
  }
  // Aynı metni yeniden yazıp ekran okuyucuda tekrar okutma.
  if ($("#linkState").textContent !== state) $("#linkState").textContent = state;
  if ($("#linkHint").textContent !== hint) $("#linkHint").textContent = hint;
  $("#linkBox").classList.toggle("ready", Boolean(link));
  $("#linkBox i").textContent = link ? "\uEA5E" : "\uEA70";

  $("#join").hidden = !link;
  if (link) $("#join").href = link;
  else $("#join").removeAttribute("href");
  $("#confirmYes").hidden = !application.canConfirm;
  $("#confirmNo").hidden = !application.linkShared || !["called", "confirmed", "reserve"].includes(status);
  $("#joinSoon").hidden = Boolean(link) || status === "expired" || status === "declined" || application.canShareLink === true;
  $("#joinSoon span").textContent = status === "called" ? "Onaylayınca eğitim bağlantısı burada açılacak"
    : linkDay && room.teacherCount ? "Bağlantı " + linkDay + " burada" : "Eğitim bağlantısı burada yer alacaktır";
  // Bağlantıyı yalnızca eğitimi verecek eğitmen ekler ve değiştirir.
  $("#linkForm").hidden = !application.canShareLink;
  $("#saveLink").textContent = link ? "Bağlantıyı değiştir" : "Bağlantıyı paylaş";
  if (session.link === undefined || $("#myLink").value === session.link) $("#myLink").value = link;
  session.link = link;
  $("#edit").hidden = !member || !room.open;
  updateMove(session, reserve);
  // Eğitmen içeriğini başvurular açıkken yazar veya değiştirir.
  const content = $("#myContent");
  $("#contentForm").hidden = application.content === undefined || (!room.open && !application.content);
  $("#saveContent").hidden = content.readOnly = !room.open;
  // Kendiliğinden yenileme, henüz kaydedilmemiş yazıyı silmesin.
  if (session.content === undefined || content.value === session.content) content.value = application.content ?? "";
  session.content = application.content;
  // Başvuru her zaman silinebilir. Eski betik silmeyi desteklemez.
  $("#cancel").hidden = member ? !status : !application.canCancel;
  if ($("#cancel").hidden) $("#cancelBox").hidden = true;
  $("#cancelHint").textContent = (member ? "Sıranızı kaybedersiniz ve bu işlem geri alınamaz. "
    : application.isLeader ? "Eğitimi vermekten vazgeçmiş olursunuz ve eğitim sıradaki eğitmene geçer. Bu işlem geri alınamaz. "
    : "Adınız, fotoğrafınız ve eğitim içeriğiniz odadan kaldırılır. Bu işlem geri alınamaz. ") + (!room.open
    ? "Başvurular kapandığı için bu odaya yeniden başvuramazsınız."
    : member ? "Yeniden başvurursanız listenin sonuna eklenirsiniz."
      : "Sizi seçen katılımcılar odada kalır ve başka bir eğitmen seçebilir.");
  updateDocument(session, application);
  $("#check").hidden = Boolean(link);
  $("#check").textContent = "Durumu kontrol et";
}

// Kişi katılım belgesini kendi başvurusundan, eğitimden önce de sonra da indirir.
function updateDocument(session, application) {
  const room = session.room;
  const available = application.role === "member" && application.status !== "declined";
  $("#cert").hidden = !available;
  if (!available) return;
  const [ownDate] = /\d{1,2} \p{L}+ \d{4}/u.exec(application.schedule || "") || [];
  const data = {
    name: application.name, title: room.title, teacher: application.leader || "",
    date: ownDate || (trainingAt ? new Date(trainingAt).toLocaleDateString("tr-TR", {
      day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul"
    }) : "")
  };
  $("#certHint").textContent = "Belgede adınız “" + properName(application.name) + "” olarak yazar." +
    (room.open ? " Düzeltmek için “Başvurumu düzenle” düğmesine basın." : "") +
    (!data.teacher && room.open ? " Eğitmenin adı, başvurular kapanınca belgeye eklenir." : "");
  // Ad veya eğitmen değiştiyse önceki belge ekranda kalmasın.
  if (session.document && JSON.stringify(session.document) === JSON.stringify(data)) return;
  session.document = data;
  clearDocument();
}

function clearDocument() {
  for (const element of [$("#certImage"), $("#certPdf"), $("#certJpg")]) {
    const attribute = element.id === "certImage" ? "src" : "href";
    if (element.hasAttribute(attribute)) URL.revokeObjectURL(element.getAttribute(attribute));
    element.removeAttribute(attribute);
  }
  $("#certReady").hidden = true;
  $("#makeCert").hidden = false;
  $("#certResult").textContent = "";
}

$("#makeCert").onclick = async () => {
  const session = currentRoom;
  const data = session.document;
  const button = $("#makeCert");
  button.disabled = true;
  $("#certResult").textContent = "Belgeniz hazırlanıyor…";
  let message = "";
  try {
    const {image, pdf} = await drawDocument(data);
    if (currentRoom !== session || session.document !== data) return;
    const file = "Katılım Belgesi - " + properName(data.name).replace(/[\\/:*?"<>|]/g, "");
    $("#certImage").src = URL.createObjectURL(image);
    $("#certImage").alt = properName(data.name) + " adına " + data.title + " katılım belgesi";
    $("#certPdf").href = URL.createObjectURL(pdf);
    $("#certPdf").download = file + ".pdf";
    $("#certJpg").href = URL.createObjectURL(image);
    $("#certJpg").download = file + ".jpg";
    $("#certReady").hidden = false;
    button.hidden = true;
  } catch (error) {
    message = error.message;
  } finally {
    button.disabled = false;
    if (currentRoom === session) $("#certResult").textContent = message;
  }
};

// Yedekteki veya eğitmensiz odadaki katılımcı, yeri olan başka bir eğitime tek adımda geçer.
function updateMove(session, reserve) {
  const {room, application} = session;
  const allowed = room.move && room.open && application.role === "member" && (reserve || !room.teacherCount);
  const targets = !allowed ? [] : rooms.filter(item => item.id !== room.id && item.open && !item.teacherOnly && item.memberCount < capacity);
  // Eğitmeni olan odalar önce gelir.
  targets.sort((a, b) => Boolean(b.teacherCount) - Boolean(a.teacherCount));
  const select = $("#moveTo");
  const chosen = session.moving ? select.value : "";
  session.moving = true;
  const first = node("option", "Eğitim seçin");
  first.value = "";
  select.replaceChildren(first, ...targets.map(item => {
    const option = node("option", item.title + " · " + (capacity - item.memberCount) + " yer" + (item.teacherCount ? "" : " · eğitmen bekleniyor"));
    option.value = item.id;
    return option;
  }));
  select.value = targets.some(item => item.id === chosen) ? chosen : "";
  $("#moveForm").hidden = !targets.length;
  $("#moveHint").textContent = reserve
    ? "Yeni eğitimde yeriniz hemen ayrılır, buradaki yedek sıranız silinir. Geçmezseniz sıranız korunur."
    : "Bu odada henüz eğitmen yok. Yeni eğitimde yeriniz hemen ayrılır, buradaki başvurunuz kapanır.";
}
$("#moveForm").onsubmit = async event => {
  event.preventDefault();
  const session = currentRoom;
  const target = rooms.find(item => item.id === $("#moveTo").value);
  if (!session || session.submitting || !target) return;
  if (!confirm("“" + target.title + "” eğitimine geçiyorsunuz. Buradaki sıranız silinecek ve geri alınamaz. Onaylıyor musunuz?")) return;
  const {room, application} = session;
  session.submitting = $("#moveButton").disabled = true;
  $("#moveResult").textContent = "Geçiş yapılıyor…";
  let message = "";
  try {
    const moved = await rpc("move_application", {rid: room.id, code: application.code, to: target.id});
    saveCode(room.id);
    saveCode(target.id, moved.code);
    room.memberCount = moved.memberCount;
    target.memberCount++;
    updateCard(room);
    updateCard(target);
    renderRanking();
    if (currentRoom === session && dialog.open) await openRoom(target, "member");
  } catch (error) {
    message = error.message;
    // Yanıt yolda kaybolduysa geçiş yapılmış olabilir. Başvuru yeni odada aranır.
    const moved = !error.refused && target.hasCodes && await readApplication(target, application.code).catch(() => null);
    if (moved) {
      message = "";
      saveCode(room.id);
      saveCode(target.id, application.code);
      if (currentRoom === session && dialog.open) await openRoom(target, "member");
    }
  }
  session.submitting = $("#moveButton").disabled = false;
  $("#moveResult").textContent = message;
};

async function answerAttendance(attending) {
  const session = currentRoom;
  if (session.submitting) return;
  if (!attending && !confirm("Yeriniz sıradaki yedek katılımcıya geçecek. Eğitime katılmayacağınızı onaylıyor musunuz?")) return;
  const buttons = [$("#confirmYes"), $("#confirmNo")];
  session.submitting = true;
  for (const button of buttons) button.disabled = true;
  $("#confirmResult").textContent = "Kaydediliyor…";
  let message = "";
  try {
    const data = {rid: session.room.id, code: session.application.code, attending};
    const application = await rpc("confirm_attendance", data);
    if (currentRoom === session) showApplication(session, application, "Başvurunuz");
  } catch (error) {
    message = error.message;
    // Sıra bu sırada değişmiş olabilir. Güncel durumu göster.
    const application = error.refused && await readApplication(session.room, session.application.code).catch(() => null);
    if (application && currentRoom === session) showApplication(session, application);
  }
  session.submitting = false;
  for (const button of buttons) button.disabled = false;
  if (currentRoom === session) $("#confirmResult").textContent = message;
}
$("#confirmYes").onclick = () => answerAttendance(true);
$("#confirmNo").onclick = () => answerAttendance(false);

$("#contentForm").onsubmit = async event => {
  event.preventDefault();
  const session = currentRoom;
  if (session.submitting) return;
  session.submitting = true;
  $("#saveContent").disabled = $("#myContent").readOnly = true;
  $("#contentResult").textContent = "Kaydediliyor…";
  let message = "Eğitim içeriğiniz kaydedildi.";
  let updated;
  try {
    const data = {rid: session.room.id, code: session.application.code, content: $("#myContent").value};
    updated = await rpc("update_application", data);
  } catch (error) {
    message = error.message;
  }
  session.submitting = false;
  $("#saveContent").disabled = $("#myContent").readOnly = false;
  if (currentRoom !== session) return;
  if (updated) {
    session.content = undefined;
    showApplication(session, updated);
    readDetail(session.room).then(detail => {
      if (currentRoom === session) showMembers(detail, session.room.title);
    }, () => {});
  }
  $("#contentResult").textContent = message;
};

$("#linkForm").onsubmit = async event => {
  event.preventDefault();
  const session = currentRoom;
  if (session.submitting) return;
  session.submitting = true;
  $("#saveLink").disabled = $("#myLink").readOnly = true;
  $("#linkResult").textContent = "Kaydediliyor…";
  let message = "Eğitim bağlantısı paylaşıldı. “Eğitime katıl” düğmesine basıp deneyin.";
  let updated;
  try {
    updated = await rpc("share_link", {rid: session.room.id, code: session.application.code, link: $("#myLink").value});
  } catch (error) {
    message = error.message;
  }
  session.submitting = false;
  $("#saveLink").disabled = $("#myLink").readOnly = false;
  if (currentRoom !== session) return;
  if (updated) {
    session.link = undefined;
    showApplication(session, updated);
  }
  $("#linkResult").textContent = message;
};

$("#cancel").onclick = () => {
  $("#cancelResult").textContent = "";
  $("#cancelBox").hidden = false;
  $("#cancelTitle").focus({preventScroll: true});
  $("#cancelBox").scrollIntoView({block: "nearest"});
};
$("#cancelNo").onclick = () => {
  $("#cancelBox").hidden = true;
  $("#cancel").focus();
};
$("#cancelYes").onclick = async () => {
  const session = currentRoom;
  const {room, application} = session;
  if (session.submitting) return;
  session.submitting = true;
  $("#cancelYes").disabled = $("#cancelNo").disabled = true;
  $("#cancelResult").textContent = "Başvurunuz siliniyor…";
  let message = "";
  try {
    const counts = await rpc("cancel_application", {rid: room.id, code: application.code}).catch(error => {
      // Yanıtı yolda kaybolan ilk istek başvuruyu silmiş olabilir.
      if (error.code !== "NOT_FOUND") throw error;
    });
    if (counts) Object.assign(room, counts);
    if (application.role === "teacher") room.teachers = undefined;
    if (codes[room.id] === application.code) saveCode(room.id);
    updateCard(room);
    renderRanking();
  } catch (error) {
    message = error.message;
  }
  session.submitting = false;
  $("#cancelYes").disabled = $("#cancelNo").disabled = false;
  if (currentRoom !== session) return;
  $("#cancelResult").textContent = message;
  if (message) return;
  renderCapacity($("#roomCapacity"), room);
  $("#roster").hidden = true;
  $("#successMark").hidden = $("#linkSoon").hidden = $("#retry").hidden = true;
  $("#state").textContent = "Başvurunuz silindi.";
  $("#nextStep").textContent = room.open
    ? "Başvurular açıkken bu odaya veya başka bir odaya yeniden başvurabilirsiniz." : "Haber verdiğiniz için teşekkür ederiz.";
  $("#nextStep").hidden = $("#done").hidden = false;
  showPanel(session, "outcome");
  $("#done").focus({preventScroll: true});
};

// Kişi kayıtlı e-postasıyla hangi odaya başvurduğunu görür ve isterse başvurusunu siler.
const lookup = $("#lookup");
let found = null;

function clearFound(message = "") {
  found = null;
  $("#lookupFound").hidden = true;
  $("#lookupResult").textContent = message;
}

function openLookup(mail = "") {
  clearFound();
  $("#lookupMail").value = mail;
  lookup.showModal();
  $("#lookupMail").focus();
  if (mail) $("#lookupForm").requestSubmit();
}

function askDelete(asking) {
  $("#openForm").hidden = asking || !found.canOpen;
  $("#lookupDelete").hidden = asking;
  $("#lookupConfirm").hidden = !asking;
}

$("#checkButton").onclick = () => openLookup();
for (const button of document.querySelectorAll(".findOld")) button.onclick = () => openLookup();
$("#findDuplicate").onclick = () => openLookup($("#email").value.trim());
$("#lookupMail").oninput = () => clearFound();

$("#lookupForm").onsubmit = async event => {
  event.preventDefault();
  const button = $("#lookupCheck");
  if (button.disabled) return;
  button.disabled = true;
  clearFound("Kontrol ediliyor…");
  const mail = $("#lookupMail").value.trim();
  let message = "";
  let result;
  try {
    result = await rpc("find_application", {mail});
  } catch (error) {
    message = error.message;
  }
  button.disabled = false;
  if (!lookup.open || mail !== $("#lookupMail").value.trim()) return;
  $("#lookupResult").textContent = message;
  if (!result) return;
  found = {mail, ...result};
  const teacher = found.role === "teacher";
  $("#lookupRole").textContent = (teacher ? "Eğitmen" : "Katılımcı") + " olarak başvurdunuz";
  $("#lookupRoom").textContent = found.title;
  $("#lookupHint").textContent = teacher ? "Adınız, fotoğrafınız ve eğitim içeriğiniz odadan kaldırılır. Sizi seçen katılımcılar odada kalır ve başka bir eğitmen seçebilir."
    : "Sıranızı kaybedersiniz. Yeniden başvurursanız listenin sonuna eklenirsiniz.";
  const byMail = rooms.some(room => room.openByMail);
  found.canOpen = byMail && !teacher;
  $("#openByCode").hidden = !byMail || !teacher;
  $("#openForm").reset();
  $("#openResult").textContent = "";
  askDelete(false);
  $("#lookupFound").hidden = false;
  $("#lookupRoom").focus({preventScroll: true});
  $("#lookupFound").scrollIntoView({block: "nearest"});
};
// Kodunu kaybeden katılımcı başvurusunu e-postası ve adıyla yeniden açar.
$("#openForm").onsubmit = async event => {
  event.preventDefault();
  const button = $("#openMine");
  if (!found || button.disabled) return;
  const {mail} = found;
  button.disabled = true;
  $("#openResult").textContent = "Başvurunuz açılıyor…";
  let message = "";
  try {
    const {rid, code} = await rpc("open_application", {mail, person: $("#openName").value.trim()});
    const room = rooms.find(item => item.id === rid);
    if (lookup.open && found?.mail === mail && room && code) {
      saveCode(rid, code);
      updateCard(room);
      lookup.close();
      openRoom(room);
    }
  } catch (error) {
    message = error.message;
  }
  button.disabled = false;
  $("#openResult").textContent = message;
};
$("#lookupDelete").onclick = () => {
  askDelete(true);
  $("#lookupConfirmTitle").focus({preventScroll: true});
  $("#lookupConfirm").scrollIntoView({block: "nearest"});
};
$("#lookupNo").onclick = () => {
  askDelete(false);
  $("#lookupDelete").focus();
};
$("#lookupYes").onclick = async () => {
  if (!found) return;
  const {mail, rid, role} = found;
  const controls = [$("#lookupYes"), $("#lookupNo"), $("#lookupCheck"), $("#lookupMail")];
  for (const control of controls) control.disabled = true;
  $("#lookupResult").textContent = "Başvurunuz siliniyor…";
  let message = "";
  const room = rooms.find(item => item.id === rid);
  try {
    const counts = await rpc("delete_application", {mail, rid, role}).catch(error => {
      // Yanıtı yolda kaybolan ilk istek başvuruyu silmiş olabilir.
      if (error.code !== "NOT_FOUND") throw error;
    });
    if (room) {
      Object.assign(room, counts);
      if (role === "teacher") room.teachers = undefined;
      // Bu cihazda aynı başvurunun kodu varsa kaldır.
      const code = codes[rid];
      if (code && await readApplication(room, code).catch(() => true) === null) saveCode(rid);
      updateCard(room);
    }
  } catch (error) {
    message = error.message;
  }
  for (const control of controls) control.disabled = false;
  if (message) {
    $("#lookupResult").textContent = message;
    return;
  }
  $("#lookupForm").reset();
  clearFound("Başvurunuz silindi. Başvurular açıkken istediğiniz eğitime yeniden başvurabilirsiniz.");
  if (!dialog.open) return;
  if (currentRoom.panel === "application") {
    // Yeni başvurusunu yazarken eskisini silen kişi kaldığı yerden devam eder.
    $("#findDuplicate").hidden = true;
    $("#result").textContent = "Önceki başvurunuz silindi. Şimdi bu odaya başvurabilirsiniz.";
    renderCapacity($("#roomCapacity"), currentRoom.room);
  } else if (currentRoom.room.id === rid) {
    openRoom(currentRoom.room);
  }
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
  $("#schedule").textContent = scheduleText(room);
  renderCapacity($("#roomCapacity"), room);
  showPanel(session, "outcome");
  $("#nextStep").hidden = $("#successMark").hidden = $("#done").hidden = $("#linkSoon").hidden = !submittedRole;
  $("#state").textContent = submittedRole ? "Başvurunuz alındı." : "Oda bilgileri yükleniyor…";
  if (submittedRole === "teacher") {
    $("#nextStep").textContent = "Eğitmen başvurunuz kaydedildi. Odada en çok tercih edilen eğitmen siz olursanız eğitim bağlantısını eğitimden bir gün önce bu odadan siz paylaşacaksınız.";
  } else if (submittedRole) {
    $("#nextStep").textContent = (room.teacherCount ? "Tercihiniz kaydedildi." : "Katılımcı kaydınız yapıldı. Eğitmeni bu odadan takip edebilirsiniz.") +
      " Eğitim bağlantısını eğitimden bir gün önce bu odada bulabilirsiniz.";
  }
  if (submittedRole && room.hasCodes) $("#nextStep").textContent += " Başvuru kodunuz: " + codes[room.id];
  $("#confirmResult").textContent = "";
  $("#moveResult").textContent = $("#contentResult").textContent = $("#linkResult").textContent = "";
  $("#cancelBox").hidden = true;
  if (room.confirmHours) $("#confirmHours").textContent = room.confirmHours;
  for (const button of document.querySelectorAll(".findOld")) button.hidden = !room.checkByMail;
  $("#retry").hidden = true;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  await loading;
  if (currentRoom !== session) return;
  const active = rooms.find(item => item.id === room.id);
  const applications = active?.memberCount + active?.teacherCount;
  if (!loadError && active?.soon) {
    renderCapacity($("#roomCapacity"), active);
    updateCountdown();
    showPanel(session, "soon");
    return;
  }
  if (loadError || !active || (!active.open && !(active.hasCodes && applications))) {
    $("#state").textContent = loadError ||
      (expired() ? "Başvurular kapandı." : "Bu oda için başvurular henüz açık değil.");
    $("#retry").hidden = !loadError;
    if (active) renderCapacity($("#roomCapacity"), active);
    return;
  }
  session.room = active;
  for (const button of document.querySelectorAll(".findOld")) button.hidden = !active.checkByMail;
  updateCountdown();
  $("#title").textContent = active.title;
  $("#schedule").textContent = scheduleText(active);
  renderCapacity($("#roomCapacity"), active);
  const code = active.hasCodes && codes[active.id];
  try {
    const [detail, application] = await Promise.all([
      active.open ? readDetail(active) : null,
      code ? readApplication(active, code) : null
    ]);
    if (code && !application && codes[active.id] === code) {
      saveCode(active.id);
      updateCard(active);
    }
    if (currentRoom !== session) return;
    renderCapacity($("#roomCapacity"), active);
    if (detail) showMembers(detail, active.title);
    if (application) {
      showApplication(session, application, submittedRole && (application.status === "reserve" ? "Yedek başvurunuz alındı" : "Başvurunuz alındı"));
      showPanel(session, "mine", submittedRole);
    } else if (!active.open) {
      showCodeForm(session);
      showPanel(session, "codeForm");
    } else if (!submittedRole) {
      showForm(session);
      showPanel(session, active.teacherOnly ? "soon" : active.hasCodes ? "rules" : "application");
    }
  } catch (error) {
    if (currentRoom !== session || submittedRole) return;
    $("#state").textContent = error.message;
    $("#retry").hidden = false;
  }
}

$("#start").onclick = () => showPanel(currentRoom, "application", true);
$("#teach").onclick = () => showPanel(currentRoom, "rules", true);
$("#haveCode").onclick = $("#soonCode").onclick = () => {
  showCodeForm(currentRoom);
  showPanel(currentRoom, "codeForm", true);
};
$("#codeBack").onclick = () => showPanel(currentRoom, currentRoom.room.teacherOnly ? "soon" : "rules", true);
$("#cancelEdit").onclick = () => showPanel(currentRoom, "mine", true);
$("#edit").onclick = () => {
  showForm(currentRoom, currentRoom.application);
  showPanel(currentRoom, "application", true);
};

$("#codeForm").onsubmit = async event => {
  event.preventDefault();
  const session = currentRoom;
  const button = $("#openCode");
  if (!session || button.disabled) return;
  button.disabled = true;
  $("#codeResult").textContent = "Başvurunuz aranıyor…";
  try {
    const application = await readApplication(session.room, $("#code").value);
    if (application) saveCode(session.room.id, application.code);
    if (currentRoom !== session || session.panel !== "codeForm") return;
    if (application) {
      showApplication(session, application);
      showPanel(session, "mine", true);
    } else {
      $("#codeResult").textContent = "Bu odada bu kodla bir başvuru bulunamadı. Kodu ve odayı kontrol edin.";
    }
  } catch (error) {
    if (currentRoom === session) $("#codeResult").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};

$("#check").onclick = async () => {
  const session = currentRoom;
  const button = $("#check");
  button.disabled = true;
  button.textContent = "Kontrol ediliyor…";
  const application = await readApplication(session.room, session.application.code).catch(() => null);
  button.disabled = false;
  button.textContent = application ? "Durumu kontrol et" : "Ulaşılamadı, yeniden dene";
  if (application && currentRoom === session && session.panel === "mine") showApplication(session, application);
};

$("#copyCode").onclick = async () => {
  const button = $("#copyCode");
  try {
    await navigator.clipboard.writeText($("#mineCode").textContent);
    button.textContent = "Kopyalandı";
    setTimeout(() => button.textContent = "Kopyala", 2000);
  } catch {
    getSelection().selectAllChildren($("#mineCode"));
  }
};

$("#forget").onclick = () => {
  const {room, application} = currentRoom;
  if (!confirm("Başvurunuz silinmez. Yeniden açmak için " + application.code + " kodu gerekir. Bu cihazdan kaldırılsın mı?")) return;
  saveCode(room.id);
  updateCard(room);
  openRoom(room);
};

$("#retry").onclick = () => {
  loading = loadRooms();
  openRoom(currentRoom.room);
};
$("#roleOptions").onchange = updateFields;
$("#done").onclick = () => dialog.close();
dialog.onclose = () => {
  currentRoom = null;
  clearDocument();
  form.reset();
  resetPhoto();
};
for (const button of document.querySelectorAll(".close")) {
  button.onclick = () => button.closest("dialog").close();
}
// Mesaj yalnızca organizatörün tablosuna yazılır, sitede gösterilmez.
const writeBox = $("#write");
function openWrite() {
  const room = dialog.open ? currentRoom?.room.id : lookup.open ? found?.rid : "";
  const application = dialog.open && currentRoom?.panel === "mine" ? currentRoom.application : null;
  const general = node("option", "Genel");
  general.value = "";
  $("#writeRoom").replaceChildren(general, ...rooms.map(item => {
    const option = node("option", item.title);
    option.value = item.id;
    return option;
  }));
  $("#writeRoom").value = room || "";
  // Başvurusu açık olan kişi adını ve e-postasını yeniden yazmaz.
  $("#writeName").value ||= application?.name || "";
  $("#writeMail").value ||= application?.mail || (lookup.open ? found?.mail : "") || "";
  $("#writeForm").hidden = $("#writeIntro").hidden = false;
  $("#writeDone").hidden = true;
  $("#writeResult").textContent = "";
  writeBox.showModal();
  writeBox.scrollTop = 0;
}
for (const button of document.querySelectorAll(".writeButton")) button.onclick = openWrite;
$("#writeDone").onclick = () => writeBox.close();
$("#writeForm").onsubmit = async event => {
  event.preventDefault();
  const button = $("#writeSend");
  if (button.disabled) return;
  button.disabled = true;
  $("#writeResult").textContent = "Mesajınız gönderiliyor…";
  let message = "Mesajınız organizatöre iletildi. Yazdığınız için teşekkür ederiz.";
  try {
    await rpc("send_message", {
      person: $("#writeName").value.trim(), mail: $("#writeMail").value.trim(),
      rid: $("#writeRoom").value, text: $("#writeText").value, consent: consentText
    });
    $("#writeText").value = "";
    $("#writeConsent").checked = false;
    $("#writeForm").hidden = $("#writeIntro").hidden = true;
    $("#writeDone").hidden = false;
  } catch (error) {
    message = error.message;
  }
  button.disabled = false;
  $("#writeResult").textContent = message;
};

async function showCalendar() {
  $("#calendar").showModal();
  const events = $("#events");
  events.textContent = "Takvim yükleniyor…";
  await loading;
  const scheduled = rooms.filter(room => room.schedule || trainingAt);
  events.textContent = loadError || (scheduled.length ? "" : "Henüz tarihi kesinleşmiş bir eğitim yok.");
  for (const room of scheduled) {
    const button = node("button", room.title);
    button.append(node("span", scheduleText(room)));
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
  const {room, editing} = session;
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
  $("#result").textContent = editing ? "Değişiklikler kaydediliyor…" : "Başvurunuz gönderiliyor…";
  $("#findDuplicate").hidden = true;
  try {
    if (editing) {
      const {rid, person, mail, choice} = application;
      const updated = await rpc("update_application", {rid, person, mail, choice, code: editing.code});
      if (currentRoom !== session) return;
      session.submitting = false;
      showApplication(session, updated, "Değişiklikler kaydedildi");
      showPanel(session, "mine", true);
      readDetail(room).then(detail => {
        if (currentRoom === session && session.panel === "mine") showMembers(detail, room.title);
      }, () => {});
      return;
    }
    // Kutular işaretlenmeden form gönderilmez. Tabloya hangi tarihli metnin onaylandığı yazılır.
    application.consent = consentText;
    if (file) application.picture = await profilePhoto(file);
    if (teacher && room.teacherContent) application.content = $("#content").value;
    if (!teacher && legacyCounts) {
      await readDetail(room);
      if (room.memberCount >= capacity) throw Error("Kontenjan doldu.");
    }
    if (room.hasCodes) {
      // Kodu göndermeden önce sakla. Yanıt yolda kaybolursa başvuru bu kodla bulunur.
      if (session.codeRole !== role) {
        session.code = newCode(role);
        session.codeRole = role;
      }
      application.code = session.code;
      saveCode(room.id, session.code);
    }
    await rpc("apply_room", application);
    if (teacher) room.teacherCount++;
    else room.memberCount++;
    updateCard(room);
    renderRanking();
    if (currentRoom === session && dialog.open) await openRoom(room, role);
  } catch (error) {
    if (error.refused && !editing && codes[room.id] === session.code) saveCode(room.id);
    if (currentRoom !== session) return;
    session.submitting = false;
    controls.forEach(control => control.disabled = false);
    if (!teacher && !editing && (error.code === "ROOM_FULL" || (isFull(room) && !room.waitlist))) {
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
    $("#findDuplicate").hidden = Boolean(editing) || error.code !== "DUPLICATE" || !room.checkByMail;
  }
};

// Geri sayım. Süre dolunca sayfa yenilenmeden başvurular kapanır.
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
let countdownEnded = false;
let waitingStart = upcoming();
function updateCountdown() {
  const soon = upcoming();
  $("#trainingDate").hidden = !trainingAt;
  $("#trainingDate b").textContent = trainingAt ? dateText(trainingAt) : "";
  for (const when of document.querySelectorAll(".when")) when.textContent = trainingAt ? ": " + dateText(trainingAt) : "";
  // Bağlantı günü, eğitimden önceki gündür.
  const dates = [deadline && dateText(deadline), trainingAt && dayText(linkFrom || trainingAt - 86400000), trainingAt && dateText(trainingAt)];
  $("#dates").hidden = !dates.every(Boolean);
  document.querySelectorAll("#dates strong").forEach((date, i) => {
    if (date.textContent !== dates[i]) date.textContent = dates[i] || "";
  });
  if (waitingStart && !soon) {
    // Başlangıç saati gelince sayfa yenilenmeden başvurular açılır.
    for (const room of rooms) {
      if (!room.soon && !room.teacherOnly) continue;
      Object.assign(room, {soon: false, teacherOnly: false, open: !expired()});
      updateCard(room);
    }
    renderRanking();
    updateRestart();
    if (dialog.open && currentRoom && !currentRoom.submitting) {
      currentRoom.room.teacherOnly = false;
      renderCapacity($("#roomCapacity"), currentRoom.room);
      // Eğitmenin doldurduğu form silinmez, yalnızca başvuru türü seçimi açılır.
      if (["outcome", "soon"].includes(currentRoom.panel)) openRoom(currentRoom.room);
      else if (currentRoom.panel !== "mine") updateFields();
    }
  }
  waitingStart = soon;
  const target = soon ? opensAt : deadline;
  const box = $("#countdown");
  box.hidden = target === null;
  const line = $("#remaining");
  line.hidden = target === null || currentRoom?.room.open === false;
  if (target === null) return;
  const left = Math.max(0, Math.ceil((target - Date.now()) / 1000));
  const parts = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  $("#countdownBoxes").hidden = !left;
  const early = soon && teachersOnly();
  $("#teachersNow").hidden = $("#teachBox").hidden = !early;
  $("#prepare").hidden = early;
  $("#countdownTitle").textContent = early ? "Katılımcı başvurularının başlamasına" : soon ? "Başvuruların başlamasına" : left ? "Başvuruların kapanmasına" : "Başvurular kapandı";
  $("#countdownDate").textContent = soon ? "Başlangıç: " + dateText(opensAt) : left ? "Son başvuru: " + deadlineText()
    : "Başvurduysanız eğitim bağlantısı için odanızı açın.";
  if (soon) $("#soonDate").textContent = dateText(opensAt);
  $("#soonTitle").textContent = (early ? "Katılımcı başvuruları" : "Başvurular") + (left < 3600 ? " birazdan açılıyor" : " açılıyor");
  for (const boxes of document.querySelectorAll(".timeBoxes")) {
    boxes.querySelectorAll("b").forEach((unit, i) => {
      const value = String(parts[i]).padStart(2, "0");
      if (unit.textContent === value) return;
      unit.textContent = value;
      if (!calmMotion.matches) unit.animate([{opacity: .3, transform: "translateY(-.18em)"}, {opacity: 1, transform: "none"}], {duration: 280, easing: "ease-out"});
    });
  }
  const [days, hours, minutes] = parts;
  const until = early ? "Katılımcı başvurularına " : soon ? "Başvuruların başlamasına " : "Başvuruların kapanmasına ";
  let text = "Başvurular kapandı";
  if (days) text = until + days + " gün " + hours + " saat";
  else if (left >= 60) text = until + hours + " saat " + minutes + " dakika";
  else if (left) text = until + "1 dakikadan az";
  if (line.lastChild.textContent !== text) line.lastChild.textContent = text;

  if (left) {
    countdownEnded = false;
  } else if (!countdownEnded) {
    countdownEnded = true;
    for (const room of rooms) {
      room.open = false;
      updateCard(room);
    }
    if (dialog.open && !currentRoom.submitting && ["rules", "application", "mine"].includes(currentRoom.panel)) {
      openRoom(currentRoom.room);
    }
  }
}

selectCategory("Tümü");
updateCountdown();
setInterval(updateCountdown, 1000);
loading = loadRooms();
setInterval(refreshRooms, refreshInterval);
document.addEventListener("visibilitychange", () => {
  if (!lastUpdate || Date.now() - lastUpdate > refreshInterval) refreshRooms();
});
