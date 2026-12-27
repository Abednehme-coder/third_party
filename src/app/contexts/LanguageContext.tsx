import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Language = "ar" | "en" | "fr";

export const LANGUAGES: { code: Language; label: string; short: string }[] = [
  { code: "ar", label: "العربية", short: "AR" },
  { code: "en", label: "English", short: "EN" },
  { code: "fr", label: "Français", short: "FR" },
];

export const LOGIN_STRINGS: Record<Language, {
  title: string;
  subtitle: string;
  username: string;
  password: string;
  submit: string;
  submitting: string;
  errorInvalid: string;
  errorGeneric: string;
  sessionExpired: string;
}> = {
  ar: {
    title: "بوابة مزودي الخدمة",
    subtitle: "بلدية صيدا — الخدمات الطبية",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    submit: "تسجيل الدخول",
    submitting: "جاري تسجيل الدخول…",
    errorInvalid: "بيانات الدخول غير صحيحة",
    errorGeneric: "حدث خطأ، حاول مجدداً",
    sessionExpired: "انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً",
  },
  en: {
    title: "Service Provider Portal",
    subtitle: "Municipality of Saida — Health Services",
    username: "Username",
    password: "Password",
    submit: "Sign In",
    submitting: "Signing in…",
    errorInvalid: "Invalid credentials",
    errorGeneric: "An error occurred, please try again",
    sessionExpired: "Your session has expired, please sign in again",
  },
  fr: {
    title: "Portail Prestataire",
    subtitle: "Municipalité de Saïda — Services de santé",
    username: "Nom d'utilisateur",
    password: "Mot de passe",
    submit: "Se connecter",
    submitting: "Connexion en cours…",
    errorInvalid: "Identifiants invalides",
    errorGeneric: "Une erreur s'est produite, veuillez réessayer",
    sessionExpired: "Votre session a expiré, veuillez vous reconnecter",
  },
};

export const DASHBOARD_STRINGS: Record<Language, {
  title: string;
  logout: string;
  changePassword: string;
  changePasswordTitle: string;
  currentPassword: string;
  newPassword: string;
  changePasswordSubmit: string;
  changePasswordSuccess: string;
  searchPlaceholder: string;
  filterAll: string;
  filterPending: string;
  filterOpen: string;
  filterClosed: string;
  loading: string;
  loadError: string;
  empty: string;
  paymentLabel: string;
  cooperative: string;
  insurance: string;
  handover: string;
  handoverLoading: string;
  handoverSuccess: string;
  handoverDate: string;
  paymentMode: string;
  markPaid: string;
  markPaidSuccess: string;
  insuranceDone: string;
  cooperativePaid: string;
  directExaminationNote: string;
  errorGeneric: string;
}> = {
  ar: {
    title: "لوحة التكليفات",
    logout: "تسجيل الخروج",
    changePassword: "تغيير كلمة المرور",
    changePasswordTitle: "تغيير كلمة المرور",
    currentPassword: "كلمة المرور الحالية",
    newPassword: "كلمة المرور الجديدة",
    changePasswordSubmit: "حفظ",
    changePasswordSuccess: "تم تغيير كلمة المرور بنجاح",
    searchPlaceholder: "بحث برقم المرجع…",
    filterAll: "الكل",
    filterPending: "في الانتظار",
    filterOpen: "مفتوح",
    filterClosed: "مغلق",
    loading: "جاري التحميل…",
    loadError: "حدث خطأ أثناء تحميل البيانات",
    empty: "لا توجد تكليفات",
    paymentLabel: "طريقة الدفع:",
    cooperative: "تعاوني",
    insurance: "تأمين",
    handover: "تسليم",
    handoverLoading: "جاري…",
    handoverSuccess: "تم تسليم العنصر بنجاح",
    handoverDate: "تاريخ التسليم:",
    paymentMode: "طريقة الدفع:",
    markPaid: "تسجيل الدفع",
    markPaidSuccess: "تم تسجيل الدفع",
    insuranceDone: "تأمين — منتهي",
    cooperativePaid: "تعاوني — مدفوع",
    directExaminationNote: "فحص مضاف مباشرة من البلدية. لا يُسجَّل إجراؤه في هذه البوابة.",
    errorGeneric: "حدث خطأ",
  },
  en: {
    title: "Assignments Dashboard",
    logout: "Logout",
    changePassword: "Change Password",
    changePasswordTitle: "Change Password",
    currentPassword: "Current Password",
    newPassword: "New Password",
    changePasswordSubmit: "Save",
    changePasswordSuccess: "Password changed successfully",
    searchPlaceholder: "Search by reference number…",
    filterAll: "All",
    filterPending: "Pending",
    filterOpen: "Open",
    filterClosed: "Closed",
    loading: "Loading…",
    loadError: "Failed to load data",
    empty: "No assignments",
    paymentLabel: "Payment method:",
    cooperative: "Cooperative",
    insurance: "Insurance",
    handover: "Handover",
    handoverLoading: "Processing…",
    handoverSuccess: "Item handed over successfully",
    handoverDate: "Handover date:",
    paymentMode: "Payment method:",
    markPaid: "Mark Payment Received",
    markPaidSuccess: "Payment recorded",
    insuranceDone: "Insurance — closed",
    cooperativePaid: "Cooperative — paid",
    directExaminationNote: "Examination added directly by the municipality. This portal does not record its completion.",
    errorGeneric: "An error occurred",
  },
  fr: {
    title: "Tableau des missions",
    logout: "Déconnexion",
    changePassword: "Changer le mot de passe",
    changePasswordTitle: "Changer le mot de passe",
    currentPassword: "Mot de passe actuel",
    newPassword: "Nouveau mot de passe",
    changePasswordSubmit: "Enregistrer",
    changePasswordSuccess: "Mot de passe modifié avec succès",
    searchPlaceholder: "Rechercher par numéro de référence…",
    filterAll: "Tout",
    filterPending: "En attente",
    filterOpen: "Ouvert",
    filterClosed: "Fermé",
    loading: "Chargement…",
    loadError: "Erreur lors du chargement",
    empty: "Aucune mission",
    paymentLabel: "Mode de paiement :",
    cooperative: "Coopératif",
    insurance: "Assurance",
    handover: "Remettre",
    handoverLoading: "En cours…",
    handoverSuccess: "Article remis avec succès",
    handoverDate: "Date de remise :",
    paymentMode: "Mode de paiement :",
    markPaid: "Confirmer le paiement",
    markPaidSuccess: "Paiement enregistré",
    insuranceDone: "Assurance — clôturé",
    cooperativePaid: "Coopératif — payé",
    directExaminationNote: "Examen ajouté directement par la municipalité. Sa réalisation n'est pas enregistrée dans ce portail.",
    errorGeneric: "Une erreur s'est produite",
  },
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "tp_language";

function getStored(): Language {
  const v = localStorage.getItem(STORAGE_KEY);
  if (v === "ar" || v === "en" || v === "fr") return v;
  return "ar";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getStored);

  function setLanguage(lang: Language) {
    localStorage.setItem(STORAGE_KEY, lang);
    setLanguageState(lang);
  }

  useEffect(() => {
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, isRtl: language === "ar" }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
