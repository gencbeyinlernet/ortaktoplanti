// Oda kodları, başlık veya takvim düzenlendiğinde de aynı kalır.
const catalog = [
  {
    id: "ot-etik", category: "Teknoloji", art: 0,
    title: "Teknoloji Çağında Etik ve Güvenlik",
    description: "Bir uygulamanın istediği izinleri inceleyin. Gizlilik, dijital ayak izi ve telif hakkı üzerine günlük hayattan örnekleri tartışın."
  },
  {
    id: "ot-devops", category: "Yazılım", art: 1,
    title: "DevOps",
    description: "Bir kod değişikliğinin testten geçip yayına ulaşana kadar izlediği yolu keşfedin. Basit bir sürekli entegrasyon akışı kurun."
  },
  {
    id: "ot-bulut", category: "Teknoloji", art: 2,
    title: "Bulut Teknolojileri",
    description: "Bir proje için depolama, işlem gücü ve erişim seçeneklerini karşılaştırın. Bulut hizmetlerini seçerken maliyeti ve güvenliği değerlendirin."
  },
  {
    id: "ot-mobil", category: "Yazılım", art: 3,
    title: "Mobil Uygulama Geliştirme Atölyesi",
    description: "Bir uygulama fikrini ekranlara bölün. Ekranlar arası geçişleri ve kullanıcı etkileşimlerini çalışan bir prototipte deneyin."
  },
  {
    id: "ot-makine", category: "Veri Bilimi", art: 4,
    title: "Makine Öğrenmesi Uygulamaları",
    description: "Örnek bir veri kümesini hazırlayın, bir sınıflandırma modeli eğitin ve modelin hangi örneklerde yanıldığını inceleyin."
  },
  {
    id: "ot-temel", category: "Yapay Zekâ", art: 5,
    title: "Yapay Zekâ Araçları Temel Seviye Eğitimi",
    description: "Günlük bir görevi farklı yapay zekâ araçlarıyla deneyin. Üretilen metinleri ve görselleri doğruluk ve amaca uygunluk açısından karşılaştırın."
  },
  {
    id: "ot-ajan", category: "Yapay Zekâ", art: 6,
    title: "Yapay Zekâ Ajanları ile Otomasyon Oluşturma",
    description: "Tekrarlanan bir işi adımlara ayırın. Bir ajanın bilgi topladığı, taslak hazırladığı ve sizden onay aldığı bir akış tasarlayın."
  },
  {
    id: "ot-icerik", category: "Eğitim", art: 7,
    title: "Yapay Zekâ ile Ders İçeriği Hazırlama",
    description: "Bir öğrenme hedefinden yola çıkarak konu anlatımı, örnek soru ve sınıf etkinliği hazırlayın. İçeriği farklı öğrenci düzeylerine uyarlayın."
  },
  {
    id: "ot-canva", category: "Tasarım", art: 8,
    title: "Canva ile Ders Tasarımı",
    description: "Canva’da renk, yazı ve sayfa düzenini kullanarak aynı konu için bir ders sunumu ve öğrenci çalışma sayfası tasarlayın."
  },
  {
    id: "ot-egitim", category: "Eğitim", art: 9,
    title: "Eğitimde Yapay Zekâ Uygulamaları",
    description: "Ders öncesi hazırlıktan öğrenci geri bildirimine kadar sınıfta yapay zekânın hangi aşamalarda yardımcı olabileceğini örneklerle inceleyin."
  },
  {
    id: "ot-oyun", category: "Tasarım", art: 10,
    title: "Yapay Zekâ ile Oyun Tasarımı",
    description: "Bir oyun fikrinin kurallarını, karakterlerini ve görevlerini geliştirin. İlk bölümü tasarlayıp oyuncu seçimlerinin etkisini sınayın."
  },
  {
    id: "ot-hikaye", category: "Tasarım", art: 11,
    title: "Yapay Zekâ ile Senaryo ve Hikâyeleştirme",
    description: "Bir ana fikirden karakter, çatışma ve sahne akışı oluşturun. Aynı sahneyi farklı bakış açılarından yazarak anlatımın nasıl değiştiğini görün."
  },
  {
    id: "ot-animasyon", category: "Tasarım", art: 12,
    title: "Görsel Tasarım ve Animasyon Eğitimi",
    description: "Renk, kompozisyon ve hareketin bir mesajı nasıl yönlendirdiğini inceleyin. Bir görseli kısa bir animasyona dönüştürün."
  },
  {
    id: "ot-istem", category: "Yapay Zekâ", art: 13,
    title: "Yapay Zekâ ile İstem Yazma Teknikleri",
    description: "Bir isteme bağlam, örnek ve çıktı biçimi ekleyerek yanıtı adım adım iyileştirin. Farklı istemlerin sonuçlarını karşılaştırın."
  },
  {
    id: "ot-harita", category: "Veri Bilimi", art: 14,
    title: "Veri Görselleştirme ve Zihin Haritaları Eğitimi",
    description: "Bir veri kümesi için doğru grafik türünü seçin. Kavramlar arasındaki bağlantıları bir zihin haritasına aktarın."
  },
  {
    id: "ot-sanat", category: "Tasarım", art: 15,
    title: "Ses, Müzik ve Sanatsal Uygulamalarda Yapay Zekâ Kullanımı",
    description: "Bir sahneye uygun ses, ritim ve müzik örnekleri üretin. Yaratıcı çalışmalarda eser sahipliği ve kullanım izinlerini ele alın."
  },
  {
    id: "ot-sunum", category: "Yapay Zekâ", art: 16,
    title: "Yapay Zekâ ile Sunum Hazırlama",
    description: "Bir metinden sunum akışı çıkarın. Her slayt için ana mesaj, görsel ve konuşmacı notlarını birlikte planlayın."
  },
  {
    id: "ot-akademi", category: "Eğitim", art: 17,
    title: "Yapay Zekâ ile Akademik Çalışmalar ve Uygulamalar",
    description: "Bir araştırma sorusunu daraltın, kaynakları karşılaştırın ve bir metin taslağı oluşturun. Yapay zekânın önerdiği atıfları denetleyin."
  },
  {
    id: "ot-olcme", category: "Eğitim", art: 18,
    title: "Yapay Zekâ ile Ölçme ve Değerlendirme",
    description: "Bir kazanıma uygun sorular ve dereceli puanlama anahtarı hazırlayın. Örnek öğrenci yanıtları üzerinden geri bildirim oluşturun."
  },
  {
    id: "ot-web", category: "Yazılım", art: 19,
    title: "Yapay Zekâ ile Web Sitesi ve Uygulama Geliştirme",
    description: "Bir ürün fikrini gereksinimlere dönüştürün. Yapay zekâ desteğiyle arayüzü oluşturun ve temel işlevleri tarayıcıda test edin."
  },
  {
    id: "ot-yerel", category: "Yapay Zekâ", art: 20,
    title: "Kapalı Sistem Yapay Zekâ Uygulamaları – Ollama ve LM Studio",
    description: "Ollama ve LM Studio ile bilgisayarınızda yerel dil modelleri çalıştırın. Model seçimi, donanım gereksinimleri ve veri gizliliğini inceleyin."
  },
  {
    id: "ot-colab", category: "Veri Bilimi", art: 21,
    title: "Google Colab ile İleri Seviye Veri Analizi",
    description: "Google Colab üzerinde Python ile eksik verileri inceleyin, veri kümelerini birleştirin ve analiz sonuçlarını grafiklerle yorumlayın."
  },
  {
    id: "ot-kod", category: "Yazılım", art: 22,
    title: "Claude Code ve ChatGPT Codex Kullanım Rehberi",
    description: "Bir yazılım görevini Claude Code ve ChatGPT Codex ile ele alın. Önerilen kod değişikliklerini gözden geçirip testlerle doğrulayın."
  },
  {
    id: "ot-github", category: "Yazılım", art: 23,
    title: "GitHub Kullanım Rehberi",
    description: "İlk deponuzu oluşturun, değişikliklerinizi kaydedin ve bir dal üzerinde çalışın. Kod incelemesi için birleştirme isteği açmayı deneyin."
  },
  {
    id: "ot-arduino", category: "Teknoloji", art: 24,
    title: "Herkese Açık Arduino Eğitimi",
    description: "Her yaşa ve seviyeye açık bu eğitimde LED, sensör ve motorlarla ilk devrenizi kurun. Akıllı sulama veya çizgi izleyen robot gibi bir proje geliştirin."
  },
  {
    id: "ot-tubitak", category: "Eğitim", art: 25,
    title: "TÜBİTAK 2204-A ve 2204-B Proje Geliştirme",
    description: "Lise (2204-A) ve ortaokul (2204-B) araştırma projeleri yarışmalarına hazırlanın. Fikrinizi araştırma sorusuna dönüştürün, yöntemini planlayın ve raporunu yazın."
  },
  {
    id: "ot-iha", category: "Teknoloji", art: 26,
    title: "İnsansız Hava Araçları, Otonom Uçuş ve Görüntü İşleme",
    description: "Bir İHA’nın sensörleri ve uçuş kontrolcüsüyle nasıl kendi başına uçtuğunu inceleyin. Kamera görüntüsünden nesne algılayan örnek bir görev tasarlayın."
  },
  {
    id: "ot-siber", category: "Teknoloji", art: 27,
    title: "Siber Güvenlik Temelleri",
    description: "Sahte mesajları tanıyın, hesaplarınızı güçlü parola ve iki adımlı doğrulamayla koruyun. İzinli bir deneme ortamında örnek bir güvenlik açığını bulup kapatın."
  }
];
