# موقع LiTL Lab

موقع ثابت (HTML وCSS وJavaScript) بدون أي خطوة بناء. كل صفحة ملف مستقل:

| الملف | المحتوى |
|---|---|
| `index.html` | الرئيسية: المهمة، الأخبار، معرض الصور |
| `team.html` | الفريق والخريجون |
| `research.html` | المشاريع البحثية |
| `publications.html` | قائمة الأبحاث |
| `contact.html` | التواصل |
| `images/` | الصور |
| `style.css` | الألوان والخطوط والتنسيق |
| `js/site.js` | خطوط الواجهة والقائمة وفلتر الأبحاث |
| `js/logo.js` | افتتاحية تجميع الشعار وقسم قصة الشعار |
| `js/voice.js` | نموذج الصوت التفاعلي |
| `js/projects.js` | الرسومات المتحركة للمشاريع |

## النشر على GitHub Pages

1. أنشئ repository عام باسم `little-lab` وارفع كل الملفات إلى فرع `main`.
2. من Settings ثم Pages اختر: Deploy from a branch، ثم `main` و`/ (root)`.
3. بعد دقائق يظهر الموقع على `https://USERNAME.github.io/little-lab/`.

## ربط little-lab.com

1. من Settings ثم Pages اكتب `little-lab.com` في خانة Custom domain واحفظ.
2. عند شركة الدومين أضف سجلات DNS:
   - أربعة سجلات `A` للاسم `@`: `185.199.108.153` و`185.199.109.153` و`185.199.110.153` و`185.199.111.153`
   - سجل `CNAME` للاسم `www` بقيمة `USERNAME.github.io`
3. بعد أن يتحقق GitHub من الدومين فعّل Enforce HTTPS.

## تعديلات شائعة

- **صورة Asude:** ضع الصورة في `images/asude.jpg`، ثم في `team.html` غيّر `placeholder.svg` بجانب اسمها إلى `asude.jpg`.
- **بحث جديد:** انسخ عنصر `<li>` كاملاً في `publications.html` وعدّل نصه. خاصية `data-topics` تحدد الفلتر: `voice` أو `swallowing` أو `speech`.

## قبل النشر الرسمي

الموقع مسودة ومخفي عن محركات البحث. عند النشر احذف سطر `<meta name="robots" content="noindex, nofollow">` من كل صفحات HTML.
