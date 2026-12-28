# Ortak Teknoloji Eğitim Odaları
GitHub Pages, main dalının kökünden docs/ klasörüne yönlendirir.

## Katılım belgesi

Her katılımcı, başvurduğu odadan kendi katılım belgesini PDF veya resim olarak indirir. Belgeyi docs/belge.js kişinin tarayıcısında çizer. Eğitmenin adı, başvurular kapanıp eğitmen kesinleşince belgeye eklenir.

## Sitenin başka bir adreste yayınlanması

`yukleme/` klasöründeki index.html ve aydinlatma.html, sitenin güncel halini GitHub Pages'ten açar. main dalına gönderilen değişiklik bu adreslerde de kendiliğinden görünür, yeniden dosya yüklemek gerekmez. Yükleme paketi bu iki dosyadan, docs/ klasöründeki dosyalardan ve GitHub'a ulaşılamazsa açılan yedek kopyalardan oluşur: docs/index.html paketin içinde yedek.html, docs/aydinlatma.html ise yedek-aydinlatma.html adını alır.

## Google E-Tablolar ile başvuruları açma

1. Özel e-tabloda Uzantılar → Apps Komut Dosyası menüsünü açın. [Kurulum sayfasındaki adımları izleyin](https://gencbeyinlernet.github.io/ortaktoplanti/docs/kurulum.html).
2. Dağıtımın /exec ile biten adresini docs/config.js içindeki scriptUrl alanına yazıp main dalına gönderin. Bağlantı ve açık oda yokken başvurular kapalıdır.
3. [Oda listesini kopyalayın](https://gencbeyinlernet.github.io/ortaktoplanti/docs/odalar.html) ve Odalar sekmesinde örneklerden sonraki ilk boş satıra bir kez yapıştırın. Katalogdaki odalar her zaman görüntülenir. Açık kutusunu işaretlediğinizde başvurular etkinleşir. Yeni ders için benzersiz bir oda kodu ve başlık girin. Kullanılmış kodları değiştirmeyin. Takvim ve Açık sütunları sitede duyuru ve kayıt durumunu belirler.
4. Ayarlar sekmesindeki Son başvuru tarihinde odalar kapanır ve en çok tercih edilen eğitmen kesinleşir. O eğitmen, Eğitim tarihi satırındaki günden bir gün önce bağlantıyı siteden ekler. İsterseniz odayı Açık kutusundan kendiniz kapatıp Eğitim bağlantısı sütununa adresi siz yazabilirsiniz. Bağlantıyı yalnızca o odaya başvuranlar, başvuru kodlarıyla ve oda kapalıyken görür.
5. Eğitmenler sekmesinde tercih sayılarını görebilirsiniz. Yedek almak için Dosya → İndir → Microsoft Excel (.xlsx) seçin. E-tabloyu ve indirilen dosyayı gizli tutun.

## Alternatif Supabase kurulumu
1. Supabase projesinde database.sql dosyasını SQL Editor ile bir kez çalıştırın. education şemasını API'ye açmayın.
2. Her kesinleşen ders için SQL Editor içinde örneğin `insert into education.rooms(title) values ('Ders başlığı');` çalıştırın.
3. docs/config.js içinde projenin HTTPS URL'sini (sonunda / olmadan) ve publishable anahtarını girin. Service role anahtarını kullanmayın. Değişikliği main dalına gönderin.
4. Organizatör sıralamayı SQL Editor içinde `select * from education.organizer_votes order by room,votes desc;` ile görür. Katılımcılara ulaşmak için education.members tablosunu kullanabilir. Tarih ve seçilen eğitmeni duyurmak için education.rooms.schedule alanını günceller.
