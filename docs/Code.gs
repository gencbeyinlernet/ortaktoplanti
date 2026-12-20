// Ortak Teknoloji • Google E-Tablolar > Uzantılar > Apps Komut Dosyası
const basliklar = {
  'Odalar': ['Oda kodu', 'Başlık', 'Takvim', 'Açık'],
  'Eğitmenler': ['Eğitmen kodu', 'Oda kodu', 'Ad soyad', 'E-posta', 'Eğitim adı', 'Tercih sayısı', 'Kayıt zamanı', 'Fotoğraf'],
  'Katılımcılar': ['Kayıt zamanı', 'Oda kodu', 'Ad soyad', 'E-posta', 'Seçilen eğitmen', 'Eğitmen kodu']
};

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
  kitap.setActiveSheet(kitap.getSheetByName('Odalar'));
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

function odalar_(kitap) {
  const sayfa = sayfa_(kitap, 'Odalar');
  const satirlar = satirlar_(sayfa);
  if (!satirlar.length) return [];
  const acik = sayfa.getRange(2, 4, satirlar.length, 1).getValues();
  const kodlar = new Set();
  const odalar = [];
  satirlar.forEach(([kod, baslik, takvim], i) => {
    if (!kod.trim()) return;
    const id = kod.trim();
    if (kodlar.has(id)) throw Error('Oda kodları benzersiz olmalı.');
    kodlar.add(id);
    if (acik[i][0] === true && baslik.trim()) {
      odalar.push({id, title: baslik.trim(), schedule: takvim});
    }
  });
  return odalar;
}

function metin_(deger, sinir) {
  if (typeof deger !== 'string') return '';
  const s = deger.trim();
  if (s.length > sinir || /^[=+@'\-]|[\x00-\x1f]/.test(s)) return '';
  return s;
}

function islem_(istek) {
  const tablo = PropertiesService.getScriptProperties().getProperty('TABLO');
  const kitap = SpreadsheetApp.openById(tablo);
  const odalar = odalar_(kitap);
  if (istek.action === 'room_list') return {data: odalar};
  const oda = odalar.find(o => o.id === istek.rid);
  if (!oda) return {error: 'Bu oda başvurulara kapalı.'};

  const egitmenSayfasi = sayfa_(kitap, 'Eğitmenler');
  const katilimciSayfasi = sayfa_(kitap, 'Katılımcılar');
  const egitmenler = satirlar_(egitmenSayfasi).filter(r => r[1] === oda.id);
  const katilimcilar = satirlar_(katilimciSayfasi).filter(r => r[1] === oda.id);
  if (istek.action === 'room_detail') {
    // Yalnızca herkese açık alanları döndür.
    const teachers = egitmenler.map(r => ({id: r[0], name: r[2], course: r[4], photo: r[7]}));
    const names = katilimcilar.map(r => r[2]);
    return {data: {teachers, names}};
  }
  if (istek.action !== 'apply_room') return {error: 'Geçersiz işlem.'};

  const ad = metin_(istek.person, 90);
  const posta = metin_(istek.mail, 254).toLowerCase();
  if (ad.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(posta)) {
    return {error: 'Adınızı ve e-posta adresinizi kontrol edin.'};
  }
  const egitmenMi = istek.choice === null;
  const liste = egitmenMi ? egitmenler : katilimcilar;
  if (liste.some(r => r[3].toLowerCase() === posta)) {
    return {error: 'Bu oda ve başvuru türü için zaten bir kaydınız var.'};
  }
  if (egitmenMi) {
    const ders = metin_(istek.course_name, 120);
    const resim = istek.picture;
    if (!ders || typeof resim !== 'string' || resim.length > 32000 ||
        !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(resim)) {
      return {error: 'Eğitim başlığını ve profil fotoğrafını kontrol edin.'};
    }
    const sayim = '=COUNTIF(\'Katılımcılar\'!F:F;INDIRECT("A"&ROW()))';
    egitmenSayfasi.appendRow([Utilities.getUuid(), oda.id, ad, posta, ders, sayim, new Date(), resim]);
  } else {
    const secim = egitmenler.find(r => r[0] && r[0] === istek.choice);
    if (!secim) return {error: 'Bu odadan bir eğitmen seçin.'};
    katilimciSayfasi.appendRow([new Date(), oda.id, ad, posta, secim[2], secim[0]]);
  }
  SpreadsheetApp.flush();
  return {data: true};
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
    if (istek.action === 'apply_room') {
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
