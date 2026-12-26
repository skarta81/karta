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
- **טבלת שיאים משותפת** — השיאים נשמרים תמיד ב-localStorage במכשיר. הטבלה המשותפת היא
  **סל Pantry** (getpantry.cloud, בלי טוקן ובלי חשבון): `GET /apiv1/pantry/<id>/basket/scores`
  קורא את התוכן, ו-`POST` לאותו כתובת מחליף את כל הסל (לכן הלקוח מסטריפ `_metadata`, שומר שדות
  אחרים אם יש, וכותב את הרשומות אחרי מיזוג עם מה שבמכשיר). ברירת המחדל מוגדרת ב-`build.mjs`
  (`PS_SCORES_PANTRY` / `PS_SCORES_BASKET`, ברירת מחדל `a96c55e6-aa7f-4579-ba96-a4530807724b` /
  `scores`); CORS פתוח (`*`), ולכן הדף הסטטי כותב ישירות מהדפדפן. אין שום סוד בבאנדל: מזהה הסל
  ציבורי בכוונה, וכל מי שיש לו אותו יכול לקרוא ולערוך שיאים (זו הפשרה המאושרת, ADR D10). שימו לב: Pantry מגביל
  ל~3 בקשות ב-10 שנ׳ ומחזיר 429 בלי כותרות CORS (בדפדפן זה נראה כדחיית fetch), ולכן הלקוח מנסה שוב עם השהיה.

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
- `npcs.ts` — המטיילות הדקורטיביות בצד המסלול („החיפושית המופלאה”, „הישרדות”): אותו מידע משמש את 3D ואת 2D
- `quality.ts` — דרגות האיכות של הבמה התלת-ממדית (ראו למטה)
- `art.ts`, `copArt.ts`, `CopCut.tsx` — ציור 2D ותקריבי השוטרת
- `App.tsx`, `data.ts`, `Admin.tsx`, `style.css`, `debug.ts`

## דרגות איכות (שדרוג הגרפיקה)
`quality.ts` קובע כמה הבמה התלת-ממדית מורשית לבזבז במכשיר: תקרת DPR (`renderScale` 2 / 1.5 / 1.0),
תקרת פיקסלים לקנבס, צל־מפה על השמש (1024²/512²/כבוי), `MeshPhysicalMaterial` עם clearcoat למשטחי הגיבור,
הילות additive, וטבעת bloom אופציונלית (כבויה כברירת מחדל — היא הדבר היחיד שעולה זמן GPU אמיתי).
ברירת המחדל נגזרת ממחלקת המכשיר (`deviceMemory`/מספר ליבות בטלפון) ואפשר לעקוף אותה בלי לבנות מחדש:
`?q=low|mid|high`, `localStorage['pink-sprint.quality.v1']`, או `window.__psQuality` (תפר בדיקה).
ל-bloom יש מתג משלו: `?bloom=1`, `localStorage['pink-sprint.quality.v1.bloom']=1`, `window.__psBloom`.
הדרגה הפעילה נכתב ל-`data-quality` על קנבס ה-3D.
