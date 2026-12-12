import type { Text } from "./i18n";
import { ils, type Money } from "./money";

export type Option = { id: string; name: Text; priceDelta: Money; swatch?: string; default?: boolean };
export type OptionGroup = { id: string; name: Text; required: true; options: Option[] };

export type Room = "living" | "bath" | "entry" | "gifts";
export type Art =
  | "bookTower" | "floatingBooks" | "towelU" | "archKeys" | "toothbrushBox" | "uShelf"
  | "showerShelf" | "foldHooks" | "tiltBox" | "phonePocket" | "hookRail" | "sunglassRail"
  | "doorName" | "calliKey" | "nameKey";

/** A name the customer types, printed into the piece. */
export type Personal = { label: Text; hint: Text; max: number; sample: string };

export type Product = {
  id: string;
  slug: string;
  name: Text;
  short: Text;
  description: Text;
  room: Room;
  basePrice: Money;
  material: "PLA" | "PETG";
  mount: Text;
  size: Text;
  art: Art;
  optionGroups: OptionGroup[];
  personal?: Personal;
  available: boolean;
};

export const ROOMS: { id: Room; name: Text }[] = [
  { id: "living", name: { he: "סלון וספרים", ar: "الصالون والكتب" } },
  { id: "bath", name: { he: "אמבטיה", ar: "الحمّام" } },
  { id: "entry", name: { he: "כניסה", ar: "المدخل" } },
  { id: "gifts", name: { he: "מתנות עם שם", ar: "هدايا بالاسم" } },
];

/** One matte color per piece. The swatch also recolors the product drawing. */
export const COLOR_GROUP: OptionGroup = {
  id: "color",
  name: { he: "צבע", ar: "اللون" },
  required: true,
  options: [
    { id: "white", name: { he: "לבן", ar: "أبيض" }, priceDelta: 0, swatch: "#F4F1EC", default: true },
    { id: "sand", name: { he: "חול", ar: "رملي" }, priceDelta: 0, swatch: "#D9C7B1" },
    { id: "taupe", name: { he: "טאופ", ar: "بني رمادي" }, priceDelta: 0, swatch: "#A8978A" },
    { id: "black", name: { he: "שחור", ar: "أسود" }, priceDelta: 0, swatch: "#262424" },
  ],
};

const tape: Text = { he: "סרט דו-צדדי חזק, בלי קידוח", ar: "شريط لاصق قوي على الوجهين، بدون حفر" };
const hiddenScrews: Text = { he: "2 ברגים מוסתרים (כלולים)", ar: "برغيان مخفيان (مرفقان)" };

const nameLabel: Text = { he: "השם להדפסה", ar: "الاسم للطباعة" };

const PAIR = (single: Text, pair: Text, delta: number): OptionGroup => ({
  id: "pack",
  name: { he: "כמה", ar: "كم قطعة" },
  required: true,
  options: [
    { id: "one", name: single, priceDelta: 0, default: true },
    { id: "pair", name: pair, priceDelta: ils(delta) },
  ],
});

export const PRODUCTS: Product[] = [
  {
    id: "p01", slug: "book-tower", art: "bookTower", room: "living", basePrice: ils(169), material: "PLA",
    name: { he: "מגדל הספרים", ar: "برج الكتب" },
    short: { he: "ערימת ספרים שהופכת לפסל", ar: "كومة كتب تصير منحوتة" },
    description: {
      he: "שכבות בצורת זיגזג שמחזיקות 6 עד 10 ספרים לרוחב, כך שהערימה עומדת יציבה ונראית כמו פסל על השולחן או ליד הספה.",
      ar: "طبقات بشكل متعرّج تحمل من 6 إلى 10 كتب بالعرض، فتقف الكومة ثابتة وتبدو كمنحوتة على الطاولة أو بجانب الكنبة.",
    },
    mount: { he: "עומד על השולחן או הרצפה", ar: "يقف على الطاولة أو الأرض" },
    size: { he: "כ-22 × 18 × 60 ס״מ", ar: "حوالي 22 × 18 × 60 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p02", slug: "floating-bookshelf", art: "floatingBooks", room: "living", basePrice: ils(49), material: "PLA",
    name: { he: "מדף ספרים מרחף", ar: "رف الكتب العائم" },
    short: { he: "הספרים נראים תלויים באוויר", ar: "تبدو الكتب معلّقة في الهواء" },
    description: {
      he: "תושבת קטנה שנעלמת מתחת לספר התחתון. מכניסים 4 עד 6 ספרים, והערימה נראית מרחפת על הקיר.",
      ar: "حامل صغير يختفي تحت الكتاب السفلي. تضعون 4 إلى 6 كتب فتبدو الكومة عائمة على الحائط.",
    },
    mount: hiddenScrews,
    size: { he: "עומק 15 ס״מ, לספרים ברוחב עד 17 ס״מ", ar: "عمق 15 سم، لكتب بعرض حتى 17 سم" },
    optionGroups: [
      COLOR_GROUP,
      {
        id: "set", name: { he: "כמות", ar: "العدد" }, required: true,
        options: [
          { id: "one", name: { he: "מדף אחד", ar: "رف واحد" }, priceDelta: 0, default: true },
          { id: "pair", name: { he: "זוג", ar: "زوج" }, priceDelta: ils(40) },
        ],
      },
    ],
    available: true,
  },
  {
    id: "p03", slug: "u-towel-rack", art: "towelU", room: "bath", basePrice: ils(59), material: "PETG",
    name: { he: "מתלה מגבת U", ar: "علّاقة منشفة U" },
    short: { he: "קו רך אחד, מגבת אחת", ar: "خط ناعم واحد، منشفة واحدة" },
    description: {
      he: "מתלה בצורת U עם קצה עגול, למגבת ידיים ליד הכיור או במטבח. עשוי PETG שעומד ברטיבות.",
      ar: "علّاقة بشكل U بطرف مستدير، لمنشفة اليدين بجانب المغسلة أو في المطبخ. من PETG يتحمّل الرطوبة.",
    },
    mount: hiddenScrews,
    size: { he: "כ-20 × 8 ס״מ", ar: "حوالي 20 × 8 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p04", slug: "arch-key-shelf", art: "archKeys", room: "entry", basePrice: ils(99), material: "PLA",
    name: { he: "מדף קשתות למפתחות", ar: "رف الأقواس للمفاتيح" },
    short: { he: "מדף קטן ו-4 ווים ליד הדלת", ar: "رف صغير و4 علّاقات بجانب الباب" },
    description: {
      he: "שלוש קשתות בשכבות, מדף עליון לארנק או לטלפון, וארבעה ווים למפתחות. מקום קבוע לכל מה שיוצא מהכיס.",
      ar: "ثلاثة أقواس متدرّجة، رف علوي للمحفظة أو الهاتف، وأربع علّاقات للمفاتيح. مكان ثابت لكل ما يخرج من الجيب.",
    },
    mount: hiddenScrews,
    size: { he: "כ-28 × 22 ס״מ", ar: "حوالي 28 × 22 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p05", slug: "toothbrush-box", art: "toothbrushBox", room: "bath", basePrice: ils(59), material: "PETG",
    name: { he: "קופסת מברשות שיניים", ar: "علبة فراشي الأسنان" },
    short: { he: "מכסה נפתח, השיש נשאר נקי", ar: "غطاء يُفتح، والسطح يبقى نظيفًا" },
    description: {
      he: "קופסת קיר עם מכסה מתרומם לשתיים עד ארבע מברשות ומשחה. המברשות מוגנות מאבק ומטיפות.",
      ar: "علبة حائط بغطاء يرتفع، لفرشاتين إلى أربع ومعجون. الفراشي محميّة من الغبار والرذاذ.",
    },
    mount: tape,
    size: { he: "כ-16 × 9 × 20 ס״מ", ar: "حوالي 16 × 9 × 20 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p06", slug: "u-floating-shelf", art: "uShelf", room: "living", basePrice: ils(69), material: "PLA",
    name: { he: "מדף U מרחף", ar: "رف U العائم" },
    short: { he: "תלייה נסתרת, בכל אורך", ar: "تعليق مخفي، بأي طول" },
    description: {
      he: "מדף בפרופיל U עם חור מנעול נסתר מאחור, כך שלא רואים שום בורג. לצמחים קטנים, נרות, תמונות.",
      ar: "رف بمقطع U مع فتحة تعليق مخفية من الخلف، فلا يظهر أي برغي. للنباتات الصغيرة والشموع والصور.",
    },
    mount: hiddenScrews,
    size: { he: "עומק 10 ס״מ", ar: "عمق 10 سم" },
    optionGroups: [
      COLOR_GROUP,
      {
        id: "length", name: { he: "אורך", ar: "الطول" }, required: true,
        options: [
          { id: "30", name: { he: "30 ס״מ", ar: "30 سم" }, priceDelta: 0, default: true },
          { id: "45", name: { he: "45 ס״מ", ar: "45 سم" }, priceDelta: ils(20) },
          { id: "60", name: { he: "60 ס״מ", ar: "60 سم" }, priceDelta: ils(30) },
        ],
      },
    ],
    available: true,
  },
  {
    id: "p07", slug: "shower-shelf", art: "showerShelf", room: "bath", basePrice: ils(119), material: "PETG",
    name: { he: "מדף מקלחת מרחף", ar: "رف الدوش العائم" },
    short: { he: "בלי קידוח, חזית חלקה", ar: "بدون حفر، واجهة ناعمة" },
    description: {
      he: "מדף לשמפו ולסבון שנדבק לאריח ונראה כאילו יוצא מהקיר. חזית חלקה, ניקוז מים מתחת, PETG לחום ולרטיבות.",
      ar: "رف للشامبو والصابون يلتصق بالبلاط ويبدو كأنه يخرج من الحائط. واجهة ناعمة، تصريف للماء من تحت، PETG للحرارة والرطوبة.",
    },
    mount: tape,
    size: { he: "כ-30 × 12 ס״מ", ar: "حوالي 30 × 12 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p08", slug: "folding-hooks", art: "foldHooks", room: "entry", basePrice: ils(69), material: "PLA",
    name: { he: "ווים מתקפלים, סט 3", ar: "علّاقات قابلة للطي، طقم 3" },
    short: { he: "הוו נעלם לתוך הקיר כשלא צריך", ar: "تختفي العلّاقة في الحائط عند عدم الحاجة" },
    description: {
      he: "מסגרת בצורת גלולה עם וו שנפתח למטה ונסגר שטוח. לתיקים, למעילים ולמגבות, בלי לבלוט מהקיר.",
      ar: "إطار بشكل كبسولة مع علّاقة تنفتح للأسفل وتنطوي مسطّحة. للحقائب والمعاطف والمناشف، بدون أن تبرز من الحائط.",
    },
    mount: hiddenScrews,
    size: { he: "כל וו כ-4 × 11 ס״מ", ar: "كل علّاقة حوالي 4 × 11 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p09", slug: "tilt-bath-box", art: "tiltBox", room: "bath", basePrice: ils(69), material: "PETG",
    name: { he: "קופסת קיר נפתחת", ar: "علبة حائط تنفتح" },
    short: { he: "החזית נוטה קדימה, הבלגן נעלם", ar: "الواجهة تميل للأمام، والفوضى تختفي" },
    description: {
      he: "קופסה לקיר לצמר גפן, פדים או גומיות. דוחפים את החזית והיא נוטה קדימה, משחררים והיא נסגרת.",
      ar: "علبة حائط للقطن والأقراص أو ربطات الشعر. تدفعون الواجهة فتميل للأمام، وتتركونها فتنغلق.",
    },
    mount: tape,
    size: { he: "כ-10 × 8 × 14 ס״מ", ar: "حوالي 10 × 8 × 14 سم" },
    optionGroups: [COLOR_GROUP, PAIR({ he: "קופסה אחת", ar: "علبة واحدة" }, { he: "זוג קופסאות", ar: "علبتان" }, 10)], available: true,
  },
  {
    id: "p10", slug: "phone-pocket", art: "phonePocket", room: "living", basePrice: ils(49), material: "PLA",
    name: { he: "כיס טלפון לקיר", ar: "جيب الهاتف للحائط" },
    short: { he: "הכבל עובר מאחור ולא נראה", ar: "يمر الكابل من الخلف ولا يظهر" },
    description: {
      he: "כיס בצורת גלולה ליד המיטה או השקע. הטלפון נטען בפנים, והכבל עובר בתעלה נסתרת מאחור.",
      ar: "جيب بشكل كبسولة بجانب السرير أو المقبس. يُشحن الهاتف بداخله، ويمر الكابل في قناة مخفية من الخلف.",
    },
    mount: tape,
    size: { he: "כ-9 × 3 × 15 ס״מ", ar: "حوالي 9 × 3 × 15 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p11", slug: "hook-rail", art: "hookRail", room: "entry", basePrice: ils(89), material: "PETG",
    name: { he: "מסילת 5 ווים", ar: "سكة 5 علّاقات" },
    short: { he: "קו נקי, הברגים מוסתרים", ar: "خط نظيف، البراغي مخفية" },
    description: {
      he: "מסילה אחת עם חמישה ווים עגולים למעילים, תיקים וכובעים. הברגים מוסתרים מאחורי פס שנלחץ למקום.",
      ar: "سكة واحدة بخمس علّاقات مستديرة للمعاطف والحقائب والقبعات. البراغي مخفية خلف شريط يُضغط في مكانه.",
    },
    mount: hiddenScrews,
    size: { he: "כ-50 × 6 ס״מ", ar: "حوالي 50 × 6 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p12", slug: "sunglasses-rail", art: "sunglassRail", room: "entry", basePrice: ils(69), material: "PLA",
    name: { he: "מסילת משקפי שמש", ar: "سكة نظارات الشمس" },
    short: { he: "4 משקפיים מוכנים ליד הדלת", ar: "4 نظارات جاهزة بجانب الباب" },
    description: {
      he: "מסילה דקה שמחזיקה ארבעה זוגות משקפיים בגובה העיניים, בלי שריטות ובלי מגירה מבולגנת.",
      ar: "سكة رفيعة تحمل أربعة أزواج من النظارات على مستوى النظر، بدون خدوش وبدون درج فوضوي.",
    },
    mount: hiddenScrews,
    size: { he: "כ-40 × 5 ס״מ", ar: "حوالي 40 × 5 سم" },
    optionGroups: [COLOR_GROUP], available: true,
  },
  {
    id: "p13", slug: "door-frame-name", art: "doorName", room: "gifts", basePrice: ils(59), material: "PLA",
    name: { he: "שם על משקוף הדלת", ar: "اسم على إطار الباب" },
    short: { he: "השם של הילד מעל דלת החדר", ar: "اسم الطفل فوق باب غرفته" },
    description: {
      he: "אותיות מחוברות שיושבות על המשקוף, כאילו השם מציץ מעל הדלת. מתנה אישית לחדר ילדים, בכל צבע מהרשימה.",
      ar: "حروف متصلة تجلس على إطار الباب كأن الاسم يطلّ من فوقه. هدية شخصية لغرفة الأطفال، بأي لون من القائمة.",
    },
    mount: tape,
    size: { he: "גובה אותיות כ-8 ס״מ, עד 8 אותיות", ar: "ارتفاع الحروف حوالي 8 سم، حتى 8 حروف" },
    optionGroups: [COLOR_GROUP],
    personal: { label: nameLabel, hint: { he: "עד 8 אותיות, בעברית, ערבית או אנגלית", ar: "حتى 8 حروف، بالعربية أو العبرية أو الإنجليزية" }, max: 8, sample: "Noa" },
    available: true,
  },
  {
    id: "p14", slug: "calligraphy-keychain", art: "calliKey", room: "gifts", basePrice: ils(35), material: "PLA",
    name: { he: "מחזיק מפתחות בקליגרפיה ערבית", ar: "ميدالية اسم بالخط العربي" },
    short: { he: "השם בכתב ערבי יפה, ביד", ar: "الاسم بخط عربي جميل، في اليد" },
    description: {
      he: "השם שלך בקליגרפיה ערבית, מודפס כחתיכה אחת עם טבעת. מתנה קטנה ואישית, וזוג במחיר מיוחד.",
      ar: "اسمك بالخط العربي، مطبوع كقطعة واحدة مع حلقة. هدية صغيرة وشخصية، والزوج بسعر خاص.",
    },
    mount: { he: "עם טבעת מתכת למפתחות", ar: "مع حلقة معدنية للمفاتيح" },
    size: { he: "כ-7 × 3 ס״מ", ar: "حوالي 7 × 3 سم" },
    optionGroups: [COLOR_GROUP, PAIR({ he: "אחד", ar: "واحدة" }, { he: "שניים (59 ₪)", ar: "اثنتان (59 ₪)" }, 24)],
    personal: { label: nameLabel, hint: { he: "שם אחד בערבית, עד 10 אותיות", ar: "اسم واحد بالعربية، حتى 10 حروف" }, max: 10, sample: "نور" },
    available: true,
  },
  {
    id: "p15", slug: "name-keychain", art: "nameKey", room: "gifts", basePrice: ils(29), material: "PLA",
    name: { he: "מחזיק מפתחות עם שם", ar: "ميدالية مفاتيح بالاسم" },
    short: { he: "שם עם מסגרת, מתנה קטנה", ar: "اسم بإطار، هدية صغيرة" },
    description: {
      he: "השם מודפס עם מסגרת סביבו, בעברית, ערבית או אנגלית. מתאים גם להזמנות גדולות לאירועים.",
      ar: "الاسم مطبوع مع إطار حوله، بالعربية أو العبرية أو الإنجليزية. مناسب أيضاً للطلبات الكبيرة للمناسبات.",
    },
    mount: { he: "עם טבעת מתכת למפתחות", ar: "مع حلقة معدنية للمفاتيح" },
    size: { he: "כ-6 × 2.5 ס״מ", ar: "حوالي 6 × 2.5 سم" },
    optionGroups: [COLOR_GROUP],
    personal: { label: nameLabel, hint: { he: "עד 10 אותיות", ar: "حتى 10 حروف" }, max: 10, sample: "Lina" },
    available: true,
  },
];

export const CATALOG: Record<string, Product> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

export function productBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function defaultChoices(product: Product): { groupId: string; optionId: string }[] {
  return product.optionGroups.map((g) => ({
    groupId: g.id,
    optionId: (g.options.find((o) => o.default) ?? g.options[0]).id,
  }));
}
