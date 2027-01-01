RA Kit for TETR.IO (eski adı: TETR.IO Kit) — Kurulum (Brave / Chrome / Edge)
(English: README.txt)

1. tetrio-kit-extension zip'ini bir klasöre çıkar (ör. Belgeler\tetrio-kit). Klasörü silme; eklenti oradan çalışır.
2. Brave'de adres çubuğuna brave://extensions yaz.
3. Sağ üstten "Geliştirici modu"nu (Developer mode) aç.
4. "Paketlenmemiş öğe yükle" (Load unpacked) butonuna bas ve çıkardığın klasörü seç
   (içinde manifest.json olan klasör).
5. Eklentiyi araç çubuğuna sabitle (yapboz simgesi > raptiye).

Kullanım
- Hazır skin: eklenti simgesine tıkla > "Hazır skin'ler" altından seç:
  "Varsayılan" (oyunun kendi skin'i), "Sade Pro" (düz renkli bloklar, ince kenarlı),
  "Düz Renk" (her parça kendi renginde, kenarsız) ya da "Mono" (tek renk).
  Mono'nun rengini altındaki renk düğmelerinden ya da "Özel" ile seçebilirsin.
  Hepsi aynı belirgin, çapraz taramalı ghost'u kullanır. Ghost'un rengini "Ghost rengi" satırından
  seçebilirsin (ör. beyaz zeminde siyah ghost).
  Bunların yanında eklentinin kendi çizdiği 20 skin daha var: "Cam" (parlak, cam gibi), "Neon" (koyu blok,
  parlayan renkli kenar), "Piksel" (8-bit, retro), "Şeker" (yuvarlak köşeli, jöle gibi), "Metal" (fırçalanmış
  metal), "Pastel" (yumuşak tonlar), "Arcade Parlak" (eğimli kenar, güçlü parlaklık), "16-bit" ve "Piksel Jöle"
  (piksel çizim) "Renk körü dostu", ayrıca lav, vitray,
  ahşap, origami, devre kartı, galaksi, nakış, kağıt fener, holografik ve mürekkep fırçası.
  Hazır skin'lerin blokları eklentinin içinde çiziliyor; ortak ghost presets\ klasöründe.
- Topluluk skin'leri (v1.7.0): Skin sekmesi > "Topluluk skin'leri" altında 44 skin daha var, örneğin "Kabartma",
  "Parlak Kare", "Çıkartma", "Sevimli" (gülen yüzlü bloklar), "Sulu Boya", "Mermer", "Taş Duvar",
  "Retro Konsol", "Çatlak", "Klasik Parlak", "Semboller", "Piksel Arcade", "Piksel Yakut", "Piksel Plaka",
  "Arcade Mücevher", "Bulmaca Paneli", "Kristal", "Parlak Düğme" ve "Yumuşak Katlama". İnternette açık lisansla
  (CC0 / CC BY) paylaşılmış blok çizimlerinden (Kenney, antony_morar, TinyWorlds, devurandom,
  Color Optimist, Iwan Gabovitch, Buch, Kutejnikov, R3tr0BoiDX, Haley Halcyon, Matriax, PunyGames — OpenGameArt) TETR.IO düzenine getirildi. Fareyle bir skin'in
  üstüne gelince yazarı ve lisansı görünür; ayrıntılar ve bağlantılar presets\skins\CREDITS.txt'de.
- Çöp (garbage) blokları: Skin sekmesi > "Çöp (garbage) blokları". Rakipten gelen çöp satırlarının
  görünüşünü değiştirir; hangi skin'i kullanırsan kullan (oyunun kendi skin'i dahil) onun üstüne uygulanır.
  * Varsayılan (listede ilk düğme): değiştirme; skin'in kendi çöpü kalır.
  * Skin'den: seçili skin'in taşı (kendi yüklediğin skin'ler ve hazır skin'ler dahil), alttaki satırdan seçtiğin
    renkte: siyah, gri, kırmızı, mavi, yeşil, mor, turuncu ya da "Özel". Skin seçili değilse oyunun taşı kullanılır.
  * TETR.IO siyah / gri / kırmızı: oyunun kendi taşı (aynı kenar dokusu); siyah, oyunun normal çöp grisi ya da
    koyu kırmızı. Bunlar ve "Skin'den" oyun açılırken üretilir.
  * Düz siyah, Taramalı, Açık gri (açık renk zemin için), Koyu kırmızı.
  * Kendi resmin: "+ Kendi çöp bloğunu yükle" ile tek bir blok resmi seç (kare değilse ortası alınır).
    Yüklediğin resim saklanır; başka bir seçeneğe geçsen de listede kalır.
  * Yüksekliğe göre renk: çöp yükseldikçe renk değiştirir. "Gökkuşağı"nı, hazır çiftlerden birini (Lav = siyahtan
    kırmızıya) ya da kendi alt ve üst rengini seç; "Ters çevir" baş aşağı eder. Kaydırıcı, üst renge kaçıncı satırda
    ulaşılacağını ayarlar. Doku yine yukarıda seçtiğin bloktan gelir. Bağlantılı skin'lerde de çalışır.
  Sağ üstteki anahtarla aç/kapat. Bağlantılı (connected) skin'lerde çöp blokları değişmez.
- Ghost tipi ("Ghost rengi"nin altındaki düğmeler; her skin'de çalışır, skin seçili olmasa da):
  * Bizim ghost (renksiz): çerçeveli, taramalı beyaz ghost.
  * Bizim ghost (taşın renginde): aynı ghost, düşen taşın renginde, saydam. Sade Pro / Düz Renk /
    Mono ya da kendi skin'inle kullanırsan renkler o skin'in renkleridir.
  * Skin'in taşı: ghost, kullandığın skin'in taşının kendisi olur; saydam ve taşın renginde
    (mavi taşın ghost'u yarı saydam mavi). Skin seçili değilse TETR.IO'nun kendi taşı kullanılır.
  * Çerçeve: yalnızca dış çizgi, taşın renginde.
  * Skin'in çerçevesi: kullandığın skin'in kenarından otomatik çıkarılan çerçeve.
  Renkli olanlar TETR.IO'nun SHADOW VISIBILITY ayarını değil, altlarındaki kaydırıcıda seçtiğin
  görünürlüğü kullanır (varsayılan %50; o ayar %100'deyse
  renkli ghost devreye girmez). Bu seçenekler oyunun "COLORED SHADOW PIECE" ayarını sadece eklenti
  açıkken açık gösterir; TETR.IO'daki kayıtlı ayarın değişmez. Ghost rengi satırından tek renk seçince
  ghost tipi kapanır.
- Kendi skin'in: eklenti simgesine tıkla > "Blok skin'i seç" > skin dosyanı seç > "Kaydet".
  Kaydettiğin her skin "Kendi skin'lerin" listesinde kalır: tıklayınca seçilir, sağ üstteki × ile silinir
  (silmek için iki kez tıkla: ilk tık "Sil?" sorar). Kullandığın skin'i silersen varsayılana dönülür.
  "Varsayılana dön" listeyi silmez.
- Kendi ghost'un: tek başına yüklenen ghost dosyası "Ghost'ların"a eklenir ve her skin'le çalışır. Seçtiğin ghost
  skin değiştirince de kalır; ghost rengi ya da türü seçince bırakılır. Kendi ghost'uyla kaydedilmiş skin onu kullanır.
  Kare bir skin dosyası önizlemede yanlış görünüyorsa altındaki "Tür"ü değiştir (basit ya da bağlı).
- Canlı arka planlar (Skin sekmesi, varsayılan kapalı): oyunun arka planları yerine 52 hareketli sahne. Kendi tahtana tepki verirler:
  yediğin hasar, gönderdiğin saldırı, satır silme, kombo, all clear, yüksek yığın ve istersen bıraktığın her taş. Her
  tepki ayrı ayrı kapatılabilir; güç, parlaklık, vurgu rengi ve kalite ayarlanabilir. "Senin resmin" sahneleri "Arka plan"
  kartındaki resmi ya da videoyu kullanır. Önizlemenin altındaki düğmelerle tepkileri deneyebilirsin.
- Göz yormayan: canlı arka planın altında "Daha yumuşak" veya "Çok sakin"; oyunun kendi efektleri için Oyun sekmesinde "Oyun efektleri".
- Hareketli duvar kağıdı: "Arka plan" kartı > "+ Hareketli duvar kağıdı yükle". MP4, WebM ya da GIF, en fazla 60 MB, hep
  sessiz. "Canlı arka planlar"ı açar. Video oynatılamazsa ilk karesi gösterilir. Oyun yavaşlarsa daha küçük bir
  video kullan ya da kaliteyi "Düşük" yap.
- Özel duvar kağıdı: "Arka plan" kartı > "+ Özel duvar kağıdı yükle". .rakbg dosyası, bir resmi ya da videoyu kendisi
  için hazırlanmış efektlerle birlikte taşır. "Canlı arka planlar"ı açar ve bu bilgisayarda kalır.
- Hazır duvar kağıtları: "Arka plan" kartı > "Hazır duvar kağıtları" altında üç grupta 40 resim var: Tatlı, Atmosfer
  ve Savaş.
- Arka plan: "Arka plan" kartında "Arka plan resmi seç" > bilgisayarından bir resim seç.
  Oyunun kendi arka planlarının (Quick Play katları dahil) yerine bu resim gösterilir.
  Yüklediğin her resim kartın altındaki listede kalır; tıklayınca seçilir, × ile (iki tık) silinir.
  "Özel arka plan açık" ile aç/kapat, "Kaldır" ile kapat (resim listede kalır). Resmin ne kadar belirgin olacağını
  TETR.IO'nun CONFIG'indeki "background visibility" ayarı belirler. Oyunda
  "use custom background image" açıksa oyun kendi linklerini kullanır, eklentininki devreye girmez.
- Profiller sekmesi: "Şu anki ayarları kaydet" bütün düzenini bir isimle saklar; "Kullan" ona geçer, "Güncelle" şu anki
  ayarlarını onun içine kaydeder. "Son geçişi geri al" önceki ayarlarını geri getirir. "Hazır profiller" bitmiş bir
  görünüm kurar (skin, arka plan, tasarım, grid). Yalnızca seslere ait profiller Sesler sekmesinin en üstünde.
  Şarkılar profillere kopyalanmaz. Profiller "Ayarları yedekle"ye dahildir; içe aktarınca seninkilere eklenir.
- Tahta sekmesi:
  * "Grid boyutu" oyundaki gridini küçültür veya büyütür (%50 - %150), yanında ön izlemesi var. Oyunun CONFIG'indeki
    "board zoom" ayarının yerine geçer; %100 o ayara dokunmaz.
  * Grid: arkadaki dama kareleri kaydırıcıyla soldur (%0 = tamamen kaybolur). Dış çerçeve etkilenmez.
  * Grid stili: oyunun kendi çizgileri ya da hazır bir görünüm (çizgiler, noktalar, artılar, kutular, dama),
    istediğin renkte. Kendi grid'ini de yükleyebilirsin: her hücrede tekrarlanan tek bir kare resim ya da
    TETR.IO'nun grid düzeninde 1024x1024 bir sayfa. Parlaklık yine oyunun CONFIG'indeki "grid visibility"
    ayarına bağlıdır (varsayılan %10).
  * Tasarım (sekmenin en üstü): HOLD ve NEXT panelleri, tahtanın çerçevesi, arka planı ve grid tek bir tarzda: "Neon",
    "Sakura", "Kraliyet" ya da "Piksel". "Kendi tasarımın": renkleri seç ve başlıklar için bir resim yükle; ya da
    "Şablonu indir" ile 512x512 şablonu al (TETR.IO'nun queue.png düzeni), üstüne çiz ve yükle. Tasarım kış etkinliğinin
    görünüşünün de yerine geçer, taşların üstündeki kar dahil. Quick Play'de yalnızca çerçeve ve arka plan rengi değişir.
  * Grid stilleri: Çizgiler, Noktalar, Artılar, Kutular, Dama, Sütunlar, Karbon, Elmaslar, Perçinler ya da kendi resmin.
  * Tatlı desenler: kalp, pati, kedi, tavşan, çilek, dondurma gibi 30 desen daha. Altlarında: boyut, her karede ya da bir
    karede bir, hafif eğme, karelerin çevresinde ince çizgi, tek renk, iki renk ya da pastel karışım.
  * Renkleri ters çevir: tahtanın zemini beyaz, grid çizgileri siyah olur; saydamlıklar aynı kalır.
    Oyunun yazıları (geri sayım, GO!, QUAD, COMBO…) beyazda okunsun diye siyah kenarla çizilir.
  * Zemin rengi: tahtanın zeminini tek renge boyar. Renk düğmeleri kullandığın skin'in renkleridir
    (Z L O S I J T taşları, hold ve çöp) artı siyah ve beyaz; "Özel" ile istediğin rengi seçersin, üstü
    çizili düğme oyunun kendi zeminine döndürür. Saydamlık yine oyunun CONFIG'indeki "board visibility"
    ayarına uyar.
  * Dış çerçeve: "Çerçeveyi siyah yap" ile tahtanın kenar çizgileri ve yan çubukların çerçevesi siyah olur.
  * Yerleşen taşlar > "Garbage ile aynı görünsün": yere oturan her taş çöp satırlarıyla aynı blok olur
    (skin'inin çöpü ya da Skin > Çöp blokları'nda seçtiğin), yani yığın ile gelen garbage birebir aynı
    görünür. "Tek renge boya" ile aynı anda açık olamaz.
  * Yerleşen taşlar > "Tek renge boya": tahtaya oturan bütün blokları tek renge boyar (siyah ya da istediğin renk).
    Düşen taş, ghost, hold ve next kendi renginde kalır. "Çöp satırları kendi renginde kalsın"
    açıkken gelen çöp satırları ayırt edilebilir kalır.
- Sesler sekmesi: hareket, döndürme, hold, hard drop, satır silme, combo, B2B, çöp vb. her ses için
  kendi dosyanı seç (MP3/OGG/WAV, en fazla 3 MB) ya da sadece ses seviyesini değiştir (%0 = sustur).
  "Orj ▶" oyunun kendi sesini, "Yeni ▶" seçtiğin sesi çalar. "Diğer sesler" listesinden bir ses
  seçince oyundaki hali hemen çalar.
  4 satır silme sesi: "Quad" (clearquad); B2B zinciri devam ederken 4 satır: "B2B Quad" (clearbtb).
  Büyük spike'larda "Spike gök gürültüsü" (thunder1-6), uzun B2B zinciri kırılınca "Surge" çalar.
  "Komboda yükselsin": satır silme seslerinde kombo arttıkça ses incelir (combo 16'da +1 oktav),
  güçlü komboda (7+) ~3 dB yükselir. Oyunun kendi kombo tonları da çalmaya devam eder.
- "Satır silerken oyunun küt seslerini sustur" (varsayılan açık): her taş yerleşince oyun hard drop +
  hit + floor çalar. Satır silme sesini değiştirdiysen, satır silinen taşta bu üçü susturulur ve sadece
  senin sesin duyulur. Satır silinmeyen taşlarda normal çalarlar.
- Tek sesten kombo seti: Sesler sekmesinde "Ses seç" ile kısa bir ses yükle, "Kombo setini üret"e bas.
  Eklenti 16 kombo kademesini ve güçlü sürümleri üretir: baştaki sessizliği keser, her kademede
  sesi biraz inceltir (ayarlanabilir), kombo arttıkça sesin daha uzun bir kısmını açarak oyundaki gibi
  uzatır (kapatılabilir), seviyeleri oyunun kombo sesleriyle eşitler. Yeni set üretince
  eskisi silinir.
  "Diğer sesler" listesinde oyunun bütün sesleri var (liste TETR.IO'yu eklenti açıkken bir kez
  açınca dolar).
- Müzik (Sesler sekmesi): "Müzik ekle" ile kendi şarkılarını ekle (MP3, OGG, WAV, M4A; dosya başına en fazla
  25 MB, birden fazla seçilebilir). "Çalma listesi" oyunun bütün müziklerinin yerine senin şarkılarını çalar
  (karışık ya da listedeki sırayla; istersen menülerde oyunun müziği kalır). "Şarkı şarkı" ile oyunun hangi
  şarkısının yerine hangi şarkının çalacağını tek tek ya da bütün bir grup için (menü, sakin, savaş, özel)
  seçersin. Eklerken her şarkının ses seviyesi ölçülür ve oyunun müziğiyle aynı seviyede çalar; oyunun müzik
  ses ayarı yine geçerlidir, her şarkının ayrıca kendi ses ayarı var. Şarkıların baştan sona döngüyle çalar.
  "zenith tower" müziği değiştirilemez. Müzik dosyaları yedeklere ve "Masaüstü için kaydet"e girmez; her
  cihazda ayrıca eklenir. TETR.IO Desktop'ta %APPDATA%\tetrio-desktop\tetrio-skin\music klasöründe durur.
- Eklentiyi aç/kapat: en üstteki "Eklenti açık" anahtarı. Kapatıp "Oyunu yenile"ye basınca oyun
  eklentisizmiş gibi açılır; ayarların silinmez, tekrar açınca geri gelir.
- Oyun sekmesi > "TETR.IO'yu çevir" (varsayılan kapalı): anahtarı aç, sağından dili seç (Türkçe, Deutsch,
  Русский, 中文, 日本語, 한국어); oyunun menüleri, ayarları, düğmeleri ve maç içi yazıları (ATTACK, PIECES,
  COMBO...) hemen o dile geçer, yenilemek gerekmez.
  Kapatınca her şey yeniden İngilizce olur. Resmi olmayan bir çeviridir: sohbet, oyuncu ve oda adları, oyunun
  kendi uyarıları ve hukuki metinler olduğu gibi kalır; çevirisi olmayan yazılar İngilizce görünür. Oyunun
  dili ile bu panelin dili ayrıdır.
  Maçta adı tam olarak böyle bir yazı olan oyuncu (ör. "Attack") yalnız sende çevrilmiş görünebilir.
  Hâlâ İngilizce kalan yazı varsa Ayrıntılar'daki "Çevrilmemiş yazıları kopyala" düğmesi listeyi verir;
  liste sen göndermedikçe bilgisayarından çıkmaz.
- Oyun sekmesi > "Maçta F5 yenilemeden önce sorsun" (varsayılan açık): oynarken F5 ve Ctrl+R yalnızca 3 saniye
  içinde iki kez basılınca çalışır.
- Oyun sekmesi > "Oyun sonu yazılarını atla" (varsayılan kapalı): VICTORY, DEFEAT, WINNER!, FINISH ve
  GAME OVER yazılarını beklemeden sonuç ekranı açılır (Tetra League, özel oda, Quick Play ve solo modlar).
- Oyun sekmesi > "Benim tahtam hep ortada" (varsayılan kapalı): Tetra League ve özel odalarda oynarken
  senin tahtan ortada büyük durur, rakiplerin tahtaları küçük olarak sağa ve sola (sırayla) dağılır.
  1v1'de rakip sağda küçük görünür (normalde iki tahta yan yana aynı boydadır). İzlerken (spectate) ve
  Quick Play'de oyunun kendi düzeni kalır.
- Oyun sekmesi > "FPS sınırı" (varsayılan sınırsız): oyunun saniyede kaç kare çizeceğini sınırlar.
  Kutuya istediğin sayıyı yaz (10–1000) ve Enter'a bas, ya da hızlı düğmelerden birine bas
  (Sınırsız / 240 / 144 / 90 / 60). Boş ya da 0 = sınırsız. Tarayıcı monitörün yenileme hızından fazla
  kare vermez, yani sınır sadece düşürür: 180 Hz monitörde sınırsız = 180 FPS, 240 yazsan da 180 kalır
  (o zaman sınırsız gibi davranır, kare atlanmaz). En düzgün sonuç monitör hızının tam bölenlerinde
  olur (180 Hz için 90 ve 60); diğer değerlerde kareler düzensiz aralıkla gelir. Oyunun hızı değişmez.
  Sekme arka plandayken oyunun kendi 10 FPS'i geçerli kalır. Kontrol için oyunda F8.
- Üstteki "Oyunu yenile" düğmesi her sekmede görünür. Oyunu etkileyen bir ayar değişince kehribar
  rengine döner; tıklayınca açık TETR.IO sekmeleri yenilenir ve düğme normale döner.
- Diğer sekmesi > "Şu an ne çalışıyor" > "Kontrol et": açık oyuna hangi özelliklerin iş yaptığını sorar. Skin, ghost,
  garbage, arka plan ve tahta ayrı sayılır; TETR.IO güncellemesinin hangisini bozduğunu görürsün.
- Diğer sekmesi > "Ayarları yedekle": "Dışa aktar" bütün ayarlarını (kayıtlı skin'ler, arka planlar,
  sesler, tahta, oyun) tek bir dosyaya kaydeder (tetrio-kit-backup-TARİH.json). "İçe aktar" ile o dosyayı
  seç; ne olduğu gösterilir, "Uygula"ya basınca şimdiki ayarların yedektekilerle değişir (müziklerin olduğu gibi kalır;
  dosyada geçerli bir ayar olmayan şeyler, ör. başka sunucuya giden bağlantılar, alınmaz). Kayıtlı şeylerinden
  dosyada olmayıp silinecekleri önceden söyler. "Son içe aktarmayı geri al" önceki ayarlarını geri getirir; bir daha
  basarsan ikisi yeniden yer değiştirir. Yedek dosyası
  Brave'deki eklentiyle TETR.IO Desktop arasında da taşınabilir.
- Dil: eklenti ilk açıldığında önce dil sorulur (Türkçe, English, Deutsch, Русский, 中文, 日本語, 한국어; tarayıcının dili
  "önerilen" olarak işaretli, Esc = Auto). Brave'e ilk kurulduğunda panel kendiliğinden büyük pencerede açılır;
  TETR.IO Desktop'ta ilk açılışta ayar penceresi kendiliğinden açılıp dili sorar. Sonra istediğin zaman
  Diğer sekmesi > "Dil"den değiştirebilirsin. "Auto" tarayıcının dilini kullanır (masaüstünde Windows'un
  dilini); desteklenmeyen bir dilse İngilizce açılır.
  Masaüstündeki uyarı pencereleri (maçta yenileme, ayarlar kaydedildi, eklentiyi kaldır) de seçilen dilde
  çıkar. Bu dosyanın İngilizcesi README.txt'dir.
- Diğer sekmesi > "Log" > "Log tut" (varsayılan kapalı): sadece sorun ararken lazım. Açıkken eklenti ne
  yaptığını tarayıcı konsoluna (F12), masaüstünde ayrıca resources\app\log.txt'ye yazar. Kapalıyken hiçbir
  şey yazılmaz, eski log.txt bir sonraki açılışta silinir.
- Dosya seçerken pencere kapanıyorsa "Büyük pencerede aç" linkini kullan.

TETR.IO Desktop (masaüstü uygulaması) — eklentinin masaüstü hali
Eklentinin bütün özellikleri (skin, ghost, arka plan, tahta, sesler, oyun sonu atlama, ortada tahta,
FPS sınırı) TETR.IO Desktop'ta da çalışır. TETR.IO PLUS gerekmez.

A) TETR.IO PLUS kuruluysa önce onu kaldır (TETR.IO PLUS uygulamanın app.asar dosyasını değiştiriyor;
   en temiz yol TETR.IO'yu yeniden kurmak):
   1. Windows Ayarlar > Uygulamalar > Yüklü uygulamalar > TETR.IO > Kaldır.
      (Hesabın ve oyun ayarların %APPDATA%\tetrio-desktop içinde durur, silinmez.)
   2. İstersen TETR.IO PLUS'ın kendi verilerini de sil: %APPDATA%\tetrio-desktop\tetrioplus klasörü.
   3. TETR.IO Desktop'ı resmî siteden indirip kur: https://tetr.io/about/desktop/
      Kurulum bitince açılırsa kapat.

B) Kurulum (bir kere; TETR.IO Desktop kapalıyken). Hiçbir program ya da betik çalıştırmazsın:
   1. Win+R'ye bas, şunu yapıştırıp Enter'a bas:  %LOCALAPPDATA%\Programs\tetrio-desktop\resources
   2. Açılan klasörde iki şeyin adını değiştir (F2):
        app.asar           ->  tetrio.asar
        app.asar.unpacked  ->  tetrio.asar.unpacked
      (Windows uzantıları gizliyorsa app.asar "app" diye görünebilir; Görünüm > Göster > Dosya adı
      uzantıları'nı aç.)
   3. tetrio-kit-desktop zip'indeki app klasörünü bu resources klasörüne sürükle.
      Sonunda resources içinde şunlar olmalı: app (klasör), tetrio.asar, tetrio.asar.unpacked.
   4. TETR.IO Desktop'ı aç. İlk açılışta ayar penceresi kendiliğinden açılıp dili sorar. Sonra ayarlar
      için oyundayken F9'a bas (aşağıya bak).
   Eklentinin yeni sürümünü kurmak için: TETR.IO'yu kapat, masaüstü zip'indeki yeni app klasörünü yine resources'a
   sürükle ve "Dosyaları değiştir"i seç (ad değiştirmeye gerek yok, onlar zaten yapıldı).

Neden ad değiştirme gerekiyor: uygulama açılırken önce app.asar'a bakıyor, o yoksa app klasörüne.
app.asar'ın adı değişince bizim app klasörü açılır; o da eklentiyi hazırlayıp asıl uygulamayı (tetrio.asar)
olduğu gibi başlatır. Asıl uygulamanın hiçbir dosyası değişmez.

Ayarlar (F9): oyundayken F9'a bas; Brave'deki eklenti panelinin aynısı ayrı bir pencerede açılır (Skin,
  Tahta, Sesler, Oyun). Değişiklikler hemen kaydedilir (%APPDATA%\tetrio-desktop\tetrio-skin\settings.json).
  Oyunda görmek için paneldeki "yenile" düğmesine bas ya da pencereyi kapatınca çıkan soruda
  "Şimdi yenile"yi seç (maçtaysan "Sonra"; bir sonraki açılışta yüklenir). Pencereyi F9 ile de kapatabilirsin.
  Panel TETR.IO'dan bağımsız ayrı bir penceredir: görev çubuğunda kendi düğmesi vardır (Alt+Tab ile de geçilir),
  yerini/boyutunu hatırlar. Küçültünce ya da kapatınca oyun kendiliğinden öne gelir ve fare oyuna döner.
  Tam ekranda imleç donması: bazı ekran kartlarında (AMD dahil) tam ekranda imlecin resmi bir yerde takılı
  kalıyor (imleç görünmeden hareket ediyor, tıklamalar çalışıyor, Alt+Tab düzeltiyor). Eklenti TETR.IO'yu bu
  durumun oluştuğu tam ekran modu olmadan çalıştırabilir (Chromium: --disable-direct-composition); bazı
  bilgisayarlarda gecikmeyi biraz artırabilir. Yeni kurulumda ilk açılışta sorulur.
  F9 > Diğer > Masaüstü > "Tam ekranda imleç donmasını önle" ile değiştirilebilir (TETR.IO'yu kapatıp açınca geçerli olur).
  1.14.1'den beri yalnızca son iki haftada tam ekranda oynadıysan kullanılır: pencerede imleç donmaz ve kareler
  ekrana onsuz daha hızlı ulaşır. Her zaman kullanmak için kapatıp yeniden aç.
  Alt+Tab'de TETR.IO kopyaları: tam ekranda Windows 11'in Alt+Tab listesi oyun penceresinin kopyalarıyla
  dolabiliyordu (oyuna her geri dönüşte, maç başı/sonu ve sıra beklerken başlık her değiştiğinde bir tane
  daha; ancak Gezgin yeniden başlayınca gidiyordu). Eklenti bunu önleyebilir (ilk
  açılışta sorulur; F9 > Diğer > Masaüstü > "Alt+Tab'da oyun penceresi çoğalmasın"): TETR.IO tam ekrandayken pencerenin
  başlık stilini geri koyar (başlık çubuğu görünmez; pencereli mod değişmez). Electron pencere stilini kendisi
  değiştiremediği için bunu küçük, gizli bir yardımcı yapar: oyun ilk kez tam ekran olunca
  %APPDATA%\tetrio-desktop\tetrio-skin\win-fix.ps1 dosyası yazılır ve TETR.IO kapanana kadar gizli PowerShell
  ile çalışır (yalnızca bu dosya için -ExecutionPolicy Bypass). Sadece TETR.IO'nun kendi penceresinin o tek
  stil bitini değiştirir. Seçenek kapalıysa hiç çalıştırılmaz. Ayrıca görev
  çubuğuna pencerenin tam ekran olduğunu bildirir; böylece görev çubuğu oyunun arkasında gizli kalır.
F9 > Diğer > "Masaüstü" (sadece masaüstünde görünür): TETR.IO ve eklenti sürümü, log dosyasını,
  ayar klasörünü ve TETR.IO'nun kurulum klasörünü açan düğmeler, otomatik geri kurma anahtarı.
F9 > Diğer > "Eklentiyi kaldır": TETR.IO kapanır, eklenti silinir (adlar geri değiştirilir) ve TETR.IO
  orijinal haliyle yeniden açılır. Ayarların silinmez; tekrar kurarsan geri gelir.
Brave'deki ayarlarını taşımak için: Brave'de eklenti > Diğer > "Ayarları yedekle" > "Dışa aktar", sonra
  TETR.IO Desktop'ta F9 > Diğer > "İçe aktar". (Eski yol da çalışır: Brave'de "Masaüstü için ayarları
  kaydet" İndirilenler'e tetrio-kit-settings.json kaydeder; TETR.IO Desktop kullanılsın mı diye bir kez
  sorar. Evet dersen eski ayarların settings.backup.json olarak saklanır; "Son içe aktarmayı geri al" onları geri getirir.)
TETR.IO Desktop güncellenince: güncelleme normalde eklentiyi siler. Eklenti bunu kendisi hallediyor:
  her açılışta kendi kopyasını %APPDATA%\tetrio-desktop\tetrio-skin\app-backup'e alır; TETR.IO güncellemeyi
  kurmaya başlayınca TETR.IO'yu kapatır, güncellemeyi aynı şekilde sessizce kurdurur, bitince eklentiyi
  geri kurar ve TETR.IO'yu açar (yarım dakika kadar sürer, pencere açılmaz). Bunun için o an
  %APPDATA%\tetrio-desktop\tetrio-skin\task.cmd adında küçük bir komut dosyası yazılıp çalıştırılır ve iş
  bitince kendini siler; ne yaptığı aynı klasördeki repair-log.txt'ye yazılır. (TETR.IO'nun kendisi de
  güncellemeyi cmd ile başlatıyor.) Bunu F9 > Diğer > "TETR.IO güncellenince eklentiyi geri kur" ile
  kapatabilirsin; kapalıysa güncellemeden sonra B'deki kurulumu tekrarla.
  Bir şey ters giderse TETR.IO eklentisiz açılır; B'deki kurulumu tekrarla.
v1.8 ya da eskisinden geçiyorsan: ayar dosyası (ayarlar.json -> settings.json) ve yedek klasörü
  (app-yedek -> app-backup) ilk açılışta kendiliğinden yeni İngilizce adlarına taşınır; bir şey kaybolmaz.
Elle kaldırmak için: resources\app klasörünü sil, tetrio.asar -> app.asar ve tetrio.asar.unpacked ->
  app.asar.unpacked olarak geri adlandır.

Notlar:
  - FPS: masaüstünde 180 Hz monitörün üstüne çıkabilirsin. TETR.IO > CONFIG > VSYNC'i kapat ve
    "maximum framerate"i 240 yap (oyunun kendi ayarı). Eklentideki FPS sınırı ayrıca düşürmek içindir.
  - Çalışıp çalışmadığını görmek için: F9 > Diğer > "Log tut"u aç, TETR.IO'yu yeniden başlat ve
    resources\app\log.txt'ye bak ("settings loaded", "add-on loaded" satırları;
    log İngilizce).
  - Uygulama "TETR.IO bulunamadı (resources\tetrio.asar)" derse B-2'deki ad değişikliği yapılmamış demektir.
  - TETR.IO Desktop 11 (Electron 44) ile denendi.

Desteklenen formatlar
- TETR.IO yeni formatı (kare, 5x2 blok — oyunun tetrio.png düzeni)
- Bağlantılı / connected skin (kare, büyük sayfa)
- Eski 12'li şerit (372x30 gibi): Z L O S I J T, ghost, hold, çöp, koyu çöp, topout
- Diğer formatları önce https://you.have.fail/ed/at/tetrio/omniskin/ ile çevir.

Notlar
- Skin sadece senin ekranında görünür; rakipler kendi skin'lerini görür.
- Sadece görüntü ve sesi değiştirir, oyunun mekaniğine dokunmaz.
- Lütfen eklenti açıkken TETR.IO'ya hata bildirme. Önce eklentiyi kapat, oyunu yenile ve sorun sürüyor mu bak.
- TETR.IO büyük bir güncelleme alırsa eklenti bozulabilir; o zaman "Varsayılana dön" ya da eklentiyi kapat.
