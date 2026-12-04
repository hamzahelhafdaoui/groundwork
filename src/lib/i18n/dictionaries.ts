export type Locale = "en" | "ar";

export const dictionaries = {
  en: {
    appName: "Groundwork",
    tagline: "Organize. Learn. Support one another.",
    nav: {
      home: "Home",
      explore: "Explore",
      compose: "Compose",
      notifications: "Notifications",
      messages: "Messages",
      articles: "Articles",
      videos: "Videos",
      mutualAid: "Mutual Aid",
      training: "Training Rooms",
      library: "PDF Library",
      profile: "Profile",
      bookmarks: "Bookmarks",
      settings: "Settings",
      more: "More",
    },
    feed: {
      following: "Following",
      discover: "Discover",
      mutualAid: "Mutual Aid",
      tags: "Tags",
      emptyFollowing: "Follow people to build your chronological timeline.",
      emptyDiscover: "No recommendations yet. Adjust interests in Settings.",
      emptyTags: "Follow hashtags in Settings to build a tag stream.",
      why: "Why am I seeing this?",
      showLess: "Show less of this",
    },
    auth: {
      signIn: "Sign in",
      signUp: "Create account",
      email: "Email",
      password: "Password",
      handle: "Handle",
      displayName: "Display name",
      passkey: "Sign in with passkey",
    },
    compose: {
      placeholder: "What is happening in your community?",
      post: "Post",
      thread: "Thread",
      remaining: "characters left",
      cw: "Content warning",
    },
    messages: {
      unavailable:
        "Encrypted messaging requires a Matrix homeserver. Configure MATRIX_HOMESERVER_URL to enable.",
      e2eeDefault: "Direct messages are end-to-end encrypted by default.",
    },
    training: {
      unavailable:
        "Live training rooms require LiveKit. Configure LIVEKIT_URL and API credentials.",
      live: "Live",
      privateE2eeRefuse:
        "Private room encryption is required. Connection refused — no silent downgrade.",
    },
    privacy: {
      title: "Privacy overview",
    },
  },
  ar: {
    appName: "Groundwork",
    tagline: "نظّموا. تعلّموا. ادعموا بعضكم.",
    nav: {
      home: "الرئيسية",
      explore: "استكشاف",
      compose: "كتابة",
      notifications: "الإشعارات",
      messages: "الرسائل",
      articles: "المقالات",
      videos: "الفيديو",
      mutualAid: "التكافل",
      training: "غرف التدريب",
      library: "مكتبة PDF",
      profile: "الملف",
      bookmarks: "المحفوظات",
      settings: "الإعدادات",
      more: "المزيد",
    },
    feed: {
      following: "المتابَعون",
      discover: "اكتشاف",
      mutualAid: "التكافل",
      tags: "الوسوم",
      emptyFollowing: "تابعوا حسابات لبناء خط زمني زمني حقيقي.",
      emptyDiscover: "لا توصيات بعد. عدّلوا الاهتمامات من الإعدادات.",
      emptyTags: "تابعوا الوسوم من الإعدادات لبناء بث الوسوم.",
      why: "لماذا أرى هذا؟",
      showLess: "أظهر أقل من هذا",
    },
    auth: {
      signIn: "تسجيل الدخول",
      signUp: "إنشاء حساب",
      email: "البريد",
      password: "كلمة المرور",
      handle: "المعرّف",
      displayName: "الاسم الظاهر",
      passkey: "الدخول بمفتاح مرور",
    },
    compose: {
      placeholder: "ماذا يحدث في مجتمعكم؟",
      post: "نشر",
      thread: "سلسلة",
      remaining: "حرف متبقٍ",
      cw: "تحذير محتوى",
    },
    messages: {
      unavailable:
        "الرسائل المشفّرة تتطلب خادم Matrix. اضبطوا MATRIX_HOMESERVER_URL.",
      e2eeDefault: "الرسائل المباشرة مشفّرة طرفًا لطرف افتراضيًا.",
    },
    training: {
      unavailable:
        "غرف التدريب تتطلب LiveKit. اضبطوا LIVEKIT_URL وبيانات الاعتماد.",
      live: "مباشر",
      privateE2eeRefuse:
        "التشفير مطلوب للغرف الخاصة. رُفض الاتصال — دون تخفيض صامت.",
    },
    privacy: {
      title: "نظرة على الخصوصية",
    },
  },
} as const;

type EnDict = (typeof dictionaries)["en"];
/** Structural dictionary type so EN/AR both assign cleanly */
export type Dictionary = {
  [K in keyof EnDict]: EnDict[K] extends string
    ? string
    : { [P in keyof EnDict[K]]: string };
};

export function getDictionary(locale: string): Dictionary {
  if (locale === "ar") return dictionaries.ar as Dictionary;
  return dictionaries.en as Dictionary;
}

export function dirFor(locale: string): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}
