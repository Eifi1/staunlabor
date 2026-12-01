import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { Dices } from "lucide-react";
import type { Exhibit, Topic } from "./exhibits";
import { randomHref } from "./random-exhibit";

/**
 * The button to a random exhibit, a link to `/random` (`random-exhibit.ts`):
 * from the exhibit the visitor is on, within the topic they chose.
 */
export function RandomButton({ from, topic, className }: { from?: Exhibit; topic?: Topic | null; className?: string }) {
  const { t } = useTranslation();
  return (
    <Button variant="secondary" size="sm" href={randomHref(from, topic)} className={className}>
      <Dices className="size-4" aria-hidden />
      {topic
        ? t("experiments.random.within", { topic: t(`experiments.topics.${topic}`) })
        : t("experiments.random.label")}
    </Button>
  );
}
