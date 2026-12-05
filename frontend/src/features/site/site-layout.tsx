import { Link, Outlet, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { LanguageMenu, ThemeToggle } from "@eifi1/ui-kit";
import { TopBarNav } from "@eifi1/ui-kit/shell";
import { changeLanguage } from "@/shared/i18n/index";
import { LANGUAGES } from "@/shared/i18n/languages";
import { useLanguage } from "@/shared/i18n/index";
import { useTheme } from "@/shared/state/theme-store";
import { CONTAINER } from "@/shared/ui/page-shell";
import { SITE_PATHS } from "@/shared/lib/site-paths";
import { BASICS_PATH } from "@/features/course/lessons";
import { EXHIBITS_PATH, OVERVIEW_PATH } from "@/features/experiments/exhibits";
import { TOPICS_PATH } from "@/features/experiments/topics";
import { SiteFooter } from "./site-footer";
import { SiteSearch } from "./site-search";
import { useScrollMemory } from "./scroll-memory";

/**
 * The site's frame around every page, the exhibits', the course's, the site's
 * own and the account's: a header that stays at the top, the page, and the
 * footer (Marcel's spec of 2026-11-20). The header holds the name, the four ways
 * in (the exhibits, their topics, the basics they stand on, the page about the
 * site; the topics since 2026-12-05, until the sidebar takes the four), the
 * search, the language and the light or dark theme; the account stays in the
 * footer. The links are the kit's `TopBarNav` (0.66, built for this
 * header): where they do not fit beside the search, the language and the
 * theme, on a phone always, all of them fold into one menu button.
 *
 * Each way in is a page of its own, so the browser's back button returns to
 * where the reader clicked (`useScrollMemory`); a new page fades in, unless
 * the reader's system asks for less motion.
 *
 * The header is the site's own, not the kit's `TopBar`: it keeps the page's
 * 1160 px column and its 56 px height, which the exhibit pages' bar of parts
 * sticks under (`top-14`).
 */
export function SiteLayout() {
  const { t } = useTranslation();
  const language = useLanguage();
  const mode = useTheme((s) => s.mode);
  const setPreference = useTheme((s) => s.setPreference);
  const { pathname } = useLocation();
  useScrollMemory();
  return (
    <div className="flex min-h-dvh w-full flex-col bg-page">
      <header className="sticky top-0 z-30 shrink-0 border-b border-subtle bg-page print:hidden">
        <div className={`${CONTAINER} flex min-h-14 items-center gap-6`}>
          <Link to={OVERVIEW_PATH} className="flex items-center gap-2 text-base font-semibold text-primary">
            <img src="/favicon.svg" alt="" className="size-6" />
            {t("app.name")}
          </Link>
          {/* The room the links measure themselves against: what the name and
              the actions leave, as in the kit's TopBar's nav slot. */}
          <div className="flex min-w-0 flex-1 items-center">
            <TopBarNav
              aria-label={t("site.nav.label")}
              items={[
                { href: EXHIBITS_PATH, label: t("site.nav.exhibits") },
                { href: TOPICS_PATH, label: t("site.nav.topics") },
                { href: BASICS_PATH, label: t("site.nav.basics") },
                { href: SITE_PATHS.about, label: t("site.nav.about") },
              ]}
            />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <SiteSearch />
            <LanguageMenu
              options={[...LANGUAGES]}
              current={language}
              onChange={(code) => void changeLanguage(code, { remember: true })}
            />
            <ThemeToggle
              mode={mode}
              onChange={setPreference}
              aria-label={t("common.theme_toggle")}
              title={t("common.theme_toggle")}
            />
          </div>
        </div>
      </header>
      <main className="flex w-full flex-1 flex-col">
        {/* Keyed by the page, so each new one comes in with the fade. */}
        <div key={pathname} className="flex flex-1 flex-col motion-safe:animate-[page-in_240ms_ease-out]">
          <Outlet />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
