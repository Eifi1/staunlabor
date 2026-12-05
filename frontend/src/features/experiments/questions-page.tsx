import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { usePageSeo } from "@eifi1/ui-kit";
import { PAGE_SHELL } from "@/shared/ui/page-shell";
import { EXHIBITS, QUESTIONS_PATH, TOPICS_SHOWN } from "./exhibits";
import { TOPIC_ENTRIES } from "./topics";
import { useTried } from "./tried";

/**
 * Every exhibit's question, without its answer, each a way into its exhibit
 * (Marcel, 2026-12-05; `docs/plan.md`, "More ways in"): "Erst spielen, dann
 * rechnen" begins with a question one would like answered. Grouped by each
 * exhibit's first topic, in `TOPICS`' order, so an exhibit stands once; the
 * exhibit's name under its question, and a tick once it was tried here.
 *
 * Only the question: the summary and the answer are the exhibit's, and a
 * reader who sees the answer here has nothing left to find there.
 */
export function QuestionsPage() {
  const { t } = useTranslation();
  usePageSeo({
    canonicalPath: QUESTIONS_PATH,
    title: `${t("experiments.question_page.title")} — ${t("app.name")}`,
    description: t("experiments.question_page.lead"),
  });
  const tried = useTried((s) => s.tried);
  const groups = TOPICS_SHOWN.map((topic) => ({
    topic,
    entries: EXHIBITS.filter((entry) => entry.topics[0] === topic),
  })).filter((group) => group.entries.length > 0);
  return (
    <div className={PAGE_SHELL}>
      <div className="space-y-1 pt-2">
        <div className="flex items-baseline gap-3">
          <h1 className="font-serif text-3xl font-semibold text-primary md:text-4xl">
            {t("experiments.question_page.title")}
          </h1>
          <span className="font-mono text-sm text-muted">{EXHIBITS.length}</span>
        </div>
        <p className="max-w-[65ch] text-sm text-secondary md:text-base">{t("experiments.question_page.lead")}</p>
      </div>
      {groups.map(({ topic, entries }) => {
        const Icon = TOPIC_ENTRIES[topic].icon;
        return (
          <section key={topic} aria-labelledby={`questions-${topic}`} className="space-y-2 pt-2">
            <h2
              id={`questions-${topic}`}
              className="flex items-center gap-2 border-b border-subtle pb-1 font-serif text-xl font-semibold text-primary"
            >
              <Icon className="size-5 shrink-0 text-brand" aria-hidden />
              {t(`experiments.topics.${topic}`)}
            </h2>
            <ul className="grid grid-cols-1 gap-x-6 md:grid-cols-2">
              {entries.map((entry) => (
                <li key={entry.exhibit}>
                  <Link
                    to={entry.path}
                    className="group block rounded-md px-2 py-2 transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <span className="block font-serif text-base text-primary group-hover:text-brand md:text-lg">
                      {t(`experiments.exhibits.${entry.exhibit}.question`)}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 text-caption text-muted">
                      {t(`experiments.exhibits.${entry.exhibit}.title`)}
                      {tried.includes(entry.exhibit) && (
                        <>
                          <Check className="size-3.5 text-success" aria-hidden />
                          <span className="sr-only">{t("experiments.overview.tried.mark")}</span>
                        </>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="text-caption text-muted">{t("experiments.overview.credit")}</p>
    </div>
  );
}
