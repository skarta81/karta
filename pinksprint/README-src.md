# ספרינט ורוד — קוד המקור

משחק ריצה בעברית. הקוד כאן הוא המקור; `index.html` שבתיקייה הראשית הוא הבאנדל הבנוי.

## מה לא נכלל במכוון
- **תמונות פרטיות** — `photos/` ו-`privatePhotos.ts` (הקובץ כאן הוא stub ריק). להבנייה עם תמונות צריך למלא data-URIs.
- **קוד הניהול** — אין קוד ואין hash בקוד המקור. `build.mjs` מגלגל digest (FNV-1a עם מלח, 48000 סבבים)
  של קוד שהתקבל מהסביבה: `PS_ADMIN_CODE=… node build.mjs`, או קובץ `game-source/adminCode.local` (ב-.gitignore).
  בלי קוד ה-digest הוא `0`, שום קלט לא מתאים, והפאנל פשוט לא נגיש.
- **תמונת המקור של השוטרת** — לא מוטמעת בעמוד (`adminPhoto.ts` כאן הוא stub ריק). אם קיים
  `game-source/photos/policewoman.jpg` הבנייה מעתיקה אותו לצד `index.html` והפאנל טוען אותו רק כשפותחים אותו;
  אחרת הפאנל מציג שהתמונה אינה זמינה בגרסה הזאת.
- **שער הסיסמה** — `gate_snippet.html` והמנגנון שמקודד את האתר הוסרו; `build.mjs` מייצר עמוד בלי שער.
- **טבלת שיאים משותפת** — השיאים נשמרים תמיד ב-localStorage במכשיר. כשמוגדר מאגר משותף
  (ברירת מחדל `skarta81/pinksprint-scores`, קובץ `scores.json`), המשחק קורא אותו מ-
  `raw.githubusercontent.com` ומצרף אליו שיאים דרך GitHub Contents API. אסימון הכתיבה (fine-grained PAT,
  הרשאת Contents על מאגר השיאים בלבד) אינו בקוד: `PS_SCORES_TOKEN=…` או `game-source/scoresToken.local`
  (ב-.gitignore). בלי אסימון הטבלה לקריאה בלבד והשמירה נשארת במכשיר. אסימון בדף סטטי ניתן לחילוץ —
  לכן המאגר חייב להכיל רק את השיאים (במקרה הגרוע מישהו יערוך שיאים).

## כלי בדיקה (כבויים בפרודקשן)
ה-mirrors ב-`data-*` על הקנבסים וה-hooks על `window` (`__psDebug`, `__psMusicState`, `__psMusicTracks`)
נדלפים רק אם העמוד נטען עם `window.__psDebugOn = true` (הדפדפן-בדיקות עושה את זה ב-init script).
בלי זה אין `JSON.stringify` לכל פריים ואין קריאות debug בלולאת הרינדור.

## בנייה
```
cd build
npm install
PS_ADMIN_CODE=… node build.mjs
```

## מבנה
- `engine.ts` — פיזיקה: קפיצה, כיפוף, התנגשות, גגות
- `runner3d.ts`, `wardrobe3d.ts` — תלת-ממד
- `art.ts`, `copArt.ts`, `CopCut.tsx` — ציור 2D ותקריבי השוטרת
- `App.tsx`, `data.ts`, `Admin.tsx`, `style.css`, `debug.ts`
