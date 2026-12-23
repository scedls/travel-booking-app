import { useTranslation } from "react-i18next";

export default function LanguageSelector() {
  const { i18n, t } = useTranslation();

  return (
    <label className="language-selector">
      <span>{t("Language")}</span>
      <select
        value={i18n.resolvedLanguage}
        onChange={(event) => i18n.changeLanguage(event.target.value)}
        aria-label={t("Language")}
      >
        <option value="en">{t("English")}</option>
        <option value="ar">{t("العربية")}</option>
      </select>
    </label>
  );
}
