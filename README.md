# ModaLab

[3D kiyim ustaxonasini ochish](https://ghorror664-crypto.github.io/modalab/)

ModaLab’da futbolka yoki hudining bichimi, rangi va naqshini o‘zgartirasiz. Old va orqa tomonga alohida rasm, matn va chizma qo‘shib, eskiz tayyorlaysiz.

## Boshqarish

| Amal | Telefon | Kompyuter |
| --- | --- | --- |
| Kiyimni aylantirish | «3D»da barmoq bilan suring | Sichqoncha bilan torting yoki model tanlanganda yo‘nalish tugmalarini bosing |
| Yaqinlashtirish | «Aylantirish»da ikki barmoqni oching | Sichqoncha g‘ildiragi |
| Ko‘rinishni surish | Ikki barmoq bilan birga suring | Shift bilan torting |
| Bichimni o‘zgartirish | «Kiyim» → «Qo‘lda sozlash» va tutqichlarni torting | Tutqichni torting yoki tanlab yo‘nalish tugmalarini bosing |
| Yozuv yoki bezak | Bir barmoq bilan suring, ikki barmoq bilan burang va o‘lchamini o‘zgartiring | Surib joylashtiring. Burchak va o‘lchamni panelda belgilang |
| Chizish | «Chizish» bo‘limida kiyim ustida chizing | Sichqoncha bilan chizing |
| Ko‘rinishni tiklash | «Aylantirish» rejimida ikki marta teging | Nishon belgisini bosing |

«Saqlash» bo‘limida old va orqa ko‘rinishni izoh bilan birga 2000 × 1480 PNG faylga yoki tanlangan 3D ko‘rinishni 1600 × 1600 PNG faylga yuklash mumkin. «Eskizlarim» nusxani shu brauzerda saqlaydi. Eski 2D eskizlar ham ochiladi. Rasmlar qurilmangizda qoladi.

Bu vizual eskiz. Haqiqiy kiyim uchun mato va aniq o‘lchamlarni tikuvchi bilan kelishing. Sayt buyurtma va to‘lov qabul qilmaydi.

## Mahalliy ishga tushirish

Papka ichida `python -m http.server 8080` buyrug‘ini ishga tushiring. Brauzerda `http://localhost:8080/` sahifasini oching. GitHub Pages statik fayllarni bevosita saytdan ko‘rsatadi.

- `garment.js` futbolka va hudi yuzalarini, ularning shakli, burmalari va ikkita tekstura xaritasini tuzadi.
- `view3d.js` WebGL orqali modelni chizadi va kursor tegib turgan uchburchakni aniqlaydi. WebGL ishlamasa, shu geometriyani protsessor orqali chizadi.
- `studio.js` dizayn holati, imo-ishoralar, chizish, saqlash va PNG eksportini boshqaradi.

Kiyim va gul teksturalari loyiha uchun sun’iy intellekt yordamida tayyorlangan. Bodoni Moda va Hanken Grotesk shriftlarining litsenziyalari repozitoriyda keltirilgan.
