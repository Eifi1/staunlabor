/**
 * The shape every exhibit's page has, in the order a visit goes: what stands
 * at the exhibit, the exhibit's twin to play with and its examples to work out,
 * the one insight that explains the trick, the mathematical background (folded)
 * and how it is computed, and where to go on. `docs/page.md` is the plan this
 * follows (the order since 2026-12-14: the formulas last).
 *
 * The frame owns the header and the order; an exhibit's page is only its own
 * drawing, model and insight.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, ClipboardCheck, Cpu, Eye, FlaskConical, Hand, Lightbulb } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  Disclosure,
  PageContents,
  PageHeader,
  SectionLabel,
  TextLink,
  usePageSeo,
  useScrollSpy,
  type PageContentsItem,
} from "@eifi1/ui-kit";
import { PAGE_SHELL } from "@/shared/ui/page-shell";
import { lessonEntry } from "@/features/course/lessons";
import { EXHIBITS, EXHIBITS_PATH, exhibitEntry, type Exhibit } from "./exhibits";
import { ExhibitBar, PART_TARGET, type BarPart } from "./exhibit-bar";
import { RandomButton } from "./random-button";
import { markSeen, randomHref } from "./random-exhibit";
import { useTried } from "./tried";
import { CHECKS_ANCHOR, CheckSection } from "./check-section";
import type { ExhibitChecks } from "./check-types";
import { CheckStatus } from "./check-status";
import { usePhoneStage } from "./phone-stage";
import "@/shared/ui/formula-styles";

/** Prose at a reading measure: a paragraph across a wide screen ran to some
 *  250 characters a line, where 60 to 80 read well. Paragraphs only — the
 *  figures, charts and equations beside them keep the full width. */
const PROSE = "[&_p]:max-w-[75ch]";

/** The anchors of the page's parts, which the bar under the header links to;
 *  the checks' is `CHECKS_ANCHOR`, which the check status links to as well. */
const PARTS = {
  tryIt: "try-it",
  whatHappens: "what-happens",
  computed: "computed",
  sweetSpot: "sweet-spot",
} as const;

/** The model's formulas, folded until the reader opens them (Marcel,
 *  2026-12-14: a wall of formulas after the play put readers off). The kit's
 *  disclosure, bare inside the part's card, its button in the heading; the
 *  button carries the part's anchor, so the bars still jump to it. Kept
 *  mounted while shut, so the browser's find still finds a formula's words. */
function Background({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <Card padding="md" density="compact">
      <Disclosure
        variant="bare"
        headingAs="h2"
        title={t("experiments.frame.what_happens")}
        triggerProps={{ id: PARTS.whatHappens }}
        headerClassName={PART_TARGET}
        bodyClassName={`space-y-3 pt-3 text-sm text-secondary ${PROSE}`}
        keepMounted
      >
        {children}
      </Disclosure>
    </Card>
  );
}

/** The exhibit after `exhibit` in the list, the first after the last. */
function nextExhibit(exhibit: Exhibit) {
  const at = EXHIBITS.findIndex((entry) => entry.exhibit === exhibit);
  return EXHIBITS[(at + 1) % EXHIBITS.length];
}

export function ExhibitFrame({
  exhibit,
  checks,
  atTheExhibit,
  whatHappens,
  computed,
  sweetSpot,
  children,
}: {
  exhibit: Exhibit;
  /** Its check cases, from the page's own `checks/<exhibit>.ts`. */
  checks: ExhibitChecks;
  /** What a visitor sees and does. */
  atTheExhibit: ReactNode;
  /** The model, step by step. */
  whatHappens: ReactNode;
  /** How the engine computes it in time: the differential equations as one
   *  system and how they are solved — for the exhibits that move. */
  computed?: ReactNode;
  /** The one insight that explains the trick. */
  sweetSpot: ReactNode;
  /** The exhibit's twin. */
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { lessons, path } = exhibitEntry(exhibit);
  // The page's own address as canonical, and its title in the reader's
  // language once it has loaded, also after a step from another page, which
  // left that page's title in the tab (Marcel, 2026-12-15: found by Google).
  // The page as sent has the German ones (`link-pages.ts`).
  usePageSeo({
    canonicalPath: path,
    title: `${t(`experiments.exhibits.${exhibit}.title`)} — ${t("app.name")}`,
    description: t(`experiments.exhibits.${exhibit}.summary`),
  });
  const mark = useTried((state) => state.mark);
  const tried = () => mark(exhibit);
  const next = nextExhibit(exhibit);
  // The random button's "not twice": any way in counts as seen, not only its own.
  useEffect(() => markSeen(exhibit), [exhibit]);
  // The bars name the parts this page has: the chair, which does not move,
  // has no "How it is computed", and an exhibit without cases no checks. The
  // phone's bar has an icon and a short word for each.
  const hasCases = checks.cases.length > 0;
  const barParts: BarPart[] = [
    { id: PARTS.tryIt, label: t("experiments.frame.bar.try_it"), icon: Hand },
    ...(hasCases ? [{ id: CHECKS_ANCHOR, label: t("experiments.frame.bar.checks"), icon: ClipboardCheck }] : []),
    { id: PARTS.sweetSpot, label: t("experiments.frame.bar.sweet_spot"), icon: Lightbulb },
    { id: PARTS.whatHappens, label: t("experiments.frame.bar.what_happens"), icon: Eye },
    ...(computed ? [{ id: PARTS.computed, label: t("experiments.frame.bar.computed"), icon: Cpu }] : []),
  ];
  const names: Record<string, string> = {
    [PARTS.tryIt]: t("experiments.frame.try_it"),
    [PARTS.whatHappens]: t("experiments.frame.what_happens"),
    [PARTS.computed]: t("experiments.frame.computed"),
    [PARTS.sweetSpot]: t("experiments.frame.sweet_spot"),
    [CHECKS_ANCHOR]: t("experiments.checks.title"),
  };
  const parts: PageContentsItem[] = barParts.map(({ id }) => ({ id, label: names[id] }));
  // Keyed by the ids' text: `parts` is built anew on every render, and a new
  // array each time would set the spy up again each time.
  const key = parts.map((part) => part.id).join(" ");
  const ids = useMemo(() => key.split(" "), [key]);
  // The reading line a fifth down the window: below the header and the bar of
  // parts (some 100 px of some 640 on a small tablet; the header alone on a
  // phone), so a part counts as read once its heading has gone under them.
  const active = useScrollSpy(ids, { line: 0.2 });
  // On a phone the first view sticks under the header with the card's buttons
  // under it, and shrinks as the controls rise beneath it (`phone-stage.ts`).
  const tryItPart = useRef<HTMLElement>(null);
  usePhoneStage(tryItPart);
  return (
    <div className={PAGE_SHELL}>
      {/* The way back to the list, now that the header names no exhibit. */}
      <TextLink href={EXHIBITS_PATH} className="inline-flex w-fit items-center gap-1 text-sm">
        <ArrowLeft className="size-4" aria-hidden />
        {t("experiments.overview.all")}
      </TextLink>
      <PageHeader
        size="sm"
        eyebrow={t("experiments.frame.eyebrow")}
        title={t(`experiments.exhibits.${exhibit}.title`)}
        description={t(`experiments.exhibits.${exhibit}.summary`)}
      />

      <CheckStatus exhibit={exhibit} hasCases={hasCases} />

      {/* The parts as a bar held under the site's header while the page
          scrolls (Marcel, 2026-11-24): every page has the same parts, so a
          reader can jump to the trick or the checks of any exhibit and sees
          where in the page they are. The kit's (0.66), built from this site's
          first one; a jump adds no history entry, and the mark is worked out
          in the browser alone. Out to the column's edges, as the header. On a
          phone the parts are the bar along its foot instead (`ExhibitBar`,
          Marcel, 2026-12-04), with the way on beside them. */}
      <PageContents
        variant="bar"
        items={parts}
        activeId={active}
        labels={{ title: t("experiments.frame.parts") }}
        className="top-14 -mx-3 px-3 max-md:hidden md:-mx-6 md:px-6"
      />
      <ExhibitBar
        parts={barParts}
        active={active}
        randomHref={randomHref(exhibit)}
        nextHref={next.exhibit !== exhibit ? next.path : undefined}
      />

      <Card padding="md" density="compact" className="border-l-4 border-l-brand">
        <div className="flex gap-3">
          <FlaskConical className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
          <div className="min-w-0 space-y-2">
            <SectionLabel as="h2">{t("experiments.frame.at_the_exhibit")}</SectionLabel>
            {/* All of it, unfolded: every exhibit's text here is two or three
                short paragraphs (at most some 600 characters), so a fold saved
                a few lines and cost a click (Marcel, 2026-11-23). */}
            <div className={`space-y-2 text-sm text-primary ${PROSE}`}>{atTheExhibit}</div>
          </div>
        </div>
      </Card>

      {/* Anything the reader does in here is trying the exhibit: the
          overview ticks it from then on (`tried.ts`). Captured, so a control
          that stops its event still counts. */}
      <section
        ref={tryItPart}
        className="try-it space-y-4"
        aria-labelledby={PARTS.tryIt}
        onPointerDownCapture={tried}
        onKeyDownCapture={tried}
      >
        <SectionLabel as="h2" id={PARTS.tryIt} className={PART_TARGET}>
          {t("experiments.frame.try_it")}
        </SectionLabel>
        {children}
        {/* The examples are settings like the sliders: right under the play,
            and on a phone under its stuck picture, which stays in sight while
            the reader sets the exhibit to one (Marcel, 2026-12-14). */}
        <CheckSection exhibit={exhibit} checks={checks} />
      </section>

      {/* The trick after the play and its examples, the formulas last (Marcel, 2026-12-14). */}
      <Card padding="md" density="compact" className="space-y-3">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lightbulb className="size-5 shrink-0 text-success" aria-hidden />
            <CardTitle as="h2" id={PARTS.sweetSpot} className={PART_TARGET}>
              {t("experiments.frame.sweet_spot")}
            </CardTitle>
          </div>
        </CardHeader>
        <div className={`space-y-3 text-sm text-secondary ${PROSE}`}>{sweetSpot}</div>
      </Card>

      <Background>{whatHappens}</Background>

      {computed && (
        <Card padding="md" density="compact" className="space-y-3">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Cpu className="size-5 shrink-0 text-brand" aria-hidden />
              <CardTitle as="h2" id={PARTS.computed} className={PART_TARGET}>
                {t("experiments.frame.computed")}
              </CardTitle>
            </div>
          </CardHeader>
          <div className={`space-y-3 text-sm text-secondary ${PROSE}`}>{computed}</div>
          {lessons.length > 0 && (
            <nav aria-label={t("experiments.computed.course")} className="space-y-2">
              <p className="text-sm text-secondary">{t("experiments.computed.course")}</p>
              <div className="flex flex-wrap gap-2">
                {lessons.map((lesson) => (
                  <Button key={lesson} variant="secondary" size="sm" href={lessonEntry(lesson).path}>
                    {t(`experiments.computed.links.${lesson}`)}
                    <ArrowRight className="size-4" aria-hidden />
                  </Button>
                ))}
              </div>
            </nav>
          )}
        </Card>
      )}

      {/* Where to go on: back to the list, on to the next exhibit, or to any;
          on a phone the last two are in the bar along its foot. */}
      <nav aria-label={t("experiments.frame.onward")} className="flex flex-wrap items-center justify-between gap-3">
        <TextLink href={EXHIBITS_PATH} className="inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="size-4" aria-hidden />
          {t("experiments.overview.all")}
        </TextLink>
        <div className="flex flex-wrap gap-2 max-md:hidden">
          <RandomButton from={exhibit} />
          {next.exhibit !== exhibit && (
            <Button variant="secondary" size="sm" href={next.path}>
              {t("experiments.frame.next", { name: t(`experiments.exhibits.${next.exhibit}.short`) })}
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          )}
        </div>
      </nav>
    </div>
  );
}
