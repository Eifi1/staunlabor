import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle, TextLink, usePageSeo } from "@eifi1/ui-kit";
import { PAGE_SHELL } from "@/shared/ui/page-shell";
import { FittedPreview } from "./fitted-preview";
import { EXHIBITS, TOPICS_SHOWN, type Exhibit, type Topic } from "./exhibits";
import { TOPIC_ENTRIES, TOPICS_PATH, exhibitsAbout, topicHref } from "./topics";

/**
 * The topics, each a card (Marcel, 2026-12-05: the "Themenbereiche" listed
 * "inklusive Beschreibung und ansprechender Bebilderung"; `docs/plan.md`, "The
 * sidebar and the topics"): the drawing of one of its exhibits, its name and
 * icon, how many exhibits are about it, two or three sentences on what it is
 * about and what can be tried, and the three exhibits those sentences name.
 * The whole card leads to the page of every exhibit filtered by the topic,
 * where the same picture and text stand at the head (`TopicHead`).
 *
 * In `TOPICS`' order, the chips' on the page of every exhibit, and only the
 * topics an exhibit is about (`TOPICS_SHOWN`).
 */
export function TopicsPage() {
  const { t } = useTranslation();
  usePageSeo({
    canonicalPath: TOPICS_PATH,
    title: `${t("experiments.topic_page.title")} — ${t("app.name")}`,
    description: t("experiments.topic_page.lead"),
  });
  return (
    <div className={PAGE_SHELL}>
      <div className="space-y-1 pt-2">
        <div className="flex items-baseline gap-3">
          <h1 className="font-serif text-3xl font-semibold text-primary md:text-4xl">
            {t("experiments.topic_page.title")}
          </h1>
          <span className="font-mono text-sm text-muted">{TOPICS_SHOWN.length}</span>
        </div>
        <p className="max-w-[65ch] text-sm text-secondary md:text-base">{t("experiments.topic_page.lead")}</p>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOPICS_SHOWN.map((topic) => (
          <li key={topic} className="flex">
            <TopicCard topic={topic} />
          </li>
        ))}
      </ul>
      <p className="text-caption text-muted">{t("experiments.overview.credit")}</p>
    </div>
  );
}

/** The picture's height on a card: the exhibit cards' own, so a topic's
 *  picture and its exhibits' read as one family. */
const PICTURE_HEIGHT = 200;

/** Held still, playing while pointed at or holding the focus, as an exhibit
 *  card's drawing. */
function useLive() {
  const [live, setLive] = useState(false);
  return {
    live,
    handlers: {
      onPointerEnter: () => setLive(true),
      onPointerLeave: () => setLive(false),
      onFocus: () => setLive(true),
      onBlur: () => setLive(false),
    },
  };
}

function exhibitPath(exhibit: Exhibit): string {
  return EXHIBITS.find((entry) => entry.exhibit === exhibit)?.path ?? `/${exhibit}`;
}

function TopicCard({ topic }: { topic: Topic }) {
  const { t } = useTranslation();
  const { icon: Icon, picture, examples } = TOPIC_ENTRIES[topic];
  const { live, handlers } = useLive();
  return (
    <Card
      padding="md"
      density="compact"
      className="relative flex w-full flex-col gap-3 transition-colors hover:border-brand has-[a[data-card]:focus-visible]:ring-2 has-[a[data-card]:focus-visible]:ring-brand"
      {...handlers}
    >
      <FittedPreview
        exhibit={picture}
        still={!live}
        height={PICTURE_HEIGHT}
        plain
        box="rounded-lg bg-surface-2"
        frame="p-3"
      />
      <CardHeader>
        <div className="flex items-start gap-2">
          <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <CardTitle as="h2">
                {/* Stretched over the card, so the whole card leads to the topic. */}
                <Link
                  to={topicHref(topic)}
                  data-card
                  className="outline-none after:absolute after:inset-0 after:content-['']"
                >
                  {t(`experiments.topics.${topic}`)}
                </Link>
              </CardTitle>
              <span className="font-mono text-caption text-muted">
                {t("experiments.topic_page.count", { count: exhibitsAbout(topic).length })}
              </span>
            </div>
            <CardDescription>{t(`experiments.topic_page.about.${topic}`)}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <p className="mt-auto text-caption text-muted">
        {t("experiments.topic_page.examples")}{" "}
        {examples.map((exhibit, i) => (
          <span key={exhibit}>
            {i > 0 && " · "}
            {/* Above the card's own link: straight into the exhibit. */}
            <TextLink href={exhibitPath(exhibit)} tone="muted" className="relative z-10">
              {t(`experiments.exhibits.${exhibit}.title`)}
            </TextLink>
          </span>
        ))}
      </p>
    </Card>
  );
}

/**
 * The topic at the head of the page of every exhibit while it filters by it:
 * the topic's picture, name and text, and the way to the other topics.
 */
export function TopicHead({ topic }: { topic: Topic }) {
  const { t } = useTranslation();
  const { icon: Icon, picture } = TOPIC_ENTRIES[topic];
  const { live, handlers } = useLive();
  return (
    <section
      aria-labelledby="topic-head"
      className="flex flex-col gap-4 rounded-xl border border-subtle bg-surface p-4 sm:flex-row sm:items-center"
      {...handlers}
    >
      <FittedPreview
        exhibit={picture}
        still={!live}
        height={150}
        plain
        box="w-full shrink-0 rounded-lg bg-surface-2 sm:w-72"
        frame="p-2"
      />
      <div className="min-w-0 space-y-2">
        <h2 id="topic-head" className="flex items-center gap-2 font-serif text-2xl font-semibold text-primary">
          <Icon className="size-5 shrink-0 text-brand" aria-hidden />
          {t(`experiments.topics.${topic}`)}
        </h2>
        <p className="max-w-[65ch] text-sm text-secondary md:text-base">{t(`experiments.topic_page.about.${topic}`)}</p>
        <TextLink href={TOPICS_PATH}>{t("experiments.topic_page.overview")}</TextLink>
      </div>
    </section>
  );
}
