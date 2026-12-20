# Ortak Teknoloji Eğitim Odaları
GitHub Pages kaynağı: main dalı, /docs. Önizleme: python3 -m http.server 3000 --directory docs
## Gerçek başvuruları açma
1. Supabase projesinde database.sql dosyasını SQL Editor ile bir kez çalıştırın. education şemasını API'ye açmayın.
2. Her kesinleşen ders için SQL Editor içinde örneğin `insert into education.rooms(title) values ('Ders başlığı');` çalıştırın.
3. docs/config.js içinde projenin HTTPS URL'sini (sonunda / olmadan) ve publishable anahtarını girin. Service role anahtarını kullanmayın. Değişikliği main dalına gönderin.
4. Organizatör sıralamayı SQL Editor içinde `select * from education.organizer_votes order by room,votes desc;` ile görür. Katılımcılara ulaşmak için education.members tablosunu kullanabilir. Tarih ve seçilen eğitmeni duyurmak için education.rooms.schedule alanını günceller.
