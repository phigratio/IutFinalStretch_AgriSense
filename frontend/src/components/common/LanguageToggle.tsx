import { useLanguage } from "../../context/LanguageContext.js";

export default function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { language, toggleLanguage, t } = useLanguage();
  const nextLabel = language === "bn" ? "Switch to English" : "Switch to Bangla";

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={t(nextLabel)}
      title={t(nextLabel)}
      className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold leading-none text-gray-700 outline-2 outline-offset-2 outline-transparent transition-colors hover:bg-gray-50 focus-visible:outline-brand-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-800 dark:bg-white/[0.03] dark:text-gray-200 dark:hover:bg-white/[0.06]"
    >
      <span data-i18n-skip>{compact ? (language === "bn" ? "EN" : "BN") : language === "bn" ? "English" : "বাংলা"}</span>
    </button>
  );
}
