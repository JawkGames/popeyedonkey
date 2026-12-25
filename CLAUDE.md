# Popeye Donkey – proje notları

Dikey mobil oyun (three.js 0.170, esbuild): klasik varil yuvarlama / merdiven tırmanma oyununun Popeye'lı 3D hâli. Bluto, Olive'i tersanedeki çelik iskelenin tepesine kaçırır; Popeye tırmanır. Motor, Popeye Mania'dan (JawkGames/popeyenew) alındı. Kaynak `src/`, paket `web/main.js` (elle düzenleme yok). Android kabuğu `android/`. Web sürümü yalnız test içindir. Oynanış sayıları ve kurallar: `OYUN.md`.

## Çalışma
- Değişiklikten sonra: `npm ci` (ilk kez) + `npm run build`, `src/config.js` içinde `SURUM` artır (biçim `v0.X`; Android `versionName`/`versionCode` buradan), birlikte commit + push.
- Test linki: `https://raw.githack.com/JawkGames/popeyedonkey/<commit>/web/index.html` (commit'e sabit). `?shot` eklenince `window.PD` açılır.
- Kontroller: `node tools/check.mjs` (her tahta kurulur, merdivenler katlarda mı, hedefe yol var mı, 60 sn rastgele oyun hatasız mı) · `node tools/diller.mjs` (16 dilde eksik yazı) · `node --check`.
- Modeller: `python3 tools/model/build.py web/assets/models.bin` (gerekenler: `pip install scikit-image trimesh embreex fast-simplification scipy`). Popeye gövdesi `hero.py`, Bluto/Olive kafaları ve nesneler `cast.py`. Popeye kafası `web/assets/popeye-kafa.glb` (Popeye Ninja / Hawk / Mania ile aynı dosya).
- Android: `.github/workflows/android.yml` (Actions → Android → Run workflow → release ya da `aab-*` etiketi → Releases). İmza: org secrets (`UPLOAD_KEYSTORE_BASE64`, `UPLOAD_KEY_PASSWORD`, alias upload). AAB yalnız kullanıcı isteyince.
- Play Console: kullanıcı onu kendisiyle birlikte yapmak istiyor, Claude tek başına girmez.

## Dosyalar
- `src/config.js` tek merkez: sürüm, paket `com.jawk.popeyedonkey`, AdMob kimlikleri, reklam aralıkları, Popeye hızları (`HERO`), puanlar (`SCORE`), can/devam, üç karakterin renk/biçimi (`LOOKS`).
- `src/sim/` çizimsiz kurallar (Node'da çalışır): `level.js` 4 tahta (girders/Tersane, cannery/Konserve, crane/Vinç, rivets/Perçin) + tur sırası (`roundBoards`) + zorluk (`level`); `world.js` Popeye, merdiven, varil, alev ruhu, kasa, çapa, asansör, perçin, ıspanak, bonus sayacı.
- `src/view/` çizim: `toon.js` Popeye/Bluto/Olive (aynı iskelet, farklı biçim ve kafa), `board.js` kiriş/merdiven/bant/asansör/perçin + iskele + tersane arka planı, `actors.js` hareket edenler, `stage.js` kamera (bütün tahta ekranda, skor çubuğu ile parmak alanı arası) + olay→efekt+ses, `sky.js`/`theme.js`/`fx.js`/`clay.js`/`core.js` Popeye Mania'dan.
- `src/ui/ui.js` ekranlar + HUD, `src/game.js` akış ve reklamlar, `src/input.js` artı biçimli yön tuşu + zıpla, `src/lang/` 16 dil (en.js anahtar sırası, diğerleri satır listesi).

## AdMob (Popeye Donkey, Android)
Uygulama `ca-app-pub-7983529419004158~1917127290` · donkeygecis `/8019501214` · donkeyodullugecis `/6921721169` · donkeyodullu `/4215987571`.

## Kaynaklar
- Müzik ve ses efektleri Popeye Mania'dakilerle aynı (özgün beste + SFX Kit CC0).
- Yazı tipleri: Lilita One, Baloo 2, Rubik (OFL, `web/fonts/LICENSE.txt`).

## Kapak ve simge (v0.3)
- Kapak `web/assets/kapak.webp` (1080x2160) ve simge kaynağı `tools/simge/kaynak.png` (1024) oyunun kendi sahnesinden çekildi: `?shot` ile açınca `PD.V` (cam, hero3d, renderer, camera, scene) gelir; `cam.mode = "free"` + `cam.pose = {x, y, d, lx, ly}` sabit kamera verir. Kapaktaki POPEYE / DONKEY yazısı Lilita One ile (menü logosu renkleri) sonradan basıldı.
- Simge: `python3 tools/simge/yap.py tools/simge/kaynak.png` (Android simgeleri, favicon, `tools/simge/simge-512.png` Play simgesi).
