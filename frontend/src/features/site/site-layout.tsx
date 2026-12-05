import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { CircleHelp, Dices, GraduationCap, House, Info, LayoutGrid, Sigma, Sparkles, Tags } from "lucide-react";
import { LanguageMenu, ThemeToggle } from "@eifi1/ui-kit";
import {
  NavDrawer,
  NavDrawerButton,
  SideNav,
  type AppShellNavItem,
  type AppShellSidebarFooterItem,
} from "@eifi1/ui-kit/shell";
import { changeLanguage } from "@/shared/i18n/index";
import { LANGUAGES } from "@/shared/i18n/languages";
import { useLanguage } from "@/shared/i18n/index";
import { STORAGE } from "@/shared/lib/storage-keys";
import { useTheme } from "@/shared/state/theme-store";
import { SITE_PATHS } from "@/shared/lib/site-paths";
import { BASICS_PATH } from "@/features/course/lessons";
import {
  EXHIBITS,
  EXHIBITS_PATH,
  OVERVIEW_PATH,
  QUESTIONS_PATH,
  TOPICS_SHOWN,
  isNew,
} from "@/features/experiments/exhibits";
import { RANDOM_PATH } from "@/features/experiments/random-exhibit";
import { TOPIC_ENTRIES, TOPICS_PATH, exhibitsAbout, topicHref } from "@/features/experiments/topics";
import { TEACHING_PATH } from "@/features/experiments/teaching";
import { SiteFooter } from "./site-footer";
import { SiteSearch } from "./site-search";
import { useScrollMemory } from "./scroll-memory";

/** The drawer's id, which the header's menu button names as what it opens. */
const DRAWER_ID = "site-nav";

/** Where the sidebar shows, and the drawer below it gives way to it. */
const SIDEBAR_FROM = "lg";

/**
 * The site's frame around every page, the exhibits', the course's, the site's
 * own and the account's: a header that stays at the top, the sidebar beside the
 * page from 1024 px, the page, and the footer (Marcel, 2026-12-05; `docs/plan.md`,
 * "The sidebar and the topics"). The sidebar holds the ways in: the start, the
 * exhibits, the latest series' ("Neu"), their topics (a group, open while one of its pages is), every
 * exhibit's question, the page for teaching, the basics
 * they stand on and the page about the site, with a random exhibit at its foot.
 * It replaced the header's row of links, which had no room for more. Below
 * 1024 px the same entries are a drawer the header's menu button opens, and on a
 * phone the language and the theme go into it; the name leads to the start
 * (Marcel, 2026-12-05: "Oben Start und Menü"). The bar along an exhibit page's
 * foot stays the exhibit's own.
 *
 * Each way in is a page of its own, so the browser's back button returns to
 * where the reader clicked (`useScrollMemory`); a new page fades in, unless
 * the reader's system asks for less motion.
 *
 * The header is the site's own, not the kit's `TopBar`: it keeps its 56 px
 * height, which the sidebar and the exhibit pages' bar of parts stick under.
 */
export function SiteLayout() {
  const { t } = useTranslation();
  const language = useLanguage();
  const mode = useTheme((s) => s.mode);
  const setPreference = useTheme((s) => s.setPreference);
  const { pathname } = useLocation();
  const [drawer, setDrawer] = useState(false);
  useScrollMemory();

  const nav: AppShellNavItem[] = [
    { to: OVERVIEW_PATH, label: t("site.nav.start"), icon: House },
    {
      to: EXHIBITS_PATH,
      label: t("site.nav.exhibits"),
      icon: LayoutGrid,
      count: EXHIBITS.length,
      // The list without a topic, and every exhibit's own page; a topic is its
      // entry's under "Themen".
      isActive: ({ pathname: path, search }) =>
        (path === EXHIBITS_PATH && !search.has("topic") && !search.has("new")) ||
        EXHIBITS.some((entry) => entry.path === path),
    },
    {
      to: `${EXHIBITS_PATH}?new=1`,
      label: t("site.nav.new"),
      icon: Sparkles,
      count: EXHIBITS.filter(isNew).length,
    },
    {
      to: TOPICS_PATH,
      label: t("site.nav.topics"),
      icon: Tags,
      items: TOPICS_SHOWN.map((topic) => ({
        to: topicHref(topic),
        label: t(`experiments.topics.${topic}`),
        icon: TOPIC_ENTRIES[topic].icon,
        count: exhibitsAbout(topic).length,
      })),
    },
    { to: QUESTIONS_PATH, label: t("site.nav.questions"), icon: CircleHelp },
    { to: TEACHING_PATH, label: t("site.nav.teaching"), icon: GraduationCap },
    // Every lesson is under it.
    { to: BASICS_PATH, label: t("site.nav.basics"), icon: Sigma, end: false },
    { to: SITE_PATHS.about, label: t("site.nav.about"), icon: Info },
  ];
  const footer: AppShellSidebarFooterItem[] = [
    { key: "random", to: RANDOM_PATH, icon: Dices, label: t("experiments.random.label") },
  ];
  const languageMenu = (
    <LanguageMenu
      options={[...LANGUAGES]}
      current={language}
      onChange={(code) => void changeLanguage(code, { remember: true })}
    />
  );
  const themeToggle = (
    <ThemeToggle
      mode={mode}
      onChange={setPreference}
      aria-label={t("common.theme_toggle")}
      title={t("common.theme_toggle")}
    />
  );

  return (
    <div className="flex min-h-dvh w-full flex-col bg-page">
      <header className="sticky top-0 z-30 shrink-0 border-b border-subtle bg-page print:hidden">
        <div className="flex min-h-14 items-center gap-2 px-3 md:px-6">
          <NavDrawerButton
            from={SIDEBAR_FROM}
            open={drawer}
            aria-controls={DRAWER_ID}
            onClick={() => setDrawer(true)}
          />
          <Link to={OVERVIEW_PATH} className="me-auto flex items-center gap-2 text-base font-semibold text-primary">
            <img src="/favicon.svg" alt="" className="size-6" />
            {t("app.name")}
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <SiteSearch />
            {/* In the drawer on a phone, where the header has no room for them. */}
            <div className="flex items-center gap-1 max-sm:hidden">
              {languageMenu}
              {themeToggle}
            </div>
          </div>
        </div>
      </header>
      <div className="flex w-full flex-1">
        <SideNav
          aria-label={t("site.nav.label")}
          nav={nav}
          subNav="inline"
          footerItems={footer}
          collapseStorageKey={STORAGE.sidebar}
          from={SIDEBAR_FROM}
          stickyTop="var(--site-header-h, 3.5rem)"
          className="print:hidden"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex w-full flex-1 flex-col">
            {/* Keyed by the page, so each new one comes in with the fade. */}
            <div key={pathname} className="flex flex-1 flex-col motion-safe:animate-[page-in_240ms_ease-out]">
              <Outlet />
            </div>
          </main>
          <SiteFooter />
        </div>
      </div>
      <NavDrawer
        id={DRAWER_ID}
        from={SIDEBAR_FROM}
        open={drawer}
        onClose={() => setDrawer(false)}
        nav={nav}
        footerItems={footer}
      >
        <div className="flex items-center gap-1 sm:hidden">
          {languageMenu}
          {themeToggle}
        </div>
      </NavDrawer>
    </div>
  );
}
