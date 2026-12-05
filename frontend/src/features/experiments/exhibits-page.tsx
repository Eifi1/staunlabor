import { useState } from "react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { RotateCcw } from "lucide-react";
import { Button, Chip, ProgressBar, usePageSeo } from "@eifi1/ui-kit";
import { PAGE_SHELL } from "@/shared/ui/page-shell";
import { ExhibitGrid } from "./exhibit-cards";
import { EXHIBITS, EXHIBITS_PATH, LATEST_SERIES, LEVELS, TOPICS_SHOWN, isNew, levelOf, type Topic } from "./exhibits";
import { RandomButton } from "./random-button";
import { TopicHead } from "./topics-page";
import { useTried } from "./tried";
import { dayIn, weekOf, weeklyExhibit } from "./weekly";

/**
 * Every exhibit, on a page of its own (Marcel, 2026-11-20: the front page
 * shows a few, "es soll doch weiterhin eine separate Seite mit allen
 * Exponaten geben"): filtered by what they are about, ticked once tried on
 * this device (`tried.ts`), and growing as the reader scrolls
 * (`ExhibitGrid`).
 *
 * The filters are in the address (`?topic=flow`), so the browser's back
 * button from an exhibit returns to the list as it was, filters and depth. A
 * topic chosen stands at the head of the list with its picture and text, as on
 * the topics' page (`TopicHead`, Marcel, 2026-12-05). Beside the topics, how
 * deep the computation goes (`?level=odes`, `levelOf`) and, once one was
 * tried, the exhibits not tried yet (`?untried=1`; Marcel, 2026-12-05). The
 * sidebar's "Neu" is this list with the latest series alone (`?new=1`).
 */
export function ExhibitsPage() {
  const { t } = useTranslation();
  usePageSeo({
    canonicalPath: EXHIBITS_PATH,
    title: `${t("experiments.overview.all")} — ${t("app.name")}`,
    description: t("experiments.list.lead"),
  });
  const [week] = useState(() => weekOf(dayIn()));
  const current = weeklyExhibit(week);
  const tried = useTried((s) => s.tried);
  const forget = useTried((s) => s.forget);
  const [params, setParams] = useSearchParams();
  // "induction" became "electricity" on 2026-12-01: an old link keeps its filter.
  const asked = params.get("topic") === "induction" ? "electricity" : params.get("topic");
  const topic = TOPICS_SHOWN.find((tp) => tp === asked) ?? null;
  const level = LEVELS.find((lv) => lv === params.get("level")) ?? null;
  const untried = params.get("untried") === "1" && tried.length > 0;
  const fresh = params.get("new") === "1";
  const locale = useLocale();
  // One filter changed, the others kept; the old "induction" written anew.
  const update = (change: { topic?: Topic | null; level?: string | null; untried?: string | null; new?: null }) => {
    const next = new URLSearchParams(params);
    if (topic) next.set("topic", topic);
    for (const [key, value] of Object.entries(change)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };
  const choose = (next: Topic | null) => update({ topic: next });
  const shown = EXHIBITS.filter(
    (entry) =>
      (topic === null || entry.topics.includes(topic)) &&
      (level === null || levelOf(entry) === level) &&
      (!untried || !tried.includes(entry.exhibit)) &&
      (!fresh || isNew(entry)),
  );
  const filters = `${topic ?? ""}|${level ?? ""}|${untried ? "untried" : ""}|${fresh ? "new" : ""}`;
  return (
    <div className={PAGE_SHELL}>
      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div className="space-y-1">
          <div className="flex items-baseline gap-3">
            <h1 className="font-serif text-3xl font-semibold text-primary md:text-4xl">
              {t("experiments.overview.all")}
            </h1>
            <span className="font-mono text-sm text-muted">{EXHIBITS.length}</span>
          </div>
          <p className="max-w-[65ch] text-sm text-secondary md:text-base">{t("experiments.list.lead")}</p>
        </div>
        {tried.length > 0 && (
          <Button variant="ghost" size="sm" onClick={forget}>
            <RotateCcw className="size-4" aria-hidden />
            {t("experiments.overview.tried.forget")}
          </Button>
        )}
      </div>
      {/* Only once the reader has tried one: "0 of 35" to a newcomer reads as homework. */}
      {tried.length > 0 && (
        <ProgressBar
          label={t("experiments.overview.tried.label")}
          value={tried.length}
          max={EXHIBITS.length}
          showValue
          formatValue={(v, max) => t("experiments.overview.tried.count", { tried: v, total: max })}
          tone="success"
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={t("experiments.overview.topics_label")} className="flex flex-wrap gap-2">
          <Chip onClick={() => choose(null)} selected={topic === null}>
            {t("experiments.overview.all_topics")}
          </Chip>
          {TOPICS_SHOWN.map((tp) => (
            <Chip key={tp} onClick={() => choose(topic === tp ? null : tp)} selected={topic === tp}>
              {t(`experiments.topics.${tp}`)}
            </Chip>
          ))}
        </div>
        {/* Within the chosen topic: the list's own question, "one of these". */}
        <RandomButton topic={topic} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted" aria-hidden>
          {t("experiments.overview.level.label")}
        </span>
        <div role="group" aria-label={t("experiments.overview.level.group")} className="flex flex-wrap gap-2">
          <Chip onClick={() => update({ level: null })} selected={level === null}>
            {t("experiments.overview.level.any")}
          </Chip>
          {LEVELS.map((lv) => (
            <Chip key={lv} onClick={() => update({ level: level === lv ? null : lv })} selected={level === lv}>
              {t(`experiments.levels.${lv}`)}
            </Chip>
          ))}
        </div>
        {/* Only once one was tried, as the count above. */}
        {tried.length > 0 && (
          <Chip onClick={() => update({ untried: untried ? null : "1" })} selected={untried}>
            {t("experiments.overview.untried")}
          </Chip>
        )}
      </div>
      {/* Its own key beside the list's, which is the topic's name too. */}
      {fresh && (
        <section
          aria-labelledby="new-head"
          className="flex flex-wrap items-baseline justify-between gap-3 rounded-xl border border-subtle bg-surface p-4"
        >
          <h2 id="new-head" className="font-serif text-2xl font-semibold text-primary">
            {t("experiments.overview.new.title", {
              date: new Intl.DateTimeFormat(locale, {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              }).format(new Date(`${LATEST_SERIES}T00:00:00Z`)),
            })}
          </h2>
          <Button variant="ghost" size="sm" onClick={() => update({ new: null })}>
            {t("experiments.overview.new.all")}
          </Button>
        </section>
      )}
      {topic && <TopicHead key={`head-${topic}`} topic={topic} />}
      {/* A list of its own per filter: it starts short again, and keeps its
          own length for the way back. */}
      {shown.length === 0 ? (
        <p className="py-8 text-center text-secondary">{t("experiments.overview.none")}</p>
      ) : (
        <ExhibitGrid key={filters} entries={shown} current={current} progressive memory={filters} />
      )}
      <p className="text-caption text-muted">{t("experiments.overview.credit")}</p>
    </div>
  );
}
