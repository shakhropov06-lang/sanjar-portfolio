# 🚗 HAQIQIY MASHINA MODELINI QO'SHISH

## Tezkor yo'l (5 daqiqa):

### 1️⃣ Sketchfab.com dan yuklab olish:

**BMW M4 (Tavsiya qilinadi!):**
1. Ushbu linkni oching: https://sketchfab.com/3d-models/bmw-m4-competition-m-package-2f5795fc31ab4a84bfd11fec3b6f12a7
2. "Download 3D Model" tugmasini bosing
3. "glTF Binary (.glb)" formatini tanlang
4. Yuklab oling
5. Faylni `sanjar-portfolio/public/models/cars/bmw-m4.glb` deb saqlang
6. `npm run dev` ni restart qiling

**Yoki boshqa sport mashina:**
1. https://sketchfab.com/search?features=downloadable&licenses=322a749bcfa841b29dff1e8a1bb74b0b&q=sports+car&type=models
2. CC-BY yoki CC0 license bilan mashinani toping
3. GLB formatda yuklab oling
4. `sanjar-portfolio/public/models/cars/sports-car.glb` deb saqlang

### 2️⃣ Tugmachalar:

```bash
# Mashinani qo'shganingizdan keyin:
cd sanjar-portfolio
npm run dev
```

Sahifani yangilang va yangi mashina avtomatik yuklanadi! 🎉

## 📋 Qo'shimcha ma'lumot:

### Qaysi formatlar ishlaydi:
- ✅ `.glb` - ENG YAXSHI (compressed, tez)
- ✅ `.gltf` - Ishlaydi (kattaroq)

### File nomi muhim (priority order):
1. `sports-car.glb` ← ENG YUQORI
2. `racing-car.glb`
3. `bmw-m4.glb`
4. `bmw.glb`
5. `lamborghini.glb`
6. `car.glb`
7. Boshqa `.glb` fayllar

### Performance:
- File hajmi: < 5MB (tezroq)
- Polygonlar: < 100K (smooth)
- Texturalar: 2K yoki pastroq

### Agar mashina ko'rinmasa:
1. Browser consoleni oching (F12)
2. "🚗 Found car model:" yoki error ni qidiring
3. File nomi to'g'rimi tekshiring
4. File format `.glb` ekanligini tekshiring

## 🎨 Mashina rangi:

Agar mashina rangini o'zgartirmoqchi bo'lsangiz:
`components/CarModel.tsx` → line 30 → `color.setHex(0xFF4444)` ni o'zgartiring

Ranglar:
- `0xFF4444` - Qizil
- `0x4444FF` - Moviy  
- `0xFFFF00` - Sariq
- `0x000000` - Qora
- `0xFFFFFF` - Oq

## ❓ Yordam kerakmi?

AssetManager avtomatik ishlaydi:
1. Local fayllarni izlaydi
2. Topilmasa CDN dan yuklab oladi (yuk mashinasi)
3. Fallback - oddiy procedural mashina

Hozir ishlayotgan versiya: **CDN Milk Truck** (o'z mashinangizni qo'shishingiz mumkin!)
