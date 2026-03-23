# EVOS Clone Demo

Bu loyiha faqat **HTML5 + CSS3 + Vanilla JavaScript** yordamida yozilgan va ma'lumotlar **localStorage** orqali ishlaydi.

## Sahifalar

- `index.html` — mijoz sahifasi
- `admin.html` — admin panel
- `courier.html` — kuryer paneli

## Imkoniyatlar

- 66 ta menyu elementi
- 128 ta hamkor kartasi
- 3 til: UZ / RU / EN
- localStorage asosida savatcha, buyurtma va status boshqaruvi
- admin panelda taom qo‘shish / tahrirlash / o‘chirish
- buyurtmalarni kuryerga biriktirish
- kuryer registratsiyasi va admin tasdig‘i
- 2-bosqichli kirishning demo oqimi
- parollarni plain-text emas, hash ko‘rinishida tekshirish
- ketma-ket xato kirishlarda vaqtinchalik bloklash

## Muhim xavfsizlik eslatmasi

Bu loyiha **statik frontend** hisoblanadi. Shuning uchun:

- haqiqiy maxfiy tokenlarni frontend ichiga qo‘yish mumkin emas;
- haqiqiy production darajadagi sir saqlash uchun backend kerak bo‘ladi;
- Telegram bot token, API key va boshqa secretlar kodga qo‘shilmasligi kerak.

Agar oldingi testlarda plain-text parollar localStorage ichida saqlangan bo‘lsa, yangi versiya ularni avtomatik ravishda hash ko‘rinishiga migratsiya qiladi.

## Ishga tushirish

Fayllarni oddiy brauzerda ochish mumkin. Eng yaxshi natija uchun lokal serverda ishga tushiring.
