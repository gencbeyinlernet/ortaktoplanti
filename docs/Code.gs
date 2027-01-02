// Ortak Teknoloji • Google E-Tablolar > Uzantılar > Apps Komut Dosyası
const KONTENJAN = 100;
const basliklar = {
  'Odalar': ['Oda kodu', 'Başlık', 'Takvim', 'Açık'],
  'Eğitmenler': ['Eğitmen kodu', 'Oda kodu', 'Ad soyad', 'E-posta', 'Eğitim adı', 'Tercih sayısı', 'Kayıt zamanı', 'Fotoğraf'],
  'Katılımcılar': ['Kayıt zamanı', 'Oda kodu', 'Ad soyad', 'E-posta', 'Seçilen eğitmen', 'Eğitmen kodu']
};
// Bu sütunlar eski tablolara sona eklenir. Yerleri başlıklarından bulunur.
const ekBaslik = {
  'Odalar': ['Eğitim bağlantısı'],
  'Eğitmenler': ['Başvuru kodu', 'Eğitim içeriği', 'Veri onayı'],
  'Katılımcılar': ['Başvuru kodu', 'Katılım durumu', 'Son onay', 'Veri onayı']
};
// Odanın eğitimini verecek eğitmen, betik özelliklerinde bu adla saklanır.
const VEREN = 'VEREN ';
// Katılım durumları. İlk başvuran KONTENJAN kadar kişi asil, sonrakiler yedektir.
const ASIL = 'Asil';
const YEDEK = 'Yedek';
const BEKLIYOR = 'Onay bekliyor';
const ONAYLADI = 'Onayladı';
const KATILMIYOR = 'Katılmayacak';
const SURESI_DOLDU = 'Süresi doldu';
const TABLO_SURUMU = '11';
// Tablo sürüme güncellenirken bir kez eklenip başvuruya açılır. Sonra yalnızca Odalar sekmesinden yönetilir.
const YENI_ODALAR = [
  [4, 'ot-arduino', 'Herkese Açık Arduino Eğitimi'],
  [4, 'ot-tubitak', 'TÜBİTAK 2204-A ve 2204-B Proje Geliştirme'],
  [5, 'ot-iha', 'İnsansız Hava Araçları, Otonom Uçuş ve Görüntü İşleme'],
  [6, 'ot-siber', 'Dijital Etik ve Siber Güvenlik']
];
// Boş bir tabloda ilk kurulumda eklenip başvuruya açılan odalar. Kodlar rooms.js ile aynıdır.
const ILK_ODALAR = [
  ['ot-devops', 'GitHub ve DevOps'],
  ['ot-bulut', 'Bulut Teknolojileri'],
  ['ot-mobil', 'Mobil Uygulama Geliştirme Atölyesi'],
  ['ot-makine', 'Makine Öğrenmesi Uygulamaları'],
  ['ot-temel', 'Yapay Zekâ Araçları ve İstem Yazma'],
  ['ot-ajan', 'Yapay Zekâ Ajanları ile Otomasyon Oluşturma'],
  ['ot-canva', 'Canva ve Yapay Zekâ ile Sunum Tasarımı'],
  ['ot-egitim', 'Eğitimde Yapay Zekâ: Ders İçeriği ve Ölçme'],
  ['ot-oyun', 'Yapay Zekâ ile Oyun ve Hikâye Tasarımı'],
  ['ot-animasyon', 'Görsel Tasarım ve Animasyon Eğitimi'],
  ['ot-sanat', 'Ses, Müzik ve Sanatsal Uygulamalarda Yapay Zekâ Kullanımı'],
  ['ot-akademi', 'Yapay Zekâ ile Akademik Çalışmalar ve Uygulamalar'],
  ['ot-web', 'Yapay Zekâ ile Web Sitesi ve Uygulama Geliştirme'],
  ['ot-yerel', 'Kapalı Sistem Yapay Zekâ Uygulamaları – Ollama ve LM Studio'],
  ['ot-colab', 'Veri Analizi ve Görselleştirme'],
  ['ot-arduino', 'Herkese Açık Arduino Eğitimi'],
  ['ot-tubitak', 'TÜBİTAK 2204-A ve 2204-B Proje Geliştirme'],
  ['ot-iha', 'İnsansız Hava Araçları, Otonom Uçuş ve Görüntü İşleme'],
  ['ot-siber', 'Dijital Etik ve Siber Güvenlik']
];
// Benzer eğitimler bir kez birleştirilir: kalan oda, önceki adı, yeni adı ve kalkan odalar.
const BIRLESEN = [
  ['ot-temel', 'Yapay Zekâ Araçları Temel Seviye Eğitimi', 'Yapay Zekâ Araçları ve İstem Yazma', ['ot-istem']],
  ['ot-egitim', 'Eğitimde Yapay Zekâ Uygulamaları', 'Eğitimde Yapay Zekâ: Ders İçeriği ve Ölçme', ['ot-icerik', 'ot-olcme']],
  ['ot-canva', 'Canva ile Ders Tasarımı', 'Canva ve Yapay Zekâ ile Sunum Tasarımı', ['ot-sunum']],
  ['ot-oyun', 'Yapay Zekâ ile Oyun Tasarımı', 'Yapay Zekâ ile Oyun ve Hikâye Tasarımı', ['ot-hikaye']],
  ['ot-web', 'Yapay Zekâ ile Web Sitesi ve Uygulama Geliştirme', 'Yapay Zekâ ile Web Sitesi ve Uygulama Geliştirme', ['ot-kod']],
  ['ot-devops', 'DevOps', 'GitHub ve DevOps', ['ot-github']],
  ['ot-siber', 'Siber Güvenlik Temelleri', 'Dijital Etik ve Siber Güvenlik', ['ot-etik']],
  ['ot-colab', 'Google Colab ile İleri Seviye Veri Analizi', 'Veri Analizi ve Görselleştirme', ['ot-harita']]
];
// Ayarlar sekmesi ilk oluşturulurken yazılır. Sonra tarih yalnızca o sekmeden değişir.
const ILK_BASLANGIC = '2026-12-28T11:00:00+03:00';
// Önceki sürümlerin yazdığı saatler. Elle değiştirilmediyse yeni saate geçilir.
const ESKI_BASLANGIC = ['2026-12-27T20:00:00+03:00', '2026-12-28T10:00:00+03:00'];
const BASLANGIC_NOTU = 'Katılımcılar bu tarihe kadar başvuramaz, sitede geri sayım görünür. Eğitmenler açık odalara beklemeden başvurur. Hemen başlatmak için hücreyi boş bırakın.';
const ILK_SON_BASVURU = '2027-01-13T23:59:00+03:00';
const ESKI_SON_BASVURU = ['2027-01-02T23:59:00+03:00'];
const SON_BASVURU_NOTU = 'Bu tarihten sonra bütün odalar başvuruya kapanır ve her odanın eğitimini verecek eğitmen belli olur. Süreyi değiştirmek için tarihi düzenleyin. Süre sınırı istemiyorsanız hücreyi boş bırakın.';
const ILK_EGITIM = '2027-01-15T21:00:00+03:00';
const EGITIM_NOTU = 'Bütün eğitimlerin günü ve saati, sitede görünür. Odada en çok tercih edilen eğitmen, bu tarihten bir gün önce eğitim bağlantısını siteden ekler.';
// Ayarlar sekmesindeki kutular. İşaretlenince çalışır, telefondaki E-Tablolar uygulamasında da kullanılır.
const SIFIRLA = 'Başvuruları sıfırla';
const GERI_GETIR = 'Başvuruları geri getir';
const kutular = {
  [SIFIRLA]: 'Kutuyu işaretleyince bütün eğitmen ve katılımcı başvuruları yedeklenir ve silinir. Odalar ve ayarlar değişmez.',
  [GERI_GETIR]: 'Kutuyu işaretleyince son sıfırlamada silinen başvurular geri gelir. Sıfırlamadan sonra gelen başvurular da kalır.'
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
      // Kutu eklemek hücreleri boşalttığı için odalar sonra yazılır.
      sayfa.getRange(2, 4, sayfa.getMaxRows() - 1, 1).insertCheckboxes();
      sayfa.getRange(2, 1, ILK_ODALAR.length, 4).setValues(ILK_ODALAR.map(([kod, baslik]) => [kod, baslik, '', true]));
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
    for (const baslik of ekBaslik[ad]) {
      if (ekSutun_(sayfa, baslik)) continue;
      const sutun = sayfa.getLastColumn() + 1;
      if (sutun > sayfa.getMaxColumns()) sayfa.insertColumnAfter(sutun - 1);
      sayfa.getRange(1, sutun).setValue(baslik)
        .setBackground('#163f42').setFontColor('#ffffff').setFontWeight('bold');
      sayfa.setColumnWidth(sutun, ad === 'Odalar' || baslik === 'Eğitim içeriği' ? 320 : 160);
      if (baslik === 'Son onay') {
        sayfa.getRange(2, sutun, sayfa.getMaxRows() - 1, 1).setNumberFormat('dd.MM.yyyy HH:mm');
      }
    }
    if (ad !== 'Odalar') kodlariTamamla_(sayfa);
  }
  ayarlariKur_(kitap);
  yeniOdalariAc_(kitap);
  basvurulariTasi_(kitap);
  odalariBirlestir_(kitap);
  ciftleriTasi_(kitap);
  mesajSayfasi_(kitap);
  SpreadsheetApp.flush();
  PropertiesService.getScriptProperties().setProperty('TABLO_SURUMU', TABLO_SURUMU);
}

function kodlariTamamla_(sayfa) {
  const sutun = ekSutun_(sayfa, 'Başvuru kodu');
  const n = sayfa.getLastRow() - 1;
  if (!sutun || n < 1) return;
  const tur = sayfa.getName() === 'Eğitmenler' ? 'E' : 'K';
  const odaKodlari = sayfa.getRange(2, 2, n, 1).getDisplayValues();
  const alan = sayfa.getRange(2, sutun, n, 1);
  alan.setValues(alan.getDisplayValues().map(([kod], i) => [kod || (odaKodlari[i][0] ? yeniKod_(tur) : '')]));
}

function ayarlariKur_(kitap) {
  let ayarlar = kitap.getSheetByName('Ayarlar');
  if (!ayarlar) {
    ayarlar = kitap.insertSheet('Ayarlar');
    ayarlar.getRange(1, 1, 3, 3).setValues([
      ['Ayar', 'Değer', 'Açıklama'],
      ['Son başvuru', new Date(ILK_SON_BASVURU), SON_BASVURU_NOTU],
      ['Onay süresi (saat)', 24, 'Eğitim bağlantısı paylaşılınca katılımcının katılımını onaylaması için verilen süre. Süre dolunca yeri sıradaki yedeğe geçer.']
    ]);
    ayarlar.getRange(1, 1, 1, 3).setBackground('#163f42').setFontColor('#ffffff').setFontWeight('bold');
    ayarlar.getRange(2, 2).setNumberFormat('dd.MM.yyyy HH:mm');
    ayarlar.setColumnWidths(1, 2, 180);
    ayarlar.setColumnWidth(3, 620);
  }
  const adlar = ayarlar.getRange(1, 1, ayarlar.getLastRow(), 1).getDisplayValues().map(r => r[0]);
  for (const [ad, ilk, eskiler, aciklama] of [
    ['Son başvuru', ILK_SON_BASVURU, ESKI_SON_BASVURU, SON_BASVURU_NOTU],
    ['Başvuru başlangıcı', ILK_BASLANGIC, ESKI_BASLANGIC, BASLANGIC_NOTU],
    ['Eğitim tarihi', ILK_EGITIM, [], EGITIM_NOTU]
  ]) {
    if (!adlar.includes(ad)) {
      const no = ayarlar.getLastRow() + 1;
      ayarlar.getRange(no, 1, 1, 3).setValues([[ad, new Date(ilk), aciklama]]);
      ayarlar.getRange(no, 2).setNumberFormat('dd.MM.yyyy HH:mm');
      continue;
    }
    const no = adlar.indexOf(ad) + 1;
    const hucre = ayarlar.getRange(no, 2);
    if (eskiler.some(saat => Date.parse(saat) === zaman_(hucre.getValue()))) hucre.setValue(new Date(ilk));
    ayarlar.getRange(no, 3).setValue(aciklama);
  }
  for (const ad of Object.keys(kutular)) {
    if (adlar.includes(ad)) continue;
    const no = ayarlar.getLastRow() + 1;
    ayarlar.getRange(no, 1, 1, 3).setValues([[ad, false, kutular[ad]]]);
    ayarlar.getRange(no, 2).insertCheckboxes();
  }
}

// Tablo açılınca Ayarlar sekmesindeki kutular eksikse eklenir.
function onOpen(e) {
  ayarlariKur_(e.source);
}

// Yalnızca tabloyu düzenleyebilen kişi bu kutuları işaretleyebilir.
function onEdit(e) {
  const sayfa = e.range.getSheet();
  if (sayfa.getName() !== 'Ayarlar' || e.range.getColumn() !== 2 || e.range.getValue() !== true) return;
  const no = e.range.getRow();
  const ad = sayfa.getRange(no, 1).getValue();
  if (!kutular[ad]) return;
  sayfa.getRange(no, 2).setValue(false);
  const kilit = LockService.getScriptLock();
  let sonuc;
  try {
    if (!kilit.tryLock(10000)) throw Error('KILIT');
    sonuc = ad === SIFIRLA ? basvurulariSifirla_(e.source) : basvurulariGeriGetir_(e.source);
  } catch (hata) {
    sonuc = 'İşlem tamamlanamadı, yeniden deneyin. Hata: ' + hata.message;
  } finally {
    if (kilit.hasLock()) kilit.releaseLock();
  }
  const saat = Utilities.formatDate(new Date(), e.source.getSpreadsheetTimeZone(), 'dd.MM.yyyy HH:mm');
  sayfa.getRange(no, 3).setValue(kutular[ad] + ' Son işlem (' + saat + '): ' + sonuc);
  e.source.toast(sonuc);
}

const yedekAdi_ = (damga, ad) => 'Yedek ' + damga + ' ' + ad;

function basvurulariSifirla_(kitap) {
  const sayfalar = ['Eğitmenler', 'Katılımcılar'].map(ad => sayfa_(kitap, ad));
  const toplam = sayfalar.reduce((t, sayfa) => t + satirlar_(sayfa).filter(r => r[1]).length, 0);
  if (!toplam) return 'Silinecek başvuru yok.';
  const damga = Utilities.formatDate(new Date(), kitap.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH.mm.ss');
  for (const sayfa of sayfalar) {
    const yedek = sayfa.copyTo(kitap).setName(yedekAdi_(damga, sayfa.getName()));
    if (yedek.getLastRow() !== sayfa.getLastRow()) throw Error('Yedek alınamadı, hiçbir başvuru silinmedi.');
  }
  // İki yedek de yazılmadan hiçbir başvuru silinmez.
  SpreadsheetApp.flush();
  PropertiesService.getScriptProperties().setProperty('SON_YEDEK', damga);
  for (const sayfa of sayfalar) {
    if (sayfa.getLastRow() > 1) sayfa.getRange(2, 1, sayfa.getLastRow() - 1, sayfa.getLastColumn()).clearContent();
  }
  SpreadsheetApp.flush();
  return toplam + ' başvuru yedeklendi ve silindi.';
}

function basvurulariGeriGetir_(kitap) {
  const ayarlar = PropertiesService.getScriptProperties();
  const damga = ayarlar.getProperty('SON_YEDEK');
  const ciftler = ['Eğitmenler', 'Katılımcılar']
    .map(ad => [sayfa_(kitap, ad), kitap.getSheetByName(yedekAdi_(damga, ad))]);
  if (!damga || ciftler.some(([, yedek]) => !yedek)) return 'Geri getirilecek yedek yok.';
  let toplam = 0;
  for (const [sayfa, yedek] of ciftler) {
    const n = yedek.getLastRow() - 1;
    if (n < 1) continue;
    toplam += yedek.getRange(2, 2, n, 1).getDisplayValues().filter(r => r[0]).length;
    sayfa.insertRowsBefore(2, n);
    // Yedekten sonra sütun eklenmiş olabilir. Her sütun başlığından bulunur.
    yedek.getRange(1, 1, 1, yedek.getLastColumn()).getDisplayValues()[0].forEach((baslik, i) => {
      const sutun = baslik && ekSutun_(sayfa, baslik);
      if (sutun) yedek.getRange(2, i + 1, n, 1).copyTo(sayfa.getRange(2, sutun, n, 1));
    });
    kodlariTamamla_(sayfa);
  }
  SpreadsheetApp.flush();
  basvurulariTasi_(kitap);
  // Sıfırlamadan sonra yeniden başvuranların ilk başvurusu kalır.
  const tasinan = ciftleriTasi_(kitap);
  SpreadsheetApp.flush();
  ayarlar.deleteProperty('SON_YEDEK');
  return toplam + ' başvuru geri getirildi.'
    + (tasinan ? ' Aynı kişiye ait ' + tasinan + ' fazla başvuru Silinen başvurular sekmesine taşındı.' : '');
}

// Kalkan odaya yapılmış başvuruların oda kodunu kalan odanın koduyla değiştirir. Başka hücreye dokunmaz.
function basvurulariTasi_(kitap) {
  const yeniKod = new Map();
  for (const [kalan, , , kalkanlar] of BIRLESEN) for (const kod of kalkanlar) yeniKod.set(kod, kalan);
  for (const ad of ['Eğitmenler', 'Katılımcılar']) {
    const sayfa = sayfa_(kitap, ad);
    satirlar_(sayfa).forEach((satir, i) => {
      const kod = yeniKod.get(satir[1].trim());
      if (kod) sayfa.getRange(i + 2, 2).setValue(kod);
    });
  }
  // Başvurular taşınmadan hiçbir oda satırı silinmez.
  SpreadsheetApp.flush();
}

function odalariBirlestir_(kitap) {
  const sayfa = sayfa_(kitap, 'Odalar');
  const linkSutunu = ekSutun_(sayfa, 'Eğitim bağlantısı');
  for (const [kalan, eskiAd, yeniAd, kalkanlar] of BIRLESEN) {
    const satirlar = satirlar_(sayfa);
    const yeri = kod => satirlar.findIndex(r => r[0].trim() === kod) + 2;
    const digerleri = kalkanlar.map(yeri).filter(no => no > 1);
    let no = yeri(kalan);
    // Yönetici kalan odayı silmişse kalkan ilk oda onun yerine geçer.
    if (no < 2 && digerleri.length) {
      no = digerleri.shift();
      sayfa.getRange(no, 1, 1, 2).setValues([[kalan, yeniAd]]);
    } else if (no > 1 && satirlar[no - 2][1].trim() === eskiAd) {
      sayfa.getRange(no, 2).setValue(yeniAd);
    }
    for (const diger of digerleri) {
      // Kalan odada takvim veya bağlantı yoksa kalkan odadaki korunur.
      for (const sutun of [3, linkSutunu]) {
        const hucre = sayfa.getRange(no, sutun);
        const deger = sayfa.getRange(diger, sutun);
        if (!hucre.getDisplayValue().trim() && deger.getDisplayValue().trim()) deger.copyTo(hucre);
      }
    }
    for (const diger of digerleri.sort((a, b) => b - a)) satirSil_(sayfa, diger);
  }
}

function yeniOdalariAc_(kitap) {
  const sayfa = sayfa_(kitap, 'Odalar');
  const n = sayfa.getLastRow() - 1;
  const kodlar = n > 0 ? sayfa.getRange(2, 1, n, 1).getDisplayValues().map(r => r[0].trim()) : [];
  const onceki = Number(PropertiesService.getScriptProperties().getProperty('TABLO_SURUMU')) || 0;
  for (const [surum, kod, baslik] of YENI_ODALAR) {
    // Önceki güncellemede açılan odayı yönetici kapatmış olabilir, yeniden açma.
    if (surum <= onceki) continue;
    let sira = kodlar.indexOf(kod);
    if (sira < 0) {
      // Boş satırlardaki onay kutuları da dolu sayılır. Yeni oda son oda kodunun altına yazılır.
      sira = kodlar.map(Boolean).lastIndexOf(true) + 1;
      kodlar[sira] = kod;
    }
    const no = sira + 2;
    if (no > sayfa.getMaxRows()) sayfa.insertRowAfter(no - 1);
    sayfa.getRange(no, 1, 1, 2).setValues([[kod, baslik]]);
    sayfa.getRange(no, 4).insertCheckboxes().setValue(true);
  }
}

function satirSil_(sayfa, no) {
  // Google, başlığın altındaki son satırın silinmesine izin vermez.
  if (sayfa.getMaxRows() === 2) sayfa.insertRowAfter(2);
  sayfa.deleteRow(no);
}

// E-postası farklı olsa da aynı ad ve aynı fotoğrafla başvuran eğitmen aynı kişidir.
function adVeFoto_(ad, foto) {
  return foto ? String(ad).trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr') + foto : '';
}

// Silinecek satırı "Silinen başvurular" sekmesine yazar. Organizatör gerekirse oradan geri alır.
// Kayıtlar {sekme, satir, oda, kaldigiSekme} olarak gelir ve tek seferde yazılır.
function arsivle_(kitap, kayitlar) {
  let arsiv = kitap.getSheetByName('Silinen başvurular');
  if (!arsiv) {
    arsiv = kitap.insertSheet('Silinen başvurular');
    arsiv.appendRow(['Silinme zamanı', 'Silindiği sekme', 'Kaldığı oda', 'Kaldığı sekme', 'Silinen satırın hücreleri']);
    arsiv.getRange(1, 1, 1, 5).setBackground('#163f42').setFontColor('#ffffff').setFontWeight('bold');
  }
  const simdi = new Date();
  const satirlar = kayitlar.map(k => [simdi, k.sekme, k.oda, k.kaldigiSekme].concat(k.satir));
  const genislik = Math.max(...satirlar.map(satir => satir.length));
  for (const satir of satirlar) while (satir.length < genislik) satir.push('');
  const ilk = arsiv.getLastRow() + 1;
  const eksik = ilk + satirlar.length - 1 - arsiv.getMaxRows();
  if (eksik > 0) arsiv.insertRowsAfter(arsiv.getMaxRows(), eksik);
  if (genislik > arsiv.getMaxColumns()) arsiv.insertColumnsAfter(arsiv.getMaxColumns(), genislik - arsiv.getMaxColumns());
  arsiv.getRange(ilk, 1, satirlar.length, genislik).setValues(satirlar);
}

// Google betiği süreyle sınırlar. Yüzlerce satır tek tek değil, sona sıralanıp birlikte silinir.
function satirlariSil_(sayfa, nolar) {
  if (!nolar.length) return;
  const n = sayfa.getLastRow() - 1;
  const sutun = sayfa.getLastColumn() + 1;
  if (sutun > sayfa.getMaxColumns()) sayfa.insertColumnAfter(sutun - 1);
  const silinecek = new Set(nolar);
  const sira = sayfa.getRange(2, sutun, n, 1);
  sira.setValues(Array.from({length: n}, (_, i) => [silinecek.has(i + 2) ? n + i : i]));
  sayfa.getRange(2, 1, n, sutun).sort(sutun);
  sira.clearContent();
  // Google, başlığın altındaki bütün satırların silinmesine izin vermez.
  if (sayfa.getMaxRows() - 1 <= nolar.length) sayfa.insertRowAfter(sayfa.getMaxRows());
  sayfa.deleteRows(2 + n - nolar.length, nolar.length);
}

// Aynı kişinin başvurularından ilkini bırakır. Diğerlerini "Silinen başvurular" sekmesine taşır.
function ciftleriTasi_(kitap) {
  const kayitlar = [];
  for (const [ad, zamanSirasi] of [['Eğitmenler', 6], ['Katılımcılar', 0]]) {
    const sayfa = sayfa_(kitap, ad);
    const n = sayfa.getLastRow() - 1;
    if (n < 1) continue;
    sayfa.getRange(2, 1, n, sayfa.getLastColumn()).getValues().forEach((satir, i) => {
      const posta = String(satir[3]).trim().toLowerCase();
      if (!satir[1] || !posta) return;
      const izler = [posta];
      if (ad === 'Eğitmenler' && satir[7]) izler.push(adVeFoto_(satir[2], satir[7]));
      kayitlar.push({ad, sayfa, no: i + 2, satir, izler, zaman: zaman_(satir[zamanSirasi]) || Infinity});
    });
  }
  // Zamanı okunamayan iki kayıtta fark NaN olur, o zaman tablodaki sıra geçerlidir.
  kayitlar.sort((a, b) => a.zaman - b.zaman || a.no - b.no);
  const ilk = new Map();
  const fazla = [];
  for (const k of kayitlar) {
    k.kalan = k.izler.map(iz => ilk.get(iz)).find(Boolean);
    if (k.kalan) fazla.push(k);
    for (const iz of k.izler) if (!ilk.has(iz)) ilk.set(iz, k.kalan || k);
  }
  if (!fazla.length) return 0;
  arsivle_(kitap, fazla.map(k => ({sekme: k.ad, satir: k.satir, oda: k.kalan.satir[1], kaldigiSekme: k.kalan.ad})));
  // Arşiv yazılmadan hiçbir satır silinmez.
  SpreadsheetApp.flush();
  for (const ad of ['Eğitmenler', 'Katılımcılar']) {
    satirlariSil_(sayfa_(kitap, ad), fazla.filter(k => k.ad === ad).map(k => k.no));
  }
  return fazla.length;
}

function ayar_(kitap, ad) {
  const sayfa = kitap.getSheetByName('Ayarlar');
  const n = sayfa ? sayfa.getLastRow() : 0;
  if (!n) return '';
  const satir = sayfa.getRange(1, 1, n, 2).getValues().find(r => r[0] === ad);
  return satir ? satir[1] : '';
}

// Tarih hücresini milisaniyeye çevirir. Tarih değilse 0 döner.
function zaman_(deger) {
  return Object.prototype.toString.call(deger) === '[object Date]' && !isNaN(deger) ? deger.getTime() : 0;
}

// Tablo, yazılan tarihi metin saydıysa "13.01.2027 23:59" biçimini de okur. Tarih değilse null döner.
function tarih_(deger) {
  if (zaman_(deger)) return deger;
  const [, gun, ay, yil, saat = 0, dakika = 0] =
    /^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})(?:\s+(\d{1,2})[.:](\d{2}))?$/.exec(String(deger).trim()) || [];
  return gun ? new Date(Date.UTC(yil, ay - 1, gun, saat - 3, dakika)) : null;
}

// Son başvuru zamanı. Hücre boşsa veya tarih değilse süre sınırı yoktur.
function sonBasvuru_(kitap) {
  const son = tarih_(ayar_(kitap, 'Son başvuru'));
  if (!son) return null;
  // Saat yazılmadıysa o günün sonunu kabul et.
  const saatsiz = Utilities.formatDate(son, kitap.getSpreadsheetTimeZone(), 'HH:mm') === '00:00';
  return new Date(son.getTime() + (saatsiz ? 86399000 : 0));
}

// Başvuruların başlayacağı zaman. Hücre boşsa veya tarih değilse odalar beklemez.
const baslangic_ = kitap => tarih_(ayar_(kitap, 'Başvuru başlangıcı'));

const GUN = 86400000;
const TURKIYE = 10800000;

// Eğitim günü ve eğitmenin bağlantıyı ekleyebileceği ilk an.
function egitim_(kitap, son) {
  const zaman = tarih_(ayar_(kitap, 'Eğitim tarihi'));
  // Bağlantı, eğitimden önceki gün başlayınca ve başvurular kapandıktan sonra eklenir.
  const oncekiGun = zaman ? Math.floor((zaman.getTime() + TURKIYE) / GUN) * GUN - GUN - TURKIYE : 0;
  return {zaman, baglanti: new Date(Math.max(oncekiGun, son ? son.getTime() : 0))};
}

// "15 Ocak 2027 Cuma 21:00"
function tarihMetni_(tarih) {
  const yerel = new Date(tarih.getTime() + TURKIYE);
  const aylar = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const gunler = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const saat = yerel.toISOString().slice(11, 16);
  return [yerel.getUTCDate(), aylar[yerel.getUTCMonth()], yerel.getUTCFullYear(), gunler[yerel.getUTCDay()]]
    .concat(saat === '00:00' ? [] : saat).join(' ');
}

function onaySaati_(kitap) {
  const saat = Number(ayar_(kitap, 'Onay süresi (saat)'));
  return saat > 0 ? saat : 24;
}

function ekSutun_(sayfa, baslik) {
  return sayfa.getRange(1, 1, 1, sayfa.getLastColumn()).getDisplayValues()[0].indexOf(baslik) + 1;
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

// Odanın başvuruları. Her satıra tablodaki yerini ve ek sütunlarını ekler.
function basvurular_(sayfa, odaKodu) {
  const satirlar = satirlar_(sayfa);
  if (!satirlar.length) return [];
  const sutun = no => sayfa.getRange(2, no, satirlar.length, 1).getValues();
  const kodlar = sutun(ekSutun_(sayfa, 'Başvuru kodu'));
  const liste = satirlar.map((satir, i) => Object.assign(satir, {no: i + 2, kod: String(kodlar[i][0])}))
    .filter(satir => satir[1] === odaKodu);
  if (sayfa.getName() === 'Eğitmenler') {
    const icerikler = sutun(ekSutun_(sayfa, 'Eğitim içeriği'));
    for (const satir of liste) satir.icerik = String(icerikler[satir.no - 2][0]).trim();
    return liste;
  }
  const durumlar = sutun(ekSutun_(sayfa, 'Katılım durumu'));
  const sonlar = sutun(ekSutun_(sayfa, 'Son onay'));
  const zamanlar = sutun(1);
  for (const satir of liste) {
    satir.durum = String(durumlar[satir.no - 2][0]);
    satir.son = zaman_(sonlar[satir.no - 2][0]);
    satir.zaman = zaman_(zamanlar[satir.no - 2][0]) || Infinity;
  }
  // Tablo başka bir sütuna göre sıralansa da başvuru sırası korunur.
  return liste.sort((a, b) => a.zaman - b.zaman || a.no - b.no);
}

function basvuruEkle_(sayfa, satir, ekler) {
  for (const baslik of Object.keys(ekler)) {
    const sutun = ekSutun_(sayfa, baslik);
    while (satir.length < sutun) satir.push('');
    satir[sutun - 1] = ekler[baslik];
  }
  sayfa.appendRow(satir);
}

const yerTutan_ = r => r.durum === BEKLIYOR || r.durum === ONAYLADI;

// Asil ve yedekleri belirler. Bağlantı paylaşıldıysa boş yerlere sıradakileri çağırır.
// Durumu değişen satırları döndürür.
function siralariHesapla_(liste, paylasildi, sure) {
  const simdi = Date.now();
  const degisen = [];
  const degistir = (r, durum, son) => {
    if (r.durum === durum && r.son === son) return;
    Object.assign(r, {durum, son});
    degisen.push(r);
  };
  if (paylasildi) {
    for (const r of liste) {
      if (r.durum === BEKLIYOR && r.son && r.son <= simdi) degistir(r, SURESI_DOLDU, r.son);
    }
  }
  let dolu = liste.filter(yerTutan_).length;
  for (const r of liste) {
    if (yerTutan_(r) || r.durum === KATILMIYOR || r.durum === SURESI_DOLDU) continue;
    if (dolu >= KONTENJAN) {
      degistir(r, YEDEK, 0);
      continue;
    }
    dolu++;
    if (paylasildi) degistir(r, BEKLIYOR, simdi + sure);
    else degistir(r, ASIL, 0);
  }
  return degisen;
}

function durumlariYaz_(sayfa, satirlar) {
  const gruplar = new Map();
  for (const r of satirlar) {
    const anahtar = r.durum + r.son;
    if (!gruplar.has(anahtar)) gruplar.set(anahtar, []);
    gruplar.get(anahtar).push(r);
  }
  const durumSutunu = ekSutun_(sayfa, 'Katılım durumu');
  const sonSutunu = ekSutun_(sayfa, 'Son onay');
  for (const grup of gruplar.values()) {
    const yaz = (sutun, deger) => sayfa.getRangeList(grup.map(r => 'R' + r.no + 'C' + sutun)).setValue(deger);
    yaz(durumSutunu, grup[0].durum);
    yaz(sonSutunu, grup[0].son ? new Date(grup[0].son) : '');
  }
  SpreadsheetApp.flush();
}

// Katılımcıları güncel sıralarıyla döndürür. Yalnızca değişiklik varsa kilit alıp tabloya yazar.
function siraliKatilimcilar_(sayfa, odaKodu, paylasildi, sure, kilitle) {
  let liste = basvurular_(sayfa, odaKodu);
  if (!siralariHesapla_(liste, paylasildi, sure).length) return liste;
  kilitle();
  SpreadsheetApp.flush();
  liste = basvurular_(sayfa, odaKodu);
  const degisen = siralariHesapla_(liste, paylasildi, sure);
  if (degisen.length) durumlariYaz_(sayfa, degisen);
  return liste;
}

// Kartlar için yalnızca oda kodu sütununu oku.
function odayaGore_(sayfa, sutun) {
  const gruplar = new Map();
  const n = sayfa.getLastRow() - 1;
  // Fotoğraf sütunu okunmaz, liste hızlı kalır.
  for (const satir of n > 0 ? sayfa.getRange(2, 1, n, sutun).getDisplayValues() : []) {
    if (!satir[1]) continue;
    if (!gruplar.has(satir[1])) gruplar.set(satir[1], []);
    gruplar.get(satir[1]).push(satir);
  }
  return gruplar;
}

function odalar_(kitap, son, basla, egitim) {
  const sayfa = sayfa_(kitap, 'Odalar');
  const satirlar = satirlar_(sayfa);
  if (!satirlar.length) return [];
  const acik = sayfa.getRange(2, 4, satirlar.length, 1).getValues();
  const sureBitti = Boolean(son) && Date.now() >= son.getTime();
  const bekliyor = Boolean(basla) && Date.now() < basla.getTime();
  const kodlar = new Set();
  const odalar = [];
  satirlar.forEach(([kod, baslik, takvim], i) => {
    if (!kod.trim()) return;
    const id = kod.trim();
    // Aynı kod iki kez yazılırsa ilk satır geçerlidir. Bütün site durmaz.
    if (kodlar.has(id)) return;
    kodlar.add(id);
    const acilabilir = !sureBitti && acik[i][0] === true && Boolean(baslik.trim());
    odalar.push({
      id, no: i + 2, title: baslik.trim(),
      // Takvim sütunu boşsa Ayarlar sekmesindeki eğitim tarihi geçerlidir.
      schedule: takvim.trim() || (egitim.zaman ? tarihMetni_(egitim.zaman) : ''),
      // Başlangıç saatine kadar oda yalnızca eğitmen başvurusu alır.
      open: acilabilir, teacherOnly: acilabilir && bekliyor
    });
  });
  return odalar;
}

// Bağlantı hücresinde adres yerine sayfa adı görünüyorsa hücrenin bağlantısını kullan.
function baglanti_(kitap, oda) {
  const sayfa = kitap.getSheetByName('Odalar');
  const hucre = sayfa.getRange(oda.no, ekSutun_(sayfa, 'Eğitim bağlantısı'));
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

// Eğitmenin anlatacağı konular. Satırlar korunur, formül sayılabilecek başlangıçlar temizlenir.
const ICERIK_HATASI = {error: 'Eğitimde anlatacağınız konuları en az 20, en fazla 600 karakterle yazın.'};
const icerik_ = deger => uzunMetin_(deger, 20, 600);
function uzunMetin_(deger, enAz, enCok) {
  if (typeof deger !== 'string') return '';
  const s = deger.replace(/\r\n?/g, '\n').replace(/[\x00-\x09\x0b-\x1f]/g, ' ')
    .replace(/^[ ]*[-*][ ]+/gm, '• ').replace(/\n{3,}/g, '\n\n').replace(/^[\s=+@'\-]+/, '').trim();
  return s.length < enAz || s.length > enCok ? '' : s;
}

// Odada en çok oylanan eğitmenlerin adları. Eşitlikte hepsi döner, sayılar siteye gönderilmez.
// Az oyda kimin kimi seçtiği anlaşılacağı için üç oydan önce boş döner.
function enCokOylanan_(egitmenler, katilimcilar) {
  const sayilar = egitmenler.map(e => katilimcilar.filter(k => e[0] && k[5] === e[0]).length);
  const toplam = sayilar.reduce((a, b) => a + b, 0);
  if (egitmenler.length < 2 || toplam < 3) return [];
  const enCok = Math.max(...sayilar);
  return egitmenler.filter((e, i) => sayilar[i] === enCok).map(e => e[2]);
}

// Eğitimi, odada en çok tercih edilen eğitmen verir. Eşitlikte önce başvuran seçilir.
// Seçim başvurular kapanınca bir kez yapılır, sonradan silinen başvurular sonucu değiştirmez.
// Seçilen eğitmen başvurusunu silerse sıradaki eğitmen seçilir.
function egitimiVeren_(sayfa, oda, son, egitmenler, katilimcilar) {
  if (oda.open || !egitmenler.length || (son && Date.now() < son.getTime())) return null;
  const ayarlar = PropertiesService.getScriptProperties();
  const damga = (son ? son.getTime() : 0) + ' ';
  const kayitli = ayarlar.getProperty(VEREN + oda.id) || '';
  const onceki = kayitli.startsWith(damga) && egitmenler.find(e => e[0] && e[0] === kayitli.slice(damga.length));
  if (onceki) return onceki;
  const adaylar = egitmenler.filter(e => e[0]).map(e => ({
    e, oy: katilimcilar.filter(k => k[5] === e[0]).length,
    zaman: zaman_(sayfa.getRange(e.no, 7).getValue()) || Infinity
  }));
  if (!adaylar.length) return null;
  // Zamanı okunamayan iki kayıtta fark NaN olur, o zaman tablodaki sıra geçerlidir.
  const {e} = adaylar.sort((a, b) => b.oy - a.oy || a.zaman - b.zaman || a.e.no - b.e.no)[0];
  ayarlar.setProperty(VEREN + oda.id, damga + e[0]);
  return e;
}

// Yapıştırılan metindeki toplantı adresini bulur. Davet metninin tamamı da yapıştırılabilir.
function toplantiAdresi_(deger) {
  const s = typeof deger === 'string' ? deger.slice(0, 3000).trim() : '';
  const [bulunan] = /https:\/\/[^\s"'<>\\]+/i.exec(/^[^\s/:]+\.[^\s:]+$/.test(s) ? 'https://' + s : s) || [''];
  const adres = bulunan.replace(/[.,;:!)\]]+$/, '');
  return adres.length <= 500 && /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+([/?#]|$)/i.test(adres) ? adres : '';
}

// Eğitmen varsa seçim zorunludur. Boş tercih yalnızca henüz eğitmen yokken geçerlidir.
function tercih_(secilen, egitmenler) {
  if (secilen === '' && !egitmenler.length) return ['Tercih yok', ''];
  const secim = egitmenler.find(r => r[0] && r[0] === secilen);
  return secim ? [secim[2], secim[0]] : null;
}

function islem_(istek, kilitle) {
  const ayarlar = PropertiesService.getScriptProperties();
  const kitap = SpreadsheetApp.openById(ayarlar.getProperty('TABLO'));
  if (ayarlar.getProperty('TABLO_SURUMU') !== TABLO_SURUMU) tabloyuGuncelle_(kitap);
  const son = sonBasvuru_(kitap);
  const basla = baslangic_(kitap);
  const egitim = egitim_(kitap, son);
  const odalar = odalar_(kitap, son, basla, egitim);
  if (istek.action === 'room_list') return odaListesi_(kitap, odalar, istek.catalogIds, son, basla, egitim);
  if (istek.action === 'teacher_list') {
    // Yalnızca herkese açık alanları döndür.
    const liste = satirlar_(sayfa_(kitap, 'Eğitmenler')).filter(r => r[1]);
    return {data: liste.map(r => ({rid: r[1], id: r[0], name: r[2], photo: r[7]}))};
  }

  if (['find_application', 'open_application', 'delete_application'].includes(istek.action)) {
    return postaylaKontrol_(kitap, odalar, istek, son, egitim, kilitle);
  }

  if (istek.action === 'send_message') return mesajYaz_(kitap, odalar, istek);

  const oda = odalar.find(o => o.id === istek.rid);
  if (!oda) return {error: 'Bu oda başvurulara kapalı.'};
  if (['my_application', 'update_application', 'cancel_application', 'confirm_attendance', 'share_link', 'move_application'].includes(istek.action)) {
    return basvurum_(kitap, odalar, oda, istek, son, egitim, kilitle);
  }
  if (!oda.open) return {error: 'Bu oda başvurulara kapalı.'};

  const egitmenSayfasi = sayfa_(kitap, 'Eğitmenler');
  const katilimciSayfasi = sayfa_(kitap, 'Katılımcılar');
  const egitmenler = basvurular_(egitmenSayfasi, oda.id);
  const katilimcilar = basvurular_(katilimciSayfasi, oda.id);
  if (istek.action === 'room_detail') {
    // Yalnızca herkese açık alanları döndür.
    const teachers = egitmenler.map(r => ({id: r[0], name: r[2], course: r[4], photo: r[7], content: r.icerik}));
    // Katılımcı adları gizlidir. Site bu listeden yalnızca kişi sayısını okur.
    const names = katilimcilar.map(() => '');
    return {data: {teachers, names}};
  }
  if (istek.action !== 'apply_room') return {error: 'Geçersiz işlem.'};

  const egitmenMi = istek.choice === null;
  if (!egitmenMi && oda.teacherOnly) return {error: 'Katılımcı başvuruları henüz başlamadı. Başlangıç: '
    + Utilities.formatDate(basla, kitap.getSpreadsheetTimeZone(), 'dd.MM.yyyy HH:mm')};
  const tur = egitmenMi ? 'E' : 'K';
  let kod = kod_(istek.code);
  if (kod[0] !== tur) kod = yeniKod_(tur);
  const liste = egitmenMi ? egitmenler : katilimcilar;
  // Yanıtı yolda kaybolan başvuru yeniden gönderilirse ikinci kayıt açma.
  if (liste.some(r => r.kod === kod)) return {data: {code: kod}};
  // Kişi hangi tarihli aydınlatma metnini onayladıysa tabloya o yazılır.
  if (typeof istek.consent !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(istek.consent)) {
    return {error: 'Onay kutuları eksik. Sayfayı yenileyip kutuları işaretleyerek yeniden başvurun.'};
  }
  const onay = 'Onayladı, metin tarihi ' + istek.consent.split('-').reverse().join('.');
  const kisi = kisi_(kitap, istek);
  if (kisi.error) return kisi;
  if (egitmenMi) {
    const ders = metin_(istek.course_name, 120);
    const resim = istek.picture;
    if (!ders || typeof resim !== 'string' || resim.length > 32000 ||
        !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(resim)) {
      return {error: 'Eğitim başlığını ve profil fotoğrafını kontrol edin.'};
    }
    const icerik = icerik_(istek.content);
    if (!icerik) return ICERIK_HATASI;
    const sayim = '=COUNTIF(\'Katılımcılar\'!F:F;INDIRECT("A"&ROW()))';
    basvuruEkle_(egitmenSayfasi, [Utilities.getUuid(), oda.id, kisi.ad, kisi.posta, ders, sayim, new Date(), resim],
      {'Başvuru kodu': kod, 'Eğitim içeriği': icerik, 'Veri onayı': onay});
  } else {
    const tercih = tercih_(istek.choice, egitmenler);
    if (!tercih) return {code: 'CHOOSE_TEACHER', error: 'Bu odadan bir eğitmen seçin.'};
    // doPost bu sayımı ve kaydı aynı kilit altında tutar.
    const dolu = katilimcilar.filter(r => r.durum !== KATILMIYOR && r.durum !== SURESI_DOLDU).length;
    basvuruEkle_(katilimciSayfasi, [new Date(), oda.id, kisi.ad, kisi.posta].concat(tercih),
      {'Başvuru kodu': kod, 'Katılım durumu': dolu < KONTENJAN ? ASIL : YEDEK, 'Veri onayı': onay});
  }
  SpreadsheetApp.flush();
  return {data: {code: kod}};
}

// Siteden organizatöre yazılan mesajlar. Yalnızca bu tabloyu açabilen kişi görür, siteye hiçbiri gönderilmez.
const MESAJ_BASLIKLARI = ['Zaman', 'Ad soyad', 'E-posta', 'Eğitim', 'Mesaj', 'Yanıtlandı', 'Veri onayı'];
function mesajSayfasi_(kitap) {
  let sayfa = kitap.getSheetByName('Mesajlar');
  if (sayfa) return sayfa;
  sayfa = kitap.insertSheet('Mesajlar');
  sayfa.appendRow(MESAJ_BASLIKLARI);
  sayfa.setFrozenRows(1);
  sayfa.getRange(1, 1, 1, MESAJ_BASLIKLARI.length).setBackground('#163f42').setFontColor('#ffffff').setFontWeight('bold');
  sayfa.setColumnWidths(1, MESAJ_BASLIKLARI.length, 180);
  sayfa.setColumnWidth(5, 520);
  return sayfa;
}

function mesajYaz_(kitap, odalar, istek) {
  const ad = metin_(istek.person, 90);
  const posta = metin_(istek.mail, 254).toLowerCase();
  if (ad.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(posta)) return {error: 'Adınızı ve e-posta adresinizi kontrol edin.'};
  const mesaj = uzunMetin_(istek.text, 10, 1000);
  if (!mesaj) return {error: 'Mesajınızı en az 10, en fazla 1000 karakterle yazın.'};
  if (typeof istek.consent !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(istek.consent)) {
    return {error: 'Onay kutusu eksik. Sayfayı yenileyip yeniden deneyin.'};
  }
  const oda = odalar.find(o => o.id === istek.rid);
  const sayfa = mesajSayfasi_(kitap);
  const n = sayfa.getLastRow() - 1;
  const simdi = Date.now();
  const son = (n > 0 ? sayfa.getRange(2, 1, n, 5).getValues() : []).filter(r => simdi - zaman_(r[0]) < GUN);
  const kendi = son.filter(r => r[2] === posta);
  // Yanıtı yolda kaybolan mesaj yeniden gönderilirse ikinci kez yazma.
  if (kendi.some(r => r[4] === mesaj)) return {data: {sent: true}};
  if (kendi.length >= 5) return {error: 'Bugün 5 mesaj gönderdiniz. Yeni mesajınızı yarın yazabilirsiniz.'};
  // Tablo, kötü niyetli toplu gönderimlerle dolmasın.
  if (son.length >= 500) return {error: 'Bugün çok fazla mesaj geldi. Lütfen yarın yeniden deneyin.'};
  sayfa.appendRow([new Date(), ad, posta, oda ? oda.title : 'Genel', mesaj, false,
    'Onayladı, metin tarihi ' + istek.consent.split('-').reverse().join('.')]);
  sayfa.getRange(sayfa.getLastRow(), 6).insertCheckboxes();
  SpreadsheetApp.flush();
  return {data: {sent: true}};
}

// "AYŞE NUR ÖRNEK" ile "ayse örnek" aynı kişidir. İlk ad ile soyadı, büyük harf ve Türkçe harf farkına bakmadan karşılaştırır.
function ayniAd_(yazilan, kayitli) {
  const sade = ad => {
    const parcalar = String(ad).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i')
      .split(/[^\p{L}]+/u).filter(Boolean);
    return parcalar.length ? parcalar[0] + ' ' + parcalar[parcalar.length - 1] : '';
  };
  return Boolean(sade(kayitli)) && sade(yazilan) === sade(kayitli);
}

// Kişi kayıtlı e-postasıyla hangi odaya başvurduğunu görür ve başvurusunu siler.
// Kodunu kaybeden katılımcı, adını da doğru yazarsa başvurusunu yeniden açar.
function postaylaKontrol_(kitap, odalar, istek, son, egitim, kilitle) {
  const posta = metin_(istek.mail, 254).toLowerCase();
  for (const sekme of posta ? ['Eğitmenler', 'Katılımcılar'] : []) {
    const sayfa = sayfa_(kitap, sekme);
    const satirlar = satirlar_(sayfa);
    for (let i = 0; i < satirlar.length; i++) {
      const oda = satirlar[i][1];
      if (satirlar[i][3].trim().toLowerCase() !== posta) continue;
      const bilgi = odalar.find(o => o.id === oda);
      if (!bilgi) continue;
      const role = sekme === 'Eğitmenler' ? 'teacher' : 'member';
      if (istek.action === 'find_application') return {data: {rid: oda, title: bilgi.title, role}};
      if (istek.action === 'open_application') {
        // Eğitmenlerin adı sitede herkese açıktır. Bağlantıyı başkası ekleyemesin diye onlar yalnızca kodla girer.
        if (role === 'teacher') return {error: 'Eğitmen başvurusu yalnızca başvuru koduyla açılır. Kodunuzu kaybettiyseniz organizatöre yazın.'};
        if (!ayniAd_(istek.person, satirlar[i][2])) return {error: 'Ad soyad başvurudakiyle aynı değil. Başvururken yazdığınız gibi yazın.'};
        return {data: {rid: oda, code: kod_(sayfa.getRange(i + 2, ekSutun_(sayfa, 'Başvuru kodu')).getDisplayValue())}};
      }
      // Kişi ekranda hangi başvuruyu gördüyse yalnızca o silinir.
      if (oda !== istek.rid || role !== istek.role) continue;
      const kodHucresi = sayfa.getRange(i + 2, ekSutun_(sayfa, 'Başvuru kodu'));
      const kod = kod_(kodHucresi.getDisplayValue()) || yeniKod_(role === 'teacher' ? 'E' : 'K');
      kodHucresi.setValue(kod);
      const satir = sayfa.getRange(i + 2, 1, 1, sayfa.getLastColumn()).getValues()[0];
      arsivle_(kitap, [{sekme, satir, oda: 'Kendisi sildi', kaldigiSekme: ''}]);
      SpreadsheetApp.flush();
      return basvurum_(kitap, odalar, bilgi, {action: 'cancel_application', code: kod}, son, egitim, kilitle);
    }
  }
  return {code: 'NOT_FOUND', error: 'Bu e-postayla bir başvuru bulunamadı. Başvururken başka bir e-posta yazmış olabilirsiniz.'};
}

// Başvuru koduyla yapılan işlemler: görüntüleme, düzenleme, iptal, katılım onayı ve eğitmenin bağlantı eklemesi.
function basvurum_(kitap, odalar, oda, istek, son, egitim, kilitle) {
  const bulunamadi = {code: 'NOT_FOUND', error: 'Bu odada bu kodla bir başvuru bulunamadı.'};
  const kod = kod_(istek.code);
  if (!kod) return bulunamadi;
  let link = oda.open ? '' : baglanti_(kitap, oda);
  // Onay süresi eğitim saatinde biter. Bağlantı son anda eklendiyse yine en az iki saat verilir.
  const kalan = egitim.zaman ? egitim.zaman.getTime() - Date.now() : 0;
  const saat = 3600000;
  const sure = kalan > 0 ? Math.min(onaySaati_(kitap) * saat, Math.max(kalan, 2 * saat)) : onaySaati_(kitap) * saat;
  const sayfa = sayfa_(kitap, 'Katılımcılar');
  const sirali = () => siraliKatilimcilar_(sayfa, oda.id, Boolean(link), sure, kilitle);
  const egitmenSayfasi = sayfa_(kitap, 'Eğitmenler');
  const egitmenler = basvurular_(egitmenSayfasi, oda.id);
  let katilimcilar = sirali();
  let kayit = katilimcilar.find(r => r.kod === kod);
  const egitmen = kayit ? null : egitmenler.find(r => r.kod === kod);
  if (!kayit && !egitmen) return bulunamadi;
  const veren = egitimiVeren_(egitmenSayfasi, oda, son, egitmenler, katilimcilar);
  const ortak = {
    code: kod, open: oda.open, schedule: oda.schedule,
    // Başvurular kapanınca eğitimi kimin vereceği odadaki herkese gösterilir.
    leader: veren ? veren[2] : '', linkFrom: egitim.baglanti.getTime() ? egitim.baglanti.toISOString() : null,
    memberCount: katilimcilar.length, teacherCount: egitmenler.length
  };
  if (egitmen) {
    if (istek.action === 'update_application') {
      // Eğitmen yalnızca eğitim içeriğini değiştirebilir.
      if (!oda.open) return {code: 'CLOSED', error: 'Başvurular kapandığı için değişiklik yapılamaz.'};
      const icerik = icerik_(istek.content);
      if (!icerik) return ICERIK_HATASI;
      egitmenSayfasi.getRange(egitmen.no, ekSutun_(egitmenSayfasi, 'Eğitim içeriği')).setValue(icerik);
      SpreadsheetApp.flush();
      egitmen.icerik = icerik;
    } else if (istek.action === 'cancel_application') {
      // Onu seçen katılımcılar odada kalır ve yeniden eğitmen seçebilir.
      satirSil_(egitmenSayfasi, egitmen.no);
      SpreadsheetApp.flush();
      return {data: {open: oda.open, memberCount: katilimcilar.length, teacherCount: egitmenler.length - 1}};
    } else if (istek.action === 'share_link') {
      if (veren !== egitmen) {
        return {error: veren ? 'Eğitim bağlantısını yalnızca bu odada en çok tercih edilen eğitmen ekleyebilir.'
          : 'Eğitim bağlantısı başvurular kapandıktan sonra eklenir.'};
      }
      if (Date.now() < egitim.baglanti.getTime()) return {error: 'Eğitim bağlantısı eğitimden bir gün önce eklenir.'};
      const adres = toplantiAdresi_(istek.link);
      if (!adres) return {error: 'Bağlantıyı kontrol edin. Toplantı adresi https:// ile başlamalı.'};
      const odaSayfasi = sayfa_(kitap, 'Odalar');
      odaSayfasi.getRange(oda.no, ekSutun_(odaSayfasi, 'Eğitim bağlantısı')).setValue(adres);
      SpreadsheetApp.flush();
      link = adres;
      // Katılımcıların onay süresi bağlantı eklenince başlar.
      katilimcilar = sirali();
    } else if (istek.action !== 'my_application') {
      return {error: 'Geçersiz işlem.'};
    }
    return {data: {
      ...ortak, role: 'teacher', name: egitmen[2], mail: egitmen[3],
      choice: null, teacherName: '', content: egitmen.icerik, link, canCancel: true,
      isLeader: veren === egitmen, canShareLink: veren === egitmen && Date.now() >= egitim.baglanti.getTime()
    }};
  }

  if (istek.action === 'share_link') return {error: 'Geçersiz işlem.'};
  if (istek.action === 'move_application') {
    // Bütün eğitimler aynı saatte olduğu için kişi iki odada birden kalmaz. Satır silinmeden yeni odaya taşınır.
    if (kayit.durum !== YEDEK && egitmenler.length) {
      return {code: 'NOT_RESERVE', error: 'Asil listede yeriniz var. Başka bir eğitime yalnızca yedek listedekiler geçebilir.'};
    }
    const hedef = odalar.find(o => o.id === istek.to && o.id !== oda.id);
    if (!hedef || !oda.open || !hedef.open || hedef.teacherOnly) return {code: 'CLOSED', error: 'Bu eğitim başvurulara kapalı.'};
    const dolu = basvurular_(sayfa, hedef.id).filter(r => r.durum !== KATILMIYOR && r.durum !== SURESI_DOLDU).length;
    if (dolu >= KONTENJAN) return {code: 'NO_SEAT', error: 'Bu eğitimde yer kalmadı. Başvurunuz ve sıranız değişmedi.'};
    sayfa.getRange(kayit.no, 1, 1, 6).setValues([[new Date(), hedef.id, kayit[2], kayit[3], 'Tercih yok', '']]);
    durumlariYaz_(sayfa, [Object.assign(kayit, {durum: ASIL, son: 0})]);
    SpreadsheetApp.flush();
    return {data: {rid: hedef.id, code: kod, memberCount: sirali().length}};
  }
  if (istek.action === 'cancel_application') {
    satirSil_(sayfa, kayit.no);
    SpreadsheetApp.flush();
    // Boşalan yere sıradaki yedeği hemen al.
    return {data: {open: oda.open, memberCount: sirali().length, teacherCount: egitmenler.length}};
  }
  if (istek.action === 'update_application') {
    if (!oda.open) return {code: 'CLOSED', error: 'Başvurular kapandığı için değişiklik yapılamaz.'};
    const kisi = kisi_(kitap, istek, kayit[3].trim().toLowerCase());
    if (kisi.error) return kisi;
    const tercih = tercih_(istek.choice, egitmenler);
    if (!tercih) return {code: 'CHOOSE_TEACHER', error: 'Bu odadan bir eğitmen seçin.'};
    const yeni = [kisi.ad, kisi.posta].concat(tercih);
    sayfa.getRange(kayit.no, 3, 1, 4).setValues([yeni]);
    SpreadsheetApp.flush();
    yeni.forEach((deger, i) => kayit[i + 2] = deger);
  }
  const bosYerVar = () => katilimcilar.filter(yerTutan_).length < KONTENJAN;
  // Süresi dolan veya vazgeçen kişi, bekleyen yedek yoksa boş yere dönebilir.
  const onaylayabilir = () => Boolean(link) && (kayit.durum === BEKLIYOR ||
    ((kayit.durum === SURESI_DOLDU || kayit.durum === KATILMIYOR) && bosYerVar()));
  if (istek.action === 'confirm_attendance') {
    if (!link) return {error: 'Eğitim bağlantısı henüz paylaşılmadı.'};
    if (istek.attending === true && kayit.durum !== ONAYLADI) {
      if (!onaylayabilir()) {
        return {code: 'NO_SEAT', error: kayit.durum === YEDEK
          ? 'Sıranız henüz gelmedi.' : 'Onay süreniz dolduğu için yeriniz yedek katılımcıya geçti.'};
      }
      kayit.durum = ONAYLADI;
      durumlariYaz_(sayfa, [kayit]);
    } else if (istek.attending === false && kayit.durum !== KATILMIYOR) {
      kayit.durum = KATILMIYOR;
      durumlariYaz_(sayfa, [kayit]);
      // Boşalan yere sıradaki yedeği hemen çağır.
      katilimcilar = sirali();
      kayit = katilimcilar.find(r => r.kod === kod);
    }
  }
  const durumlar = {
    [ASIL]: 'main', [YEDEK]: 'reserve', [BEKLIYOR]: 'called',
    [ONAYLADI]: 'confirmed', [KATILMIYOR]: 'declined', [SURESI_DOLDU]: 'expired'
  };
  // Seçtiği eğitmen artık odada değilse yeniden seçebilsin.
  const secili = egitmenler.some(r => r[0] && r[0] === kayit[5]);
  // Bağlantı yalnızca başvurular kapandıktan sonra ve katılımını onaylayanlara verilir.
  return {data: {
    ...ortak, role: 'member', name: kayit[2], mail: kayit[3],
    choice: secili ? kayit[5] : '', teacherName: secili ? kayit[4] : '',
    teacherLeft: Boolean(kayit[5]) && !secili,
    topTeachers: enCokOylanan_(egitmenler, katilimcilar),
    status: durumlar[kayit.durum],
    reserveRank: katilimcilar.filter(r => r.durum === YEDEK).indexOf(kayit) + 1,
    confirmBy: kayit.durum === BEKLIYOR && kayit.son ? new Date(kayit.son).toISOString() : null,
    canConfirm: onaylayabilir(), linkShared: Boolean(link),
    link: kayit.durum === ONAYLADI ? link : ''
  }};
}

function odaListesi_(kitap, odalar, katalog, son, basla, egitim) {
  const katilim = odayaGore_(sayfa_(kitap, 'Katılımcılar'), 6);
  const egitmenOdalari = odayaGore_(sayfa_(kitap, 'Eğitmenler'), 3);
  // Başvuru almış odalar kapandıktan sonra da adı ve tarihiyle listelenir.
  const liste = odalar.filter(o => o.open || katilim.has(o.id) || egitmenOdalari.has(o.id))
    .map(o => ({id: o.id, title: o.title || undefined, schedule: o.schedule, open: o.open, teacherOnly: o.teacherOnly}));
  // Kapalı katalog odaları için yalnızca toplamları göster.
  if (Array.isArray(katalog)) {
    const listelenen = new Set(liste.map(o => o.id));
    for (const id of new Set(katalog)) {
      if (typeof id === 'string' && !listelenen.has(id)) liste.push({id, open: false});
    }
  }
  const confirmHours = onaySaati_(kitap);
  const ozellikler = PropertiesService.getScriptProperties().getProperties();
  const yedek = ozellikler.SON_YEDEK;
  // Başvurular kapanınca eğitimi verecek eğitmen kesinleşir. Sonradan silinen başvurular listeyi değiştirmez.
  const oylanan = oda => {
    const egitmenler = egitmenOdalari.get(oda.id) || [];
    const enCok = enCokOylanan_(egitmenler, katilim.get(oda.id) || []);
    const damga = (son ? son.getTime() : 0) + ' ';
    const kayitli = ozellikler[VEREN + oda.id] || '';
    const veren = enCok.length && !oda.open && kayitli.startsWith(damga)
      && egitmenler.find(e => e[0] === kayitli.slice(damga.length));
    return veren ? [veren[2]] : enCok;
  };
  // Site, sıfırlama duyurusunu bu tarihle gösterir. Başvurular geri getirilince duyuru kalkar.
  const restartedAt = yedek ? yedek.slice(0, 10) : null;
  return {data: liste.map(oda => ({
    ...oda,
    teacherOptional: true, // Site, eğitmensiz odada katılımcı başvurusunu buna göre açar.
    hasCodes: true, // Site, başvuru kodunu, düzenlemeyi ve toplu eğitmen listesini buna göre kullanır.
    waitlist: true, // Site, 100 kişiden sonra yedek başvuru almayı buna göre açar.
    teacherContent: true, // Site, eğitmenden eğitim içeriğini buna göre ister.
    checkByMail: true, // Site, e-postayla başvuru kontrolünü buna göre gösterir.
    messages: true, // Site, organizatöre mesaj yazma bölümünü buna göre gösterir.
    move: true, // Yedekteki veya eğitmensiz odadaki katılımcı, yeri olan başka bir eğitime geçebilir.
    openByMail: true, // Site, kodunu kaybeden katılımcıya başvurusunu e-posta ve adıyla açtırır.
    confirmHours,
    restartedAt,
    opensAt: basla ? basla.toISOString() : null,
    deadline: son ? son.toISOString() : null,
    trainingAt: egitim.zaman ? egitim.zaman.toISOString() : null,
    linkFrom: egitim.baglanti.getTime() ? egitim.baglanti.toISOString() : null, // Site, eğitmenin bağlantı eklemesini buna göre anlatır.
    memberCount: (katilim.get(oda.id) || []).length,
    teacherCount: (egitmenOdalari.get(oda.id) || []).length,
    topTeachers: oylanan(oda)
  }))};
}

// Bütün eğitimler aynı saatte yapılır. Bu yüzden bir kişi, rolü ne olursa olsun tek başvuru yapabilir.
function kisi_(kitap, istek, mevcutPosta) {
  const ad = metin_(istek.person, 90);
  const posta = metin_(istek.mail, 254).toLowerCase();
  if (ad.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(posta)) {
    return {error: 'Adınızı ve e-posta adresinizi kontrol edin.'};
  }
  if (posta === mevcutPosta) return {ad, posta};
  const iz = adVeFoto_(ad, istek.picture);
  const kayitli = sayfaAdi => satirlar_(sayfa_(kitap, sayfaAdi))
    .some(r => r[1] && (r[3].trim().toLowerCase() === posta || (iz && adVeFoto_(r[2], r[7]) === iz)));
  const egitmen = kayitli('Eğitmenler');
  if (egitmen || kayitli('Katılımcılar')) {
    return {code: 'DUPLICATE', error: 'Bu e-posta adresiyle ' + (egitmen ? 'veya aynı ad ve fotoğrafla zaten bir eğitmen' : 'zaten bir katılımcı') +
      ' başvurusu var. Bir kişi yalnızca bir odaya, eğitmen veya katılımcı olarak başvurabilir. ' +
      'Odanızı değiştirmek için önce o başvuruyu silin.' +
      (egitmen ? '' : ' Yedek listedeyseniz silmeden, o başvurunuzu açıp yeri olan başka bir eğitime geçebilirsiniz.')};
  }
  return {ad, posta};
}

function yanit_(sonuc) {
  return ContentService.createTextOutput(JSON.stringify(sonuc))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const kilit = LockService.getScriptLock();
  const kilitle = () => {
    if (!kilit.hasLock() && !kilit.tryLock(10000)) throw Error('KILIT');
  };
  try {
    if (e.postData.contents.length > 35000) return yanit_({error: 'Başvuru çok büyük.'});
    const istek = JSON.parse(e.postData.contents);
    const surum = PropertiesService.getScriptProperties().getProperty('TABLO_SURUMU');
    if (['apply_room', 'update_application', 'cancel_application', 'delete_application', 'confirm_attendance', 'share_link', 'send_message', 'move_application'].includes(istek.action) || surum !== TABLO_SURUMU) {
      kilitle();
    }
    return yanit_(islem_(istek, kilitle));
  } catch (hata) {
    return yanit_({error: hata.message === 'KILIT' ? 'Sistem meşgul. Lütfen tekrar deneyin.'
      : 'İşlem tamamlanamadı. Lütfen daha sonra tekrar deneyin.'});
  } finally {
    if (kilit.hasLock()) kilit.releaseLock();
  }
}
