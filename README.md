# Hatasız

YKS'ye çalışanlar için yanlış defteri. Yanlış yaptığın soruyu çekersin, uygulama onu cevabını göstermeden yeniden sorar.

**Aç:** https://leokagan.github.io/hatasiz/

iPad ve Apple Pencil için tasarlandı. Ücretsizdir; üyelik, reklam ve sunucu yoktur. İlk açılıştan sonra internetsiz çalışır.

## Neler var

- **Soru ekleme:** Kamerayla çek ya da galeriden ve dosyalardan yükle. Birden çok soruyu aynı anda ekleyebilirsin.
- **TYT, SAY, EA:** Sorular ders ders ayrılır.
- **Çözme:** Solda soru, sağda kâğıt. Tükenmez, kurşun ve fosforlu kalem, silgi, kement ve cetvel vardır. Doğru cevap, sen şıkkını seçip kontrol ettikten sonra görünür.
- **Tekrar:** Yanlış ya da boş bıraktığın soru ertesi gün, doğru yaptığın soru 7 gün sonra öne gelir.
- **Eksik konular:** Yanlışlarının hangi konularda biriktiğini gösterir.
- **Çözüm:** Soruya çözüm fotoğrafı, not ya da 30 saniyelik ses kaydı ekleyebilirsin.
- **Kişisel deneme:** Seçtiğin yanlışlardan deneme hazırla, yazdır ya da iPad'de çöz.
- **Arşiv:** Anladığın sorular ders ders burada durur.

## iPad'e kurma

1. Bağlantıyı **Safari**'de aç.
2. **Paylaş > Ana Ekrana Ekle > Ekle** de.
3. Bundan sonra ana ekrandaki **Hatasız** simgesinden aç ve soruları orada ekle. Safari sekmesinde eklenen sorular simgeden açılan uygulamada görünmez.

## Soruların nerede duruyor

Fotoğraflar, çizimler, notlar ve sesler yalnızca senin cihazında durur, hiçbir yere gönderilmez. Bu yüzden:

- Ana ekrandaki simgeyi ya da Safari'nin site verilerini silersen sorular da silinir.
- iCloud'a kendiliğinden yedeklenmez. Haftada bir **"..." > Yedek al** de ve dosyayı iCloud Drive'a kaydet.
- Yeni cihazda **"..." > Yedekten geri yükle** ile hepsini geri alırsın. Yedek dosyası şifreli değildir.

## Geliştirme

HTML, CSS ve JavaScript ile yazıldı. Derleme adımı ve dış kütüphane yoktur.

```
python3 -m http.server --bind 127.0.0.1 8000
```

Uygulama `http://127.0.0.1:8000/`, testler `http://127.0.0.1:8000/testler/` adresinde açılır. Bir dosya değişince `sw.js` içindeki `SURUM` artırılmalıdır, yoksa kullanıcılar eski sürümde kalır.
