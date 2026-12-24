/**
 * Beside the number line: the status, how many numbers there are, where the
 * next question cuts, and the figures.
 *
 * Apart from `halving-page.tsx`, which holds the state and the play, for the
 * size limits (Marcel, 2026-12-11).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { begun, cutAt, cutOf, leftOf, SIZES, type Setup } from "./halving-state";
import { effort, LEAST_SHARE, least, MOST_SHARE, oneByOne, sizeOf, withALie } from "./simulate/halving";

const useSay = () => {
  const { t } = useTranslation();
  const locale = useLocale();
  return (key: string, numbers: Record<string, number> = {}) =>
    t(
      `experiments.halving.play.${key}`,
      Object.fromEntries(Object.entries(numbers).map(([name, value]) => [name, formatNumber(value, 0, locale)])),
    );
};
type Say = ReturnType<typeof useSay>;

/** The question that stands, the last answer, or the number and how many questions it took. */
function statusOf(say: Say, setup: Setup): string {
  const { who, numbers, asked } = setup;
  const i = asked.length;
  const cut = cutOf(setup);
  const last = asked[i - 1];
  if (cut === null) {
    const found = { x: leftOf(setup).low, i, least: least(numbers) };
    return say(`status.found_${who}`, found);
  }
  if (who === "reader") return i ? say("status.question", { i: i + 1, cut }) : say("status.think", { numbers, cut });
  if (!last) return say(`status.start_${who}`, { numbers });
  return say(last.greater ? "status.yes" : "status.no", { cut: last.cut });
}

/** Where the next question cuts: a share for the page's questions, a number for the reader's own. */
function CutSlider({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const say = useSay();
  const left = leftOf(setup);
  const cut = cutOf(setup);
  if (setup.who === "reader")
    return (
      <SliderField
        label={say("share")}
        unit="%"
        value={setup.share}
        min={LEAST_SHARE}
        max={MOST_SHARE}
        step={1}
        digits={0}
        marks={[25, 33]}
        hint={say("share_hint")}
        // Another way of cutting is another game: its "at most" holds from the first question on.
        onChange={(v) =>
          onSetup(begun({ ...setup, share: Math.min(MOST_SHARE, Math.max(LEAST_SHARE, Math.round(v))) }))
        }
      />
    );
  return (
    <SliderField
      label={say("cut")}
      unit=""
      value={cut ?? left.low}
      min={left.low}
      max={Math.max(left.low + 1, left.high - 1)}
      step={1}
      digits={0}
      disabled={cut === null}
      readoutClassName="w-40"
      onChange={(v) => onSetup(cutAt(setup, v))}
    />
  );
}

export function HalvingColumn({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const say = useSay();
  const { t } = useTranslation();
  const locale = useLocale();
  const { numbers, who } = setup;
  // What the page tells the asking reader is what halving would take.
  const share = who === "reader" ? setup.share : MOST_SHARE;
  const { most, average } = useMemo(() => effort(numbers, share), [numbers, share]);
  const left = sizeOf(leftOf(setup));
  const tile = (key: string, value: number, note: string) => ({ key, label: say(key), value, digits: 0, note });
  const facts = {
    share: formatNumber(share, 0, locale),
    average: formatNumber(average, 2, locale),
    most: formatNumber(most, 0, locale),
    one: formatNumber(oneByOne(numbers), 1, locale),
    lie: formatNumber(withALie(numbers), 0, locale),
  };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(say, setup)}
      </p>
      <CutSlider setup={setup} onSetup={onSetup} />
      <ToggleGroup
        label={say("numbers")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(numbers)}
        onChange={(next: string) => onSetup(begun({ ...setup, numbers: Number(next) }))}
        options={SIZES.map((size) => ({
          value: String(size),
          label: size < 1e6 ? formatNumber(size, 0, locale) : say(`sizes.${size}`),
        }))}
      />
      <Figures
        tiles={[
          tile("asked", setup.asked.length, say(who === "reader" ? "asked_note" : "asked_note_own", { most })),
          tile("left", left, say("left_note", { numbers })),
          tile("missing", least(left), say("missing_note")),
        ]}
      />
      <p className="text-sm">{t(`experiments.halving.play.facts${who === "reader" ? "" : "_own"}`, facts)}</p>
      <p className="text-sm">{t("experiments.halving.play.others", facts)}</p>
    </>
  );
}
