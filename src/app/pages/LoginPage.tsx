import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Globe, Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useAuth } from "@/app/contexts/AuthContext";
import { thirdPartyLogin } from "@/app/lib/api/assignments";
import { ApiError } from "@/app/lib/api/client";
import { useLanguage, LANGUAGES, LOGIN_STRINGS } from "@/app/contexts/LanguageContext";

function LanguageSwitch() {
  const { language, setLanguage, isRtl } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [spin, setSpin] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => { setSpin((s) => s + 360); setOpen((o) => !o); };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 py-1.5 pe-3 ps-2.5 text-sm font-medium shadow-sm backdrop-blur transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
      >
        <motion.span
          animate={reduceMotion ? undefined : { rotate: spin }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="text-blue-600"
        >
          <Globe className="h-5 w-5" />
        </motion.span>
        <span className="tabular-nums">{current.short}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="menu"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            style={{ transformOrigin: isRtl ? "top left" : "top right" }}
            className="absolute end-0 mt-2 w-44 origin-top overflow-hidden rounded-xl border border-slate-200 bg-white/60 backdrop-blur-md p-1 shadow-lg z-20"
          >
            {LANGUAGES.map(({ code, label, short }, i) => {
              const active = code === language;
              return (
                <motion.li
                  key={code}
                  initial={reduceMotion ? undefined : { opacity: 0, x: isRtl ? 8 : -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: reduceMotion ? 0 : 0.04 * i, duration: 0.18 }}
                  role="none"
                >
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => { setLanguage(code); setOpen(false); }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active ? "bg-slate-100 font-medium text-blue-600" : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-xs tabular-nums text-slate-400">{short}</span>
                      {label}
                    </span>
                    {active && <Check className="h-4 w-4 flex-shrink-0" />}
                  </button>
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { language, isRtl } = useLanguage();
  const s = LOGIN_STRINGS[language];
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get("expired") === "1") {
      toast.warning(s.sessionExpired);
    }
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { access } = await thirdPartyLogin(username, password);
      login(access);
      void navigate("/dashboard");
    } catch (err) {
      const msg = err instanceof ApiError && err.status === 401 ? s.errorInvalid : s.errorGeneric;
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4" dir={isRtl ? "rtl" : "ltr"}>
      <div className="absolute top-4 end-4">
        <LanguageSwitch />
      </div>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900">{s.title}</h1>
          <p className="text-sm text-slate-500 mt-1">{s.subtitle}</p>
        </div>
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {s.username}
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {s.password}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg py-2 text-sm transition-colors disabled:opacity-60"
          >
            {loading ? s.submitting : s.submit}
          </button>
        </form>
      </div>
    </div>
  );
}
