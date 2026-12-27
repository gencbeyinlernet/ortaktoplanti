// Oda kodları, başlık veya takvim düzenlendiğinde de aynı kalır.
// was: birleştirmeden önceki ad. Tabloda bu ad duruyorsa sitede yeni ad görünür.
const catalog = [
  {
    id: "ot-devops", category: "Yazılım", art: 1,
    title: "GitHub ve DevOps", was: "DevOps",
    description: "İlk deponuzu oluşturun, bir dal üzerinde çalışıp birleştirme isteği açın. Değişikliğin testten geçip yayına ulaştığı basit bir akış kurun."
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
    title: "Yapay Zekâ Araçları ve İstem Yazma", was: "Yapay Zekâ Araçları Temel Seviye Eğitimi",
    description: "Günlük bir görevi farklı yapay zekâ araçlarıyla deneyin. İsteme bağlam, örnek ve çıktı biçimi ekleyerek yanıtları adım adım iyileştirin."
  },
  {
    id: "ot-ajan", category: "Yapay Zekâ", art: 6,
    title: "Yapay Zekâ Ajanları ile Otomasyon Oluşturma",
    description: "Tekrarlanan bir işi adımlara ayırın. Bir ajanın bilgi topladığı, taslak hazırladığı ve sizden onay aldığı bir akış tasarlayın."
  },
  {
    id: "ot-canva", category: "Tasarım", art: 8,
    title: "Canva ve Yapay Zekâ ile Sunum Tasarımı", was: "Canva ile Ders Tasarımı",
    description: "Yapay zekâyla bir metinden sunum akışı çıkarın. Canva’da renk, yazı ve sayfa düzenini kullanarak ders sunumu ve çalışma sayfası tasarlayın."
  },
  {
    id: "ot-egitim", category: "Eğitim", art: 9,
    title: "Eğitimde Yapay Zekâ: Ders İçeriği ve Ölçme", was: "Eğitimde Yapay Zekâ Uygulamaları",
    description: "Bir öğrenme hedefinden yola çıkarak konu anlatımı, sınıf etkinliği ve sorular hazırlayın. Dereceli puanlama anahtarıyla öğrencilere geri bildirim oluşturun."
  },
  {
    id: "ot-oyun", category: "Tasarım", art: 10,
    title: "Yapay Zekâ ile Oyun ve Hikâye Tasarımı", was: "Yapay Zekâ ile Oyun Tasarımı",
    description: "Bir ana fikirden karakter, çatışma ve sahneler oluşturun. Hikâyenizi kuralları ve görevleri olan bir oyuna dönüştürüp ilk bölümü tasarlayın."
  },
  {
    id: "ot-animasyon", category: "Tasarım", art: 12,
    title: "Görsel Tasarım ve Animasyon Eğitimi",
    description: "Renk, kompozisyon ve hareketin bir mesajı nasıl yönlendirdiğini inceleyin. Bir görseli kısa bir animasyona dönüştürün."
  },
  {
    id: "ot-sanat", category: "Tasarım", art: 15,
    title: "Ses, Müzik ve Sanatsal Uygulamalarda Yapay Zekâ Kullanımı",
    description: "Bir sahneye uygun ses, ritim ve müzik örnekleri üretin. Yaratıcı çalışmalarda eser sahipliği ve kullanım izinlerini ele alın."
  },
  {
    id: "ot-akademi", category: "Eğitim", art: 17,
    title: "Yapay Zekâ ile Akademik Çalışmalar ve Uygulamalar",
    description: "Bir araştırma sorusunu daraltın, kaynakları karşılaştırın ve bir metin taslağı oluşturun. Yapay zekânın önerdiği atıfları denetleyin."
  },
  {
    id: "ot-web", category: "Yazılım", art: 19,
    title: "Yapay Zekâ ile Web Sitesi ve Uygulama Geliştirme",
    description: "Bir ürün fikrini gereksinimlere dönüştürün. Claude Code ve ChatGPT Codex ile arayüzü ve temel işlevleri geliştirip testlerle doğrulayın."
  },
  {
    id: "ot-yerel", category: "Yapay Zekâ", art: 20,
    title: "Kapalı Sistem Yapay Zekâ Uygulamaları – Ollama ve LM Studio",
    description: "Ollama ve LM Studio ile bilgisayarınızda yerel dil modelleri çalıştırın. Model seçimi, donanım gereksinimleri ve veri gizliliğini inceleyin."
  },
  {
    id: "ot-colab", category: "Veri Bilimi", art: 21,
    title: "Veri Analizi ve Görselleştirme", was: "Google Colab ile İleri Seviye Veri Analizi",
    description: "Google Colab üzerinde Python ile verileri temizleyip birleştirin. Doğru grafik türünü seçin, sonuçları grafiklerle ve zihin haritasıyla anlatın."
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
    title: "Dijital Etik ve Siber Güvenlik", was: "Siber Güvenlik Temelleri",
    description: "Gizlilik, dijital ayak izi ve telif hakkını günlük hayattan örneklerle tartışın. Sahte mesajları tanıyın, hesaplarınızı güçlü parola ve iki adımlı doğrulamayla koruyun."
  }
];
// Birleştirilen odalar. Soldaki oda kalktı, başvuruları sağdaki odada.
const mergedRooms = {
  "ot-istem": "ot-temel",
  "ot-icerik": "ot-egitim",
  "ot-olcme": "ot-egitim",
  "ot-sunum": "ot-canva",
  "ot-hikaye": "ot-oyun",
  "ot-kod": "ot-web",
  "ot-github": "ot-devops",
  "ot-etik": "ot-siber",
  "ot-harita": "ot-colab"
};
