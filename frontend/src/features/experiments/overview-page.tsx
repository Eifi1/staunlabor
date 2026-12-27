import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Trans, useTranslation } from "react-i18next";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { ActionCard, Button, SectionLabel, StatTile, StatTileGrid, TextLink, usePageSeo } from "@eifi1/ui-kit";
import { LESSONS, BASICS_PATH } from "@/features/course/lessons";
import { LANGUAGES } from "@/shared/i18n/languages";
import { useLocale } from "@/shared/i18n/index";
import { CONTAINER } from "@/shared/ui/page-shell";
import { useChecks } from "./checks";
import { ExhibitGrid } from "./exhibit-cards";
import { EQUATION_COUNT } from "./facts";
import { FittedPreview } from "./fitted-preview";
import {
  EXHIBITS,
  EXHIBITS_ANCHOR,
  EXHIBITS_PATH,
  TOPICS_SHOWN,
  exhibitEntry,
  sampled,
  type Exhibit,
  type ExhibitEntry,
} from "./exhibits";
import { RandomButton } from "./random-button";
import { TOPICS_PATH } from "./topics";
import type { DailyPick } from "./daily";
import { useDaily } from "./use-daily";
import { smallViewportHeight } from "@/shared/lib/viewport";

/** A day (`YYYY-MM-DD`) as the reader's language writes it ("Dienstag, 29.
 *  Dezember", short "Di., 29. Dez."). Formatted in UTC because the string is a
 *  calendar day, not an instant: in any other zone midnight UTC can fall on the
 *  day before. */
function dayName(day: string, locale: string, length: "long" | "short"): string {
  return new Intl.DateTimeFormat(locale, { weekday: length, day: "numeric", month: length, timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

/**
 * The site's front page (Marcel chose the "stage" of three drafts on
 * 2026-11-20, with the day's exhibit whole on the first screen):
 *
 * - **what the site is**, the page's headline across its width: "First play,
 *   then compute", and one line under it;
 * - **the experiment of the day** on a stage under it, playing by itself,
 *   with the question to guess at and the two ways on (`use-daily.ts`: the
 *   server's, or reckoned here), and under the stage the last days', a line of
 *   links, so that nobody misses one (Marcel, 2026-12-25; the weeks had none);
 * - **the site in figures**, a band across the window: exhibits, topics,
 *   equations, checked, languages, and what the site does not do;
 * - **the exhibits** as a part of their own: a few drawn at random, each moving
 *   once pointed at, and the way to the page of all of them (`exhibits-page.tsx`;
 *   Marcel, 2026-11-20: "nicht alle Exponate gleich sofort … sondern nur eine
 *   Auswahl, … weiterhin eine separate Seite mit allen Exponaten");
 * - **the basics** under them, likewise: the lessons the exhibits build on,
 *   and the way to the course (`features/course`), which moved here from
 *   Kurvenschmiede (Marcel, 2026-11-20: "Genauso wie die Grundlagen unten
 *   drunter").
 *
 * The museum is credited in one line, by name, with no logo and no photo:
 * every drawing on the site is its own (`docs/experiments.md`).
 */
export function ExperimentsOverviewPage() {
  const { t } = useTranslation();
  const daily = useDaily();
  usePageSeo({
    canonicalPath: "/",
    title: `${t("app.name")} — ${t("app.tagline")}`,
    description: t("experiments.overview.lead"),
  });
  const { hash } = useLocation();
  const navigate = useNavigate();
  // The list was this page's lower half until 2026-11-20, at `/#all-exhibits`:
  // a link to it, kept somewhere, goes on to its page.
  useEffect(() => {
    if (hash === `#${EXHIBITS_ANCHOR}`) void navigate(EXHIBITS_PATH, { replace: true });
  }, [hash, navigate]);
  return (
    <>
      <div className={`${CONTAINER} flex flex-col items-center pt-6 md:pt-9`}>
        <Welcome />
        {daily ? (
          <>
            <DayStage entry={exhibitEntry(daily.today.exhibit)} day={daily.today.day} />
            <LastDays picks={daily.past} />
          </>
        ) : (
          <StageToCome />
        )}
      </div>
      <Figures />
      <div className={`${CONTAINER} flex flex-col gap-4 pt-10 pb-6 md:pt-14`}>
        <Selection current={daily?.today.exhibit} />
        <Basics />
        <p className="text-sm text-secondary">{t("experiments.overview.how")}</p>
        <p className="text-caption text-muted">{t("experiments.overview.credit")}</p>
      </div>
    </>
  );
}

/** The page's headline, across the page under the header (Marcel,
 *  2026-11-20: the line about the whole site was "zu lang und nicht relevant
 *  für das Experiment", and belongs above everything instead). */
function Welcome() {
  const { t } = useTranslation();
  return (
    <div className="space-y-2 text-center md:space-y-2.5">
      <h1 className="font-serif text-[2.125rem] leading-[1.06] font-semibold tracking-tight text-primary md:text-[3.5rem]">
        <Trans i18nKey="experiments.overview.claim" components={{ em: <em className="font-medium text-brand" /> }} />
      </h1>
      <p className="mx-auto max-w-[40rem] text-base text-secondary md:text-lg">{t("experiments.overview.lead")}</p>
    </div>
  );
}

/** The stage's picture: never lower than this, however low the window. */
const STAGE_MIN = 180;
/** Nor higher than this, however high: under a stage 52 rem wide, a picture
 *  about twice as wide as high. */
const STAGE_MAX = 400;
/** Window left under the stage, where the band of figures begins. */
const STAGE_GAP = 16;

/**
 * How high the stage's picture may be for the whole stage to fit the first
 * screen (Marcel, 2026-11-20, of the week's: "so, dass das Experiment der Woche ganz zu sehen
 * ist"): the window's height less what stands above the stage and its
 * caption below the picture, and no higher than the stage's width allows
 * (2 : 1 when wide, 16 : 10 on a phone). Measured again when the window, the
 * stage or the caption changes size, and once the fonts are in, which moves
 * the stage down a line's worth.
 */
function useStageHeight(figure: HTMLElement | null, caption: HTMLElement | null): number {
  const [height, setHeight] = useState(() =>
    typeof window === "undefined"
      ? 320
      : Math.round(Math.min(STAGE_MAX, Math.max(STAGE_MIN, smallViewportHeight() - 440))),
  );
  useEffect(() => {
    if (!figure || !caption) return;
    const measure = () => {
      const top = figure.getBoundingClientRect().top + window.scrollY;
      const room = smallViewportHeight() - top - caption.offsetHeight - STAGE_GAP;
      const wide = window.matchMedia?.("(min-width: 768px)").matches ?? true;
      const byWidth = figure.clientWidth * (wide ? 0.5 : 0.625);
      setHeight(Math.round(Math.min(STAGE_MAX, Math.max(STAGE_MIN, Math.min(room, byWidth)))));
    };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(figure);
    observer?.observe(caption);
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [figure, caption]);
  return height;
}

/**
 * The experiment of the day on a stage, as an exhibit stands in a museum
 * with its label under it: the drawing, playing, in a box no wider than 52
 * rem whatever the window (Marcel, 2026-11-20: the picture should stop
 * growing with the screen); under it the day, the exhibit's name, the
 * question to guess at, and the two ways on, beside the words when wide and
 * under them on a phone, where the drawing stands above the question (Marcel,
 * 2026-11-20: "Bild über Frage beim Handy"). The drawing's own frame is taken
 * off: the stage is its frame.
 */
function DayStage({ entry, day }: { entry: ExhibitEntry; day: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [figure, setFigure] = useState<HTMLElement | null>(null);
  const [caption, setCaption] = useState<HTMLElement | null>(null);
  const height = useStageHeight(figure, caption);
  return (
    <section aria-labelledby="day" className="mt-5 w-full max-w-[52rem] md:mt-7">
      <figure ref={setFigure} className="m-0 overflow-hidden rounded-2xl border border-subtle bg-surface">
        <FittedPreview exhibit={entry.exhibit} height={height} plain box="w-full" frame="px-3 pt-3 md:px-6 md:pt-4" />
        <figcaption
          ref={setCaption}
          className="flex flex-col gap-3 border-t border-subtle px-4 pt-3.5 pb-4 md:flex-row md:items-center md:justify-between md:gap-8 md:px-7 md:py-5"
        >
          <div className="min-w-0 space-y-1.5">
            <SectionLabel as="p">
              {t("experiments.overview.day.eyebrow")} · {dayName(day, locale, "long")}
            </SectionLabel>
            <h2 id="day" className="text-base font-semibold text-brand">
              {t(`experiments.exhibits.${entry.exhibit}.title`)}
            </h2>
            <p className="font-serif text-xl leading-snug font-semibold text-primary md:text-2xl">
              {t(`experiments.exhibits.${entry.exhibit}.question`)}
            </p>
          </div>
          <div className="flex gap-2 md:shrink-0 md:flex-col">
            <Button variant="accent" href={entry.path} className="flex-1 md:flex-none">
              {t("experiments.overview.day.open")}
              <ArrowRight className="size-4" aria-hidden />
            </Button>
            {/* A page of its own: the way back is the browser's (Marcel,
                2026-11-20: back with the mouse's side button). */}
            <Button variant="secondary" href={EXHIBITS_PATH} className="flex-1 md:flex-none">
              <LayoutGrid className="size-4" aria-hidden />
              {t("experiments.overview.all")}
            </Button>
          </div>
        </figcaption>
      </figure>
    </section>
  );
}

/** The stage before the day's exhibit is known, for a tenth of a second as a
 *  rule: its frame at the size it will have, so that the page under it does not
 *  jump, and empty, since another exhibit first would be a wrong one. */
function StageToCome() {
  const [figure, setFigure] = useState<HTMLElement | null>(null);
  const [caption, setCaption] = useState<HTMLElement | null>(null);
  const height = useStageHeight(figure, caption);
  return (
    <div aria-hidden aria-busy="true" className="mt-5 w-full max-w-[52rem] md:mt-7">
      <figure ref={setFigure} className="m-0 overflow-hidden rounded-2xl border border-subtle bg-surface">
        <div style={{ height }} />
        <figcaption ref={setCaption} className="h-52 border-t border-subtle md:h-36" />
      </figure>
      <div className="mt-3 h-16 md:h-10" />
    </div>
  );
}

/** The days before, a line of links under the stage, the latest first. None on
 *  the first day. */
function LastDays({ picks }: { picks: readonly DailyPick[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  if (picks.length === 0) return null;
  return (
    <nav aria-label={t("experiments.overview.day.past")} className="mt-3 w-full max-w-[52rem]">
      <SectionLabel as="p">{t("experiments.overview.day.past")}</SectionLabel>
      <ul className="mt-1 flex gap-x-5 overflow-x-auto pb-2">
        {picks.map(({ day, exhibit }) => (
          <li key={day} className="shrink-0">
            <TextLink href={exhibitEntry(exhibit).path} className="flex min-h-11 flex-col justify-center text-sm">
              <span className="text-caption text-muted">{dayName(day, locale, "short")}</span>
              <span>{t(`experiments.exhibits.${exhibit}.title`)}</span>
            </TextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The site in five figures, a band across the window under the stage
 * (Marcel, 2026-11-20: "Wo ist die bottom line mit den key facts zur
 * Seite?"), each counted where it is kept: the exhibits and their
 * topics, the equations the pages write out (`facts.ts`), the exhibits an
 * admin has checked, from the server, and the languages. Under them, in one
 * quiet line, what the site does not do. The kit's tiles, as UI-Kit advised;
 * its `StatStrip`, proposed for 0.66, would draw them as one strip.
 */
function Figures() {
  const { t } = useTranslation();
  const locale = useLocale();
  const checks = useChecks();
  const checked = checks.data?.checked.filter((check) =>
    EXHIBITS.some((entry) => entry.exhibit === check.exhibit),
  ).length;
  return (
    <section
      aria-label={t("experiments.overview.facts.label")}
      className="mt-8 border-y border-subtle bg-surface md:mt-10"
    >
      <div className={`${CONTAINER} py-6 md:py-8`}>
        <StatTileGrid minTileWidth="9rem" lang={locale}>
          <StatTile label={t("experiments.overview.facts.exhibits")} value={EXHIBITS.length} locale={locale} />
          {/* The one figure with a page of its own behind it (2026-12-05). */}
          <StatTile
            label={t("experiments.overview.facts.topics")}
            value={TOPICS_SHOWN.length}
            locale={locale}
            href={TOPICS_PATH}
          />
          <StatTile label={t("experiments.overview.facts.equations")} value={EQUATION_COUNT} locale={locale} />
          <StatTile
            label={t("experiments.overview.facts.checked")}
            value={checks.isError ? null : checked}
            loading={checks.isPending}
            locale={locale}
          />
          <StatTile label={t("experiments.overview.facts.languages")} value={LANGUAGES.length} locale={locale} />
        </StatTileGrid>
        <p className="mt-4 text-center text-sm text-muted">{t("experiments.overview.facts.promise")}</p>
      </div>
    </section>
  );
}

/** The head of a part of the front page: its title, large enough to be seen
 *  from afar, a line on what it holds, and the way to all of it. */
function PartHead({
  id,
  title,
  lead,
  href,
  action,
}: {
  id: string;
  title: string;
  lead: string;
  href: string;
  action: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="space-y-1">
        <h2 id={id} className="font-serif text-3xl font-semibold text-primary md:text-4xl">
          {title}
        </h2>
        <p className="text-sm text-secondary md:text-base">{lead}</p>
      </div>
      <Button variant="ghost" href={href}>
        {action}
        <ArrowRight className="size-4" aria-hidden />
      </Button>
    </div>
  );
}

/** How many exhibits the front page shows: two rows of three. */
const SELECTION = 6;

/**
 * The exhibits as a part of the front page: a heading to be seen from afar,
 * a few drawn at random as cards (`sampled`), each moving once pointed at, and
 * the way to all of them on a page of their own. Drawn once per visit and kept
 * while the page is open, so the cards do not change under the reader.
 */
function Selection({ current }: { current?: Exhibit }) {
  const { t } = useTranslation();
  const [entries] = useState(() => sampled(EXHIBITS, SELECTION));
  return (
    <section aria-labelledby="exhibits" className="space-y-4">
      <PartHead
        id="exhibits"
        title={t("experiments.overview.selection.title")}
        lead={t("experiments.overview.selection.lead", { count: SELECTION })}
        href={EXHIBITS_PATH}
        action={t("experiments.overview.selection.all", { count: EXHIBITS.length })}
      />
      <ExhibitGrid entries={entries} current={current} />
      <RandomButton />
    </section>
  );
}

/** The lessons the front page shows: those some exhibit builds on, in the
 *  course's order (`CourseLesson`), three to a row of the grid. Lessons 3, 4
 *  and 6 join as the third series' exhibits name them (`docs/plan.md`). */
const LESSONS_SHOWN = LESSONS.filter((entry) =>
  EXHIBITS.some((exhibit) => exhibit.lessons.some((lesson) => lesson === entry.lesson)),
);

/**
 * The basics as a part of the front page, under the exhibits: the lessons
 * the exhibits stand on, each with what it teaches, and the way to the
 * course.
 */
function Basics() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="basics" className="space-y-4 pt-6">
      <PartHead
        id="basics"
        title={t("experiments.overview.basics.title")}
        lead={t("experiments.overview.basics.lead")}
        href={BASICS_PATH}
        action={t("experiments.overview.basics.all")}
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {LESSONS_SHOWN.map((entry) => (
          <ActionCard
            key={entry.path}
            href={entry.path}
            title={`${entry.number} · ${t(`course.lessons.${entry.lesson}.title`)}`}
            description={t(`course.lessons.${entry.lesson}.summary`)}
          />
        ))}
      </div>
    </section>
  );
}
