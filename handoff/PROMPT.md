# הוראות לשיחה בתוך פרויקט האתר (הדבק את כל הקובץ הזה ל־Claude בפרויקט)

המשימה: להוסיף לאתר כלי עצמאי, "בוחר כלי בונסאי", כדף סטטי בכתובת `/pot-picker/`, עם קישור נסתר בתפריט.

## הקובץ
`public/pot-picker/index.html` (מצורף לחבילה). זה קובץ HTML בודד, בלי תלויות ובלי build. הוא רץ כולו בדפדפן, ולא שולח תמונות לשום מקום.
**אל תערוך אותו, אל תעביר אותו דרך Vite ואל תמיר אותו ל־React.** רק להעתיק כמו שהוא.

## צעדים
1. ודא שיש `public/` בשורש הפרויקט (ליד `index.html` של Vite ו־`package.json`). אם אין, צור. אל תשים בתוך `src/`.
2. העתק את הקובץ ל־`public/pot-picker/index.html`.
3. בדוק ש־`npm run build` מעתיק אותו: אחרי ה־build חייב להיות `dist/pot-picker/index.html`.
4. אם האתר מוגש כ־SPA עם `not_found_handling: single-page-application` (Cloudflare `wrangler.jsonc`) או rewrite של כל נתיב ל־`index.html`, ודא ש־`/pot-picker/` מוגש כקובץ הסטטי ולא נבלע ע"י הראוטר. קובץ סטטי קיים אמור לקבל קדימות. אם לא, הוסף חריג לנתיב הזה.
5. קישור נסתר בתפריט, ב־`SiteHeader.tsx` (או הקומפוננטה של הכותרת). הקישור מוסתר מכל מבקר. מופיע רק אחרי שפותחים עמוד כלשהו עם `?preview=1` (נשמר ב־localStorage; `?preview=0` מכבה). קישור רגיל `<a href="/pot-picker/">` (לא דרך הראוטר הפנימי), בדסקטופ ובמובייל:

```tsx
function usePreview(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('preview');
      if (q === '1') localStorage.setItem('oy_preview', '1');
      if (q === '0') localStorage.removeItem('oy_preview');
      setOn(localStorage.getItem('oy_preview') === '1');
    } catch { setOn(false); }
  }, []);
  return on;
}
// בתוך SiteHeader: const preview = usePreview();
// ברשימת הקישורים (nav) בדסקטופ ובתפריט המובייל, אחרי NAV.map:
// {preview ? <a href="/pot-picker/" style={...כמו שאר הקישורים}>בחירת כלי</a> : null}
```

6. הרץ `npm run typecheck` ו־`npm run build`, ובדוק עם `npm run preview` ש־`/pot-picker/` נפתח ושהאתר הרגיל לא נשבר.
7. אל תמזג ל־main ואל תיצור PR בלי אישור שלי. דחוף לענף נפרד ותן לי את כתובת התצוגה המקדימה.

## מה לא לעשות
- לא לשנות את תוכן הכלי, לא להוסיף לו תלויות, לא להכניס אותו לראוטר או לקומפוננטות React.
- לא לחשוף את הקישור בתפריט לכולם.

## בדיקה בדפדפן
פתח `/pot-picker/`, לחץ "הדגמה מסומנת": צריך להופיע עץ עם כלי, בלי שגיאות בקונסול. הכלי טוען פונטים מ־Google Fonts, וגם בלעדיהם הוא עובד.
