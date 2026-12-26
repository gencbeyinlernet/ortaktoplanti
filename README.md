# Ortak Teknoloji Eğitim Odaları
GitHub Pages, main dalının kökünden docs/ klasörüne yönlendirir.

## Google E-Tablolar ile başvuruları açma

1. Özel e-tabloda Uzantılar → Apps Komut Dosyası menüsünü açın. [Kurulum sayfasındaki adımları izleyin](https://gencbeyinlernet.github.io/ortaktoplanti/docs/kurulum.html).
2. Dağıtımın /exec ile biten adresini docs/config.js içindeki scriptUrl alanına yazıp main dalına gönderin. Bağlantı ve açık oda yokken başvurular kapalıdır.
3. [Oda listesini kopyalayın](https://gencbeyinlernet.github.io/ortaktoplanti/docs/odalar.html) ve Odalar sekmesinde örneklerden sonraki ilk boş satıra bir kez yapıştırın. Katalogdaki odalar her zaman görüntülenir. Açık kutusunu işaretlediğinizde başvurular etkinleşir. Yeni ders için benzersiz bir oda kodu ve başlık girin. Kullanılmış kodları değiştirmeyin. Takvim ve Açık sütunları sitede duyuru ve kayıt durumunu belirler.
4. Kontenjan dolunca odanın Açık kutusundaki işareti kaldırın ve Eğitim bağlantısı sütununa toplantı adresini yazın. Bağlantıyı yalnızca o odaya başvuranlar, başvuru kodlarıyla ve oda kapalıyken görür.
5. Eğitmenler sekmesinde tercih sayılarını görebilirsiniz. Yedek almak için Dosya → İndir → Microsoft Excel (.xlsx) seçin. E-tabloyu ve indirilen dosyayı gizli tutun.

## Alternatif Supabase kurulumu
1. Supabase projesinde database.sql dosyasını SQL Editor ile bir kez çalıştırın. education şemasını API'ye açmayın.
2. Her kesinleşen ders için SQL Editor içinde örneğin `insert into education.rooms(title) values ('Ders başlığı');` çalıştırın.
3. docs/config.js içinde projenin HTTPS URL'sini (sonunda / olmadan) ve publishable anahtarını girin. Service role anahtarını kullanmayın. Değişikliği main dalına gönderin.
4. Organizatör sıralamayı SQL Editor içinde `select * from education.organizer_votes order by room,votes desc;` ile görür. Katılımcılara ulaşmak için education.members tablosunu kullanabilir. Tarih ve seçilen eğitmeni duyurmak için education.rooms.schedule alanını günceller.
