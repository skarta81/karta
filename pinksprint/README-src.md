# ספרינט ורוד — קוד המקור

משחק ריצה בעברית. הקוד כאן הוא המקור; `index.html` שבתיקייה הראשית הוא הבאנדל הבנוי.

## מה לא נכלל במכוון
- **תמונות פרטיות** — `photos/` ו-`privatePhotos.ts` (הקובץ כאן הוא stub ריק). להבנייה עם תמונות צריך למלא data-URIs.
- **שער הסיסמה** — `gate_snippet.html` והמנגנון שמקודד את האתר הוסרו; `build.mjs` מייצר עמוד בלי שער.
- **קוד הניהול** — ה-hash ב-`Admin.tsx` אופס (`ADMIN_HASH=0`).

## בנייה
```
cd build
npm install
node build.mjs
```

## מבנה
- `engine.ts` — פיזיקה: קפיצה, כיפוף, התנגשות, גגות
- `runner3d.ts`, `wardrobe3d.ts` — תלת-ממד
- `art.ts`, `copArt.ts`, `CopCut.tsx` — ציור 2D ותקריבי השוטרת
- `App.tsx`, `data.ts`, `Admin.tsx`, `style.css`
