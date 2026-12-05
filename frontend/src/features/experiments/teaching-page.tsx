import { Link, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { GraduationCap, Printer } from "lucide-react";
import { Button, Chip, TextLink, usePageSeo } from "@eifi1/ui-kit";
// From the course's list, not from the frame: the frame brings KaTeX along.
import { lessonEntry } from "@/features/course/lessons";
import { PAGE_SHELL } from "@/shared/ui/page-shell";
import { EXHIBITS, LEVELS, TOPICS_SHOWN, levelOf, type Exhibit, type ExhibitEntry, type Topic } from "./exhibits";
import { CHECKS_HASH, TEACHING, TEACHING_PATH, areaKey, type TeachingEntry } from "./teaching";

/**
 * Every exhibit for a teacher (Marcel, 2026-12-05: "Tabelle + Pilot 10";
 * `docs/plan.md`, "More ways in"): its question, its topics, how deep the
 * computation goes, the course's lessons it stands on and the way to its
 * checks and their sources, filtered by topic and level in the address, and
 * plain on paper. For the ten exhibits of the pilot (`teaching.ts`), a box "In
 * class" under it: the school levels it suits, about how long it takes, the
 * Lehrplan 21's areas it touches (to place it: the page says the exhibits
 * follow no curriculum), two questions to follow on with and the
 * misconception it shows up.
 *
 * All but the box is the site's own data; the box is a judgement Marcel
 * checks before it grows to every exhibit.
 */
export function TeachingPage() {
  const { t } = useTranslation();
  usePageSeo({
    canonicalPath: TEACHING_PATH,
    title: `${t("experiments.teaching_page.title")} — ${t("app.name")}`,
    description: t("experiments.teaching_page.lead"),
  });
  const [params, setParams] = useSearchParams();
  const topic = TOPICS_SHOWN.find((tp) => tp === params.get("topic")) ?? null;
  const level = LEVELS.find((lv) => lv === params.get("level")) ?? null;
  const update = (key: "topic" | "level", value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  // The pilot's first, so a teacher meets what the page offers most of.
  const shown = EXHIBITS.filter(
    (entry) => (topic === null || entry.topics.includes(topic)) && (level === null || levelOf(entry) === level),
  ).sort((a, b) => Number(Boolean(TEACHING[b.exhibit])) - Number(Boolean(TEACHING[a.exhibit])));
  return (
    <div className={PAGE_SHELL}>
      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-semibold text-primary md:text-4xl">
            {t("experiments.teaching_page.title")}
          </h1>
          <p className="max-w-[65ch] text-sm text-secondary md:text-base">{t("experiments.teaching_page.lead")}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => window.print()} className="print:hidden">
          <Printer className="size-4" aria-hidden />
          {t("experiments.teaching_page.print")}
        </Button>
      </div>
      <div className="space-y-2 print:hidden">
        <div role="group" aria-label={t("experiments.overview.topics_label")} className="flex flex-wrap gap-2">
          <Chip onClick={() => update("topic", null)} selected={topic === null}>
            {t("experiments.overview.all_topics")}
          </Chip>
          {TOPICS_SHOWN.map((tp) => (
            <Chip key={tp} onClick={() => update("topic", topic === tp ? null : tp)} selected={topic === tp}>
              {t(`experiments.topics.${tp}`)}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted" aria-hidden>
            {t("experiments.overview.level.label")}
          </span>
          <div role="group" aria-label={t("experiments.overview.level.group")} className="flex flex-wrap gap-2">
            <Chip onClick={() => update("level", null)} selected={level === null}>
              {t("experiments.overview.level.any")}
            </Chip>
            {LEVELS.map((lv) => (
              <Chip key={lv} onClick={() => update("level", level === lv ? null : lv)} selected={level === lv}>
                {t(`experiments.levels.${lv}`)}
              </Chip>
            ))}
          </div>
        </div>
      </div>
      <p className="font-mono text-caption text-muted">
        {t("experiments.teaching_page.count", { count: shown.length, total: EXHIBITS.length })}
      </p>
      {shown.length === 0 ? (
        <p className="py-8 text-center text-secondary">{t("experiments.overview.none")}</p>
      ) : (
        <ul className="divide-y divide-subtle border-y border-subtle">
          {shown.map((entry) => (
            <li key={entry.exhibit} className="break-inside-avoid py-4">
              <TeachingRow entry={entry} />
            </li>
          ))}
        </ul>
      )}
      <p className="text-caption text-muted">{t("experiments.overview.credit")}</p>
    </div>
  );
}

function TeachingRow({ entry }: { entry: ExhibitEntry }) {
  const { t } = useTranslation();
  const teaching = TEACHING[entry.exhibit];
  return (
    <article aria-labelledby={`teach-${entry.exhibit}`} className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`teach-${entry.exhibit}`} className="text-base font-semibold text-primary">
          <Link to={entry.path} className="hover:text-brand">
            {t(`experiments.exhibits.${entry.exhibit}.title`)}
          </Link>
        </h2>
        <p className="text-caption text-muted">
          {entry.topics.map((tp: Topic) => t(`experiments.topics.${tp}`)).join(" · ")} ·{" "}
          {t("experiments.overview.level.label")} {t(`experiments.levels.${levelOf(entry)}`)}
        </p>
      </div>
      <p className="max-w-[75ch] font-serif text-base text-primary">
        {t(`experiments.exhibits.${entry.exhibit}.question`)}
      </p>
      <p className="text-caption text-muted">
        {entry.lessons.length > 0 && (
          <>
            {t("experiments.overview.builds_on")}{" "}
            {entry.lessons.map((lesson, i) => (
              <span key={lesson}>
                {i > 0 && ", "}
                <TextLink href={lessonEntry(lesson).path} tone="muted">
                  {t(`experiments.computed.links.${lesson}`)}
                </TextLink>
              </span>
            ))}
            {" · "}
          </>
        )}
        <TextLink href={`${entry.path}${CHECKS_HASH}`} tone="muted">
          {t("experiments.teaching_page.sources")}
        </TextLink>
      </p>
      {teaching && <InClass exhibit={entry.exhibit} teaching={teaching} />}
    </article>
  );
}

/** The pilot's box: what a teacher needs beyond the page. */
function InClass({ exhibit, teaching }: { exhibit: Exhibit; teaching: TeachingEntry }) {
  const { t } = useTranslation();
  const { levels, minutes, areas } = teaching;
  return (
    <section
      aria-label={t("experiments.teaching_page.in_class")}
      className="max-w-[75ch] space-y-2 rounded-lg border border-subtle bg-surface p-3 text-sm"
    >
      <p className="flex flex-wrap items-center gap-x-2 font-semibold text-primary">
        <GraduationCap className="size-4 text-brand" aria-hidden />
        {t("experiments.teaching_page.in_class")}
        <span className="font-normal text-muted">
          {levels.map((lv) => t(`experiments.teaching_page.school.${lv}`)).join(" · ")} ·{" "}
          {t("experiments.teaching_page.minutes", { count: minutes })}
        </span>
      </p>
      <p className="text-muted">
        {t("experiments.teaching_page.curriculum")}{" "}
        {areas.map((area) => `${area} ${t(`experiments.teaching_page.lp21.${areaKey(area)}`)}`).join(" · ")}
      </p>
      <div>
        <p className="text-muted">{t("experiments.teaching_page.follow_up")}</p>
        <ol className="list-decimal ps-5 text-secondary">
          <li>{t(`experiments.teaching.${exhibit}.q1`)}</li>
          <li>{t(`experiments.teaching.${exhibit}.q2`)}</li>
        </ol>
      </div>
      <div>
        <p className="text-muted">{t("experiments.teaching_page.misconception")}</p>
        <p className="text-secondary">{t(`experiments.teaching.${exhibit}.misconception`)}</p>
      </div>
    </section>
  );
}
