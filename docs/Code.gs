// Ortak Teknoloji • Google E-Tablolar > Uzantılar > Apps Komut Dosyası
const KONTENJAN = 100;
const basliklar = {
  'Odalar': ['Oda kodu', 'Başlık', 'Takvim', 'Açık'],
  'Eğitmenler': ['Eğitmen kodu', 'Oda kodu', 'Ad soyad', 'E-posta', 'Eğitim adı', 'Tercih sayısı', 'Kayıt zamanı', 'Fotoğraf'],
  'Katılımcılar': ['Kayıt zamanı', 'Oda kodu', 'Ad soyad', 'E-posta', 'Seçilen eğitmen', 'Eğitmen kodu']
};
// Bu sütunlar eski tablolara sona eklenir. Yerleri başlıklarından bulunur.
const ekBaslik = {
  'Odalar': 'Eğitim bağlantısı',
  'Eğitmenler': 'Başvuru kodu',
  'Katılımcılar': 'Başvuru kodu'
};
const TABLO_SURUMU = '3';
// Ayarlar sekmesi ilk oluşturulurken yazılır. Sonra tarih yalnızca o sekmeden değişir.
const ILK_SON_BASVURU = '2027-01-02T23:59:00+03:00';

function kurulum() {
  const kitap = SpreadsheetApp.getActiveSpreadsheet();
  for (const ad of Object.keys(basliklar)) {
    if (kitap.getSheetByName(ad)) {
      sayfa_(kitap, ad);
      continue;
    }
    const sayfa = kitap.insertSheet(ad);
    sayfa.appendRow(basliklar[ad]);
    sayfa.setFrozenRows(1);
    sayfa.getRange(1, 1, 1, basliklar[ad].length)
      .setBackground('#163f42').setFontColor('#ffffff').setFontWeight('bold');
    sayfa.setColumnWidths(1, basliklar[ad].length, 180);
    sayfa.setColumnWidth(2, 240);
    if (ad === 'Odalar') {
      sayfa.getRange(2, 1, 3, 2).setValues([
        ['oda-1', 'Yapay Zekâ Atölyesi'],
        ['oda-2', 'Robotik ve Kodlama'],
        ['oda-3', 'Dijital Tasarım']
      ]);
      sayfa.getRange('D2:D').insertCheckboxes();
    }
    if (ad === 'Eğitmenler') sayfa.hideColumns(8);
  }
  PropertiesService.getScriptProperties().setProperty('TABLO', kitap.getId());
  tabloyuGuncelle_(kitap);
  kitap.setActiveSheet(kitap.getSheetByName('Odalar'));
}

// Eksik sütunları ekler ve kodu olmayan eski başvurulara kod verir. Mevcut kayıtlara dokunmaz.
function tabloyuGuncelle_(kitap) {
  for (const ad of Object.keys(ekBaslik)) {
    const sayfa = sayfa_(kitap, ad);
    let sutun = ekSutun_(sayfa);
    if (!sutun) {
      sutun = sayfa.getLastColumn() + 1;
      if (sutun > sayfa.getMaxColumns()) sayfa.insertColumnAfter(sutun - 1);
      sayfa.getRange(1, sutun).setValue(ekBaslik[ad])
        .setBackground('#163f42').setFontColor('#ffffff').setFontWeight('bold');
      sayfa.setColumnWidth(sutun, ad === 'Odalar' ? 320 : 160);
    }
    const n = sayfa.getLastRow() - 1;
    if (ad === 'Odalar' || n < 1) continue;
    const tur = ad === 'Eğitmenler' ? 'E' : 'K';
    const odaKodlari = sayfa.getRange(2, 2, n, 1).getDisplayValues();
    const alan = sayfa.getRange(2, sutun, n, 1);
    alan.setValues(alan.getDisplayValues().map(([kod], i) => [kod || (odaKodlari[i][0] ? yeniKod_(tur) : '')]));
  }
  if (!kitap.getSheetByName('Ayarlar')) {
    const ayarlar = kitap.insertSheet('Ayarlar');
    ayarlar.getRange(1, 1, 2, 3).setValues([
      ['Ayar', 'Değer', 'Açıklama'],
      ['Son başvuru', new Date(ILK_SON_BASVURU), 'Bu tarihten sonra bütün odalar başvuruya kapanır. Süreyi değiştirmek için tarihi düzenleyin. Süre sınırı istemiyorsanız hücreyi boş bırakın.']
    ]);
    ayarlar.getRange(1, 1, 1, 3).setBackground('#163f42').setFontColor('#ffffff').setFontWeight('bold');
    ayarlar.getRange(2, 2).setNumberFormat('dd.MM.yyyy HH:mm');
    ayarlar.setColumnWidths(1, 2, 180);
    ayarlar.setColumnWidth(3, 620);
  }
  SpreadsheetApp.flush();
  PropertiesService.getScriptProperties().setProperty('TABLO_SURUMU', TABLO_SURUMU);
}

// Son başvuru zamanı. Hücre boşsa veya tarih değilse süre sınırı yoktur.
function sonBasvuru_(kitap) {
  const sayfa = kitap.getSheetByName('Ayarlar');
  const deger = sayfa && sayfa.getRange(2, 2).getValue();
  if (Object.prototype.toString.call(deger) !== '[object Date]' || isNaN(deger)) return null;
  // Saat yazılmadıysa o günün sonunu kabul et.
  const saatsiz = Utilities.formatDate(deger, kitap.getSpreadsheetTimeZone(), 'HH:mm') === '00:00';
  return new Date(deger.getTime() + (saatsiz ? 86399000 : 0));
}

function ekSutun_(sayfa) {
  const satir = sayfa.getRange(1, 1, 1, sayfa.getLastColumn()).getDisplayValues()[0];
  return satir.indexOf(ekBaslik[sayfa.getName()]) + 1;
}

// K-ABCDE-FGHJK. Baştaki harf hücrenin sayı veya tarih sayılmasını da önler.
function yeniKod_(tur) {
  const harfler = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const uuid = Utilities.getUuid().replace(/-/g, '');
  // UUID'nin sabit bitler taşıyan 7. ve 9. baytlarını kullanma.
  const kod = [0, 1, 2, 3, 4, 5, 9, 10, 11, 12]
    .map(i => harfler[parseInt(uuid.substr(i * 2, 2), 16) % 32]).join('');
  return tur + '-' + kod.slice(0, 5) + '-' + kod.slice(5);
}

function kod_(deger) {
  const s = typeof deger === 'string' ? deger.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
  return /^[KE][A-HJ-NP-Z2-9]{10}$/.test(s) ? s[0] + '-' + s.slice(1, 6) + '-' + s.slice(6) : '';
}

// Sütun sırası değiştiyse özel alanların yanlışlıkla yayımlanmasını engelle.
function sayfa_(kitap, ad) {
  const sayfa = kitap.getSheetByName(ad);
  const beklenen = basliklar[ad];
  const satir = sayfa.getRange(1, 1, 1, beklenen.length).getDisplayValues()[0];
  if (beklenen.some((deger, i) => deger !== satir[i])) {
    throw Error(ad + ' başlıkları uyuşmuyor. Sütun sırasını kontrol edin.');
  }
  return sayfa;
}

function satirlar_(sayfa) {
  const n = sayfa.getLastRow() - 1;
  if (!n) return [];
  return sayfa.getRange(2, 1, n, basliklar[sayfa.getName()].length).getDisplayValues();
}

// Odanın başvuruları. Her satıra tablodaki yerini ve başvuru kodunu ekler.
function basvurular_(sayfa, odaKodu) {
  const satirlar = satirlar_(sayfa);
  if (!satirlar.length) return [];
  const kodlar = sayfa.getRange(2, ekSutun_(sayfa), satirlar.length, 1).getDisplayValues();
  return satirlar.map((satir, i) => Object.assign(satir, {no: i + 2, kod: kodlar[i][0]}))
    .filter(satir => satir[1] === odaKodu);
}

function basvuruEkle_(sayfa, satir, kod) {
  const sutun = ekSutun_(sayfa);
  while (satir.length < sutun - 1) satir.push('');
  satir[sutun - 1] = kod;
  sayfa.appendRow(satir);
}

// Kartlar için yalnızca oda kodu sütununu oku.
function basvuruSayilari_(sayfa) {
  const sayilar = new Map();
  const n = sayfa.getLastRow() - 1;
  if (n > 0) {
    for (const [id] of sayfa.getRange(2, 2, n, 1).getDisplayValues()) {
      if (id) sayilar.set(id, (sayilar.get(id) || 0) + 1);
    }
  }
  return sayilar;
}

function odalar_(kitap, son) {
  const sayfa = sayfa_(kitap, 'Odalar');
  const satirlar = satirlar_(sayfa);
  if (!satirlar.length) return [];
  const acik = sayfa.getRange(2, 4, satirlar.length, 1).getValues();
  const sureBitti = Boolean(son) && Date.now() >= son.getTime();
  const kodlar = new Set();
  const odalar = [];
  satirlar.forEach(([kod, baslik, takvim], i) => {
    if (!kod.trim()) return;
    const id = kod.trim();
    if (kodlar.has(id)) throw Error('Oda kodları benzersiz olmalı.');
    kodlar.add(id);
    odalar.push({
      id, no: i + 2, title: baslik.trim(), schedule: takvim,
      open: !sureBitti && acik[i][0] === true && Boolean(baslik.trim())
    });
  });
  return odalar;
}

// Bağlantı hücresinde adres yerine sayfa adı görünüyorsa hücrenin bağlantısını kullan.
function baglanti_(kitap, oda) {
  const sayfa = kitap.getSheetByName('Odalar');
  const hucre = sayfa.getRange(oda.no, ekSutun_(sayfa));
  const metin = hucre.getDisplayValue().trim();
  if (!metin) return '';
  if (/^https?:\/\/\S+$/i.test(metin)) return metin;
  const zengin = hucre.getRichTextValue();
  const adres = zengin && zengin.getLinkUrl();
  if (adres && /^https?:\/\//i.test(adres)) return adres;
  return /^[^\s/]+\.[^\s]+$/.test(metin) ? 'https://' + metin : '';
}

function metin_(deger, sinir) {
  if (typeof deger !== 'string') return '';
  const s = deger.trim();
  if (s.length > sinir || /^[=+@'\-]|[\x00-\x1f]/.test(s)) return '';
  return s;
}

// Eğitmen varsa seçim zorunludur. Boş tercih yalnızca henüz eğitmen yokken geçerlidir.
function tercih_(secilen, egitmenler) {
  if (secilen === '' && !egitmenler.length) return ['Tercih yok', ''];
  const secim = egitmenler.find(r => r[0] && r[0] === secilen);
  return secim ? [secim[2], secim[0]] : null;
}

function islem_(istek) {
  const ayarlar = PropertiesService.getScriptProperties();
  const kitap = SpreadsheetApp.openById(ayarlar.getProperty('TABLO'));
  if (ayarlar.getProperty('TABLO_SURUMU') !== TABLO_SURUMU) tabloyuGuncelle_(kitap);
  const son = sonBasvuru_(kitap);
  const odalar = odalar_(kitap, son);
  if (istek.action === 'room_list') return odaListesi_(kitap, odalar, istek.catalogIds, son);
  if (istek.action === 'teacher_list') {
    // Yalnızca herkese açık alanları döndür.
    const liste = satirlar_(sayfa_(kitap, 'Eğitmenler')).filter(r => r[1]);
    return {data: liste.map(r => ({rid: r[1], id: r[0], name: r[2], photo: r[7]}))};
  }

  const oda = odalar.find(o => o.id === istek.rid);
  const kapali = {error: 'Bu oda başvurulara kapalı.'};
  if (!oda) return kapali;
  const egitmenSayfasi = sayfa_(kitap, 'Eğitmenler');
  const katilimciSayfasi = sayfa_(kitap, 'Katılımcılar');
  const egitmenler = basvurular_(egitmenSayfasi, oda.id);
  const katilimcilar = basvurular_(katilimciSayfasi, oda.id);

  if (istek.action === 'my_application' || istek.action === 'update_application') {
    const kod = kod_(istek.code);
    const kayit = kod && egitmenler.concat(katilimcilar).find(r => r.kod === kod);
    if (!kayit) return {code: 'NOT_FOUND', error: 'Bu odada bu kodla bir başvuru bulunamadı.'};
    const egitmenMi = egitmenler.includes(kayit);
    if (istek.action === 'update_application') {
      if (!oda.open) return {code: 'CLOSED', error: 'Başvurular kapandığı için değişiklik yapılamaz.'};
      if (egitmenMi) return {error: 'Eğitmen başvurusunu değiştirmek için organizatöre yazın.'};
      const kisi = kisi_(istek, katilimcilar.filter(r => r !== kayit));
      if (kisi.error) return kisi;
      const tercih = tercih_(istek.choice, egitmenler);
      if (!tercih) return {code: 'CHOOSE_TEACHER', error: 'Bu odadan bir eğitmen seçin.'};
      const yeni = [kisi.ad, kisi.posta].concat(tercih);
      katilimciSayfasi.getRange(kayit.no, 3, 1, 4).setValues([yeni]);
      SpreadsheetApp.flush();
      yeni.forEach((deger, i) => kayit[i + 2] = deger);
    }
    // Bağlantı yalnızca kodu doğru olanlara ve başvurular kapandıktan sonra verilir.
    return {data: {
      code: kod, role: egitmenMi ? 'teacher' : 'member',
      name: kayit[2], mail: kayit[3],
      choice: egitmenMi ? null : kayit[5],
      teacherName: egitmenMi || !kayit[5] ? '' : kayit[4],
      open: oda.open, schedule: oda.schedule,
      memberCount: katilimcilar.length, teacherCount: egitmenler.length,
      link: oda.open ? '' : baglanti_(kitap, oda)
    }};
  }

  if (!oda.open) return kapali;
  if (istek.action === 'room_detail') {
    // Yalnızca herkese açık alanları döndür.
    const teachers = egitmenler.map(r => ({id: r[0], name: r[2], course: r[4], photo: r[7]}));
    const names = katilimcilar.map(r => r[2]);
    return {data: {teachers, names}};
  }
  if (istek.action !== 'apply_room') return {error: 'Geçersiz işlem.'};

  const egitmenMi = istek.choice === null;
  const tur = egitmenMi ? 'E' : 'K';
  let kod = kod_(istek.code);
  if (kod[0] !== tur) kod = yeniKod_(tur);
  const liste = egitmenMi ? egitmenler : katilimcilar;
  // Yanıtı yolda kaybolan başvuru yeniden gönderilirse ikinci kayıt açma.
  if (liste.some(r => r.kod === kod)) return {data: {code: kod}};
  const kisi = kisi_(istek, liste);
  if (kisi.error) return kisi;
  if (egitmenMi) {
    const ders = metin_(istek.course_name, 120);
    const resim = istek.picture;
    if (!ders || typeof resim !== 'string' || resim.length > 32000 ||
        !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(resim)) {
      return {error: 'Eğitim başlığını ve profil fotoğrafını kontrol edin.'};
    }
    const sayim = '=COUNTIF(\'Katılımcılar\'!F:F;INDIRECT("A"&ROW()))';
    basvuruEkle_(egitmenSayfasi, [Utilities.getUuid(), oda.id, kisi.ad, kisi.posta, ders, sayim, new Date(), resim], kod);
  } else {
    // doPost bu sayımı ve kaydı aynı kilit altında tutar.
    if (katilimcilar.length >= KONTENJAN) {
      return {code: 'ROOM_FULL', error: 'Bu odanın katılımcı kontenjanı doldu.'};
    }
    const tercih = tercih_(istek.choice, egitmenler);
    if (!tercih) return {code: 'CHOOSE_TEACHER', error: 'Bu odadan bir eğitmen seçin.'};
    basvuruEkle_(katilimciSayfasi, [new Date(), oda.id, kisi.ad, kisi.posta].concat(tercih), kod);
  }
  SpreadsheetApp.flush();
  return {data: {code: kod}};
}

function odaListesi_(kitap, odalar, katalog, son) {
  const katilim = basvuruSayilari_(sayfa_(kitap, 'Katılımcılar'));
  const egitim = basvuruSayilari_(sayfa_(kitap, 'Eğitmenler'));
  // Başvuru almış odalar kapandıktan sonra da adı ve tarihiyle listelenir.
  const liste = odalar.filter(o => o.open || katilim.has(o.id) || egitim.has(o.id))
    .map(o => ({id: o.id, title: o.title || undefined, schedule: o.schedule, open: o.open}));
  // Kapalı katalog odaları için yalnızca toplamları göster.
  if (Array.isArray(katalog)) {
    const listelenen = new Set(liste.map(o => o.id));
    for (const id of new Set(katalog)) {
      if (typeof id === 'string' && !listelenen.has(id)) liste.push({id, open: false});
    }
  }
  return {data: liste.map(oda => ({
    ...oda,
    teacherOptional: true, // Site, eğitmensiz odada katılımcı başvurusunu buna göre açar.
    hasCodes: true, // Site, başvuru kodunu, düzenlemeyi ve toplu eğitmen listesini buna göre kullanır.
    deadline: son ? son.toISOString() : null,
    memberCount: katilim.get(oda.id) || 0,
    teacherCount: egitim.get(oda.id) || 0
  }))};
}

function kisi_(istek, digerleri) {
  const ad = metin_(istek.person, 90);
  const posta = metin_(istek.mail, 254).toLowerCase();
  if (ad.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(posta)) {
    return {error: 'Adınızı ve e-posta adresinizi kontrol edin.'};
  }
  if (digerleri.some(r => r[3].toLowerCase() === posta)) {
    return {code: 'DUPLICATE', error: 'Bu e-posta adresiyle bu odada zaten bir başvuru var.'};
  }
  return {ad, posta};
}

function yanit_(sonuc) {
  return ContentService.createTextOutput(JSON.stringify(sonuc))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let kilit;
  try {
    if (e.postData.contents.length > 35000) return yanit_({error: 'Başvuru çok büyük.'});
    const istek = JSON.parse(e.postData.contents);
    const surum = PropertiesService.getScriptProperties().getProperty('TABLO_SURUMU');
    if (['apply_room', 'update_application'].includes(istek.action) || surum !== TABLO_SURUMU) {
      kilit = LockService.getScriptLock();
      if (!kilit.tryLock(10000)) return yanit_({error: 'Sistem meşgul. Lütfen tekrar deneyin.'});
    }
    return yanit_(islem_(istek));
  } catch (hata) {
    return yanit_({error: 'İşlem tamamlanamadı. Lütfen daha sonra tekrar deneyin.'});
  } finally {
    if (kilit && kilit.hasLock()) kilit.releaseLock();
  }
}
