import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Globe, Check, Loader2, KeyRound } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useAuth } from "@/app/contexts/AuthContext";
import { useLanguage, LANGUAGES, DASHBOARD_STRINGS } from "@/app/contexts/LanguageContext";
import { listAssignments, handoverItem, markPaid, changePassword } from "@/app/lib/api/assignments";
import { ApiError } from "@/app/lib/api/client";
import type { Assignment, CaseStatus, PaymentMode } from "@/app/types";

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

const STATUS_CLASSES: Record<CaseStatus, string> = {
  pending: "bg-slate-100 text-slate-600",
  open: "bg-amber-100 text-amber-700",
  closed: "bg-emerald-100 text-emerald-700",
};

function AssignmentCard({
  item,
  onUpdate,
}: {
  item: Assignment;
  onUpdate: (updated: Assignment) => void;
}) {
  const { language } = useLanguage();
  const s = DASHBOARD_STRINGS[language];
  const [selectedMode, setSelectedMode] = useState<PaymentMode | null>(null);
  const [loading, setLoading] = useState(false);

  const paymentLabels: Record<PaymentMode, string> = {
    cooperative: s.cooperative,
    insurance: s.insurance,
  };

  const statusLabels: Record<CaseStatus, string> = {
    pending: s.filterPending,
    open: s.filterOpen,
    closed: s.filterClosed,
  };

  async function handleHandover() {
    if (!selectedMode) return;
    setLoading(true);
    try {
      const updated = await handoverItem(item, selectedMode);
      onUpdate(updated);
      toast.success(s.handoverSuccess);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : s.errorGeneric;
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkPaid() {
    setLoading(true);
    try {
      const updated = await markPaid(item);
      onUpdate(updated);
      toast.success(s.markPaidSuccess);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : s.errorGeneric;
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const fmt = (d: Date) => d.toLocaleDateString(
    language === "ar" ? "ar-SA" : language === "fr" ? "fr-FR" : "en-GB",
    { day: "2-digit", month: "2-digit", year: "numeric" },
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="font-mono text-xs text-slate-400">{item.referenceNumber || "—"}</span>
          <h3 className="font-semibold text-slate-900">{item.itemName}</h3>
          {item.dosageOrNotes && (
            <p className="text-xs text-slate-500">{item.dosageOrNotes}</p>
          )}
          <p className="text-xs text-slate-500 mt-0.5">{item.employeeName}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_CLASSES[item.caseStatus]}`}>
          {statusLabels[item.caseStatus]}
        </span>
      </div>

      {item.caseStatus === "pending" && item.itemType === "direct_examination" && (
        <p className="pt-2 border-t border-slate-100 text-xs text-slate-500">{s.directExaminationNote}</p>
      )}

      {item.caseStatus === "pending" && item.itemType !== "direct_examination" && (
        <div className="space-y-2 pt-1 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-600">{s.paymentLabel}</p>
          <div className="flex gap-2">
            {(["cooperative", "insurance"] as PaymentMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setSelectedMode(mode)}
                className={`flex-1 rounded-lg border py-1.5 text-sm font-medium transition-colors ${
                  selectedMode === mode
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {paymentLabels[mode]}
              </button>
            ))}
          </div>
          <button
            onClick={() => void handleHandover()}
            disabled={!selectedMode || loading}
            className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 transition-colors disabled:opacity-50"
          >
            {loading ? s.handoverLoading : s.handover}
          </button>
        </div>
      )}

      {item.caseStatus === "open" && (
        <div className="space-y-2 pt-1 border-t border-slate-100">
          <div className="flex justify-between text-xs text-slate-500">
            <span>{s.handoverDate}</span>
            <span>{item.receivedAt ? fmt(item.receivedAt) : "—"}</span>
          </div>
          <div className="flex justify-between text-xs text-slate-500">
            <span>{s.paymentMode}</span>
            <span>{item.paymentMode ? paymentLabels[item.paymentMode] : "—"}</span>
          </div>
          <button
            onClick={() => void handleMarkPaid()}
            disabled={loading}
            className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium py-2 transition-colors disabled:opacity-50"
          >
            {loading ? s.handoverLoading : s.markPaid}
          </button>
        </div>
      )}

      {item.caseStatus === "closed" && (
        <div className="pt-1 border-t border-slate-100 space-y-1">
          <div className="flex justify-between text-xs text-slate-500">
            <span>{s.handoverDate}</span>
            <span>{item.receivedAt ? fmt(item.receivedAt) : "—"}</span>
          </div>
          <div className="flex justify-between text-xs text-slate-500">
            <span>{s.paymentMode}</span>
            <span>
              {item.paymentMode === "insurance"
                ? s.insuranceDone
                : item.paidAt
                  ? `${s.cooperativePaid} ${fmt(item.paidAt)}`
                  : "—"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { language } = useLanguage();
  const s = DASHBOARD_STRINGS[language];
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await changePassword(current, next);
      toast.success(s.changePasswordSuccess);
      onClose();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : s.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-lg border border-slate-200 w-full max-w-sm p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-semibold text-slate-900">{s.changePasswordTitle}</h2>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{s.currentPassword}</label>
            <input
              type="password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{s.newPassword}</label>
            <input
              type="password"
              required
              minLength={8}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium py-2 hover:bg-slate-50 transition-colors"
            >
              ✕
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 transition-colors disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : s.changePasswordSubmit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

type FilterTab = "all" | CaseStatus;

export function DashboardPage() {
  const { auth, logout } = useAuth();
  const { language } = useLanguage();
  const s = DASHBOARD_STRINGS[language];
  const [items, setItems] = useState<Assignment[]>([]);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");

  const load = useCallback(
    (q: string, isInitial: boolean) => {
      setError(null);
      listAssignments(q || undefined)
        .then(setItems)
        .catch(() => setError(s.loadError))
        .finally(() => {
          if (isInitial) setInitialLoad(false);
          setSearching(false);
        });
    },
    [s.loadError],
  );

  const isFirstRun = useRef(true);
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      load(search, true);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => load(search, false), 300);
    return () => clearTimeout(timer);
  }, [search, load]);

  function updateItem(updated: Assignment) {
    setItems((prev) => prev.map((i) => (i.id === updated.id && i.itemType === updated.itemType ? updated : i)));
  }

  const filtered = filter === "all"
    ? items.filter((i) => i.caseStatus !== "closed")
    : items.filter((i) => i.caseStatus === filter);

  const tabs: { id: FilterTab; label: string }[] = [
    { id: "all", label: s.filterAll },
    { id: "pending", label: s.filterPending },
    { id: "open", label: s.filterOpen },
    { id: "closed", label: s.filterClosed },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {showChangePassword && <ChangePasswordModal onClose={() => setShowChangePassword(false)} />}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-slate-900">{s.title}</h1>
          {auth && <p className="text-xs text-slate-500">{auth.thirdPartyName}</p>}
        </div>
        <div className="flex items-center gap-3">
          <LanguageSwitch />
          <button
            onClick={() => setShowChangePassword(true)}
            title={s.changePassword}
            className="text-slate-400 hover:text-slate-700 transition-colors"
          >
            <KeyRound className="h-4 w-4" />
          </button>
          <button
            onClick={logout}
            className="text-xs text-slate-500 hover:text-slate-900 transition-colors"
          >
            {s.logout}
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <div className="relative">
          <input
            type="search"
            placeholder={s.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 pe-9 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searching && (
            <Loader2 className="absolute end-2.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-slate-400 pointer-events-none" />
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                filter === tab.id
                  ? "bg-blue-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {initialLoad && <p className="text-sm text-slate-500 text-center py-8">{s.loading}</p>}
        {error && <p className="text-sm text-red-500 text-center py-4">{error}</p>}
        {!initialLoad && !error && filtered.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-8">{s.empty}</p>
        )}
        {!initialLoad && filtered.map((item) => (
          <AssignmentCard
            key={`${item.itemType}-${item.id}`}
            item={item}
            onUpdate={updateItem}
          />
        ))}
      </div>
    </div>
  );
}
