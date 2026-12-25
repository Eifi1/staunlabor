import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MoseleyRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/moseley";
import { ExhibitFrame } from "./exhibit-frame";
import { MoseleyComputed, MoseleyModel, MoseleyTrick } from "./moseley-sections";
import { DriftView, LadderView } from "./moseley-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MOST_EMPTY, SPOT_KEYS, type Ladder, type MoseleyFigures, type Spot } from "./simulate/moseley";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The elements on both sides of a spot, as their symbols. */
const PAIRS: Record<Spot, string> = { cobalt: "Co, Ni", "43": "Mo–Ru", "61": "Nd–Sm", "72": "Er–Ta", "75": "W–Os" };
const EMPTIES = ["0", "1", String(MOST_EMPTY)] as const;
/** The preview's turn: each spot first without an empty place, then with one, so long each, s. */
const SHOW: readonly Spot[] = ["43", "61", "72", "75"];
const EACH_S = 2;

const clamp = (v: number) => Math.min(MOST_EMPTY, Math.max(0, Math.round(v)));

/** The row a check case asks for, over the reader's. */
function ladderFrom(current: Ladder, setting: CheckSetting): Ladder {
  const empty = (key: "empty_43" | "empty_61" | "empty_72" | "empty_75") =>
    clamp(settingNumber(setting, key, current[key]));
  return {
    spot: SPOT_KEYS.find((spot) => spot === setting.spot) ?? current.spot,
    order: setting.order === "xray" || setting.order === "weight" ? setting.order : current.order,
    empty_43: empty("empty_43"),
    empty_61: empty("empty_61"),
    empty_72: empty("empty_72"),
    empty_75: empty("empty_75"),
  };
}

/**
 * The numbers of the elements (`experiments.moseley`): Moseley's X-ray lines in a row, the places the reader leaves empty, and
 * whether the count comes out, from the browser port (`simulate/moseley.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function MoseleyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.moseley as MoseleyRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="moseley"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.moseley.at.film")}</p>
          <p>{t("experiments.moseley.at.steps")}</p>
          <p>{t("experiments.moseley.at.play")}</p>
        </>
      }
      whatHappens={<MoseleyModel />}
      computed={<MoseleyComputed />}
      sweetSpot={<MoseleyTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MoseleyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Spot after spot, first with an element missing and then with its place left empty, for the overview. */
export function MoseleyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moseley as MoseleyRequest | undefined;
  return start ? <MoseleyShow start={start} paused={paused} /> : <PreviewPending />;
}

function MoseleyShow({ start, paused }: { start: Ladder } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((now) => now + dt));
  const turn = Math.floor(clock / EACH_S) % (2 * SHOW.length);
  const empty = turn % 2;
  const shown = figures({
    ...start,
    spot: SHOW[Math.floor(turn / 2)],
    ...{ empty_43: empty, empty_61: empty, empty_72: empty, empty_75: empty },
  });
  return <LadderView shown={shown} />;
}

/** What the lines say of the count at the reader's spot, in words. */
function MoseleyStatus({ ladder, shown }: { ladder: Ladder; shown: MoseleyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.moseley.play.status.${key}`, o);
  const jump = formatNumber(Math.abs(shown.jump), 2, locale);
  const said: string[] = [];
  if (ladder.spot === "cobalt") said.push(s(shown.needed === 0 ? "forward" : "back", { jump }));
  else {
    const verdict = shown.needed > 0 ? "few" : shown.needed < 0 ? "many" : "right";
    said.push(s(verdict, { pair: s(`pairs.${ladder.spot}`), jump, counted: String(shown.counted) }));
    if (verdict === "right") said.push(s(`found.${ladder.spot}`));
  }
  if (shown.right === SPOT_KEYS.length) said.push(s("all"));
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {said.join(" ")}
    </p>
  );
}

/** The spot, and there the empty places or the order: buttons, so that every tap shows on the film at once. */
function MoseleyControls({ ladder, onLadder }: { ladder: Ladder; onLadder: (l: Ladder) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.moseley.play.${key}`);
  const { spot } = ladder;
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("spot")}
        labelPlacement="above"
        size="sm"
        value={spot}
        onChange={(v: string) => onLadder({ ...ladder, spot: SPOT_KEYS.find((key) => key === v) ?? spot })}
        options={SPOT_KEYS.map((key) => ({ value: key, label: PAIRS[key] }))}
      />
      {spot === "cobalt" ? (
        <ToggleGroup
          label={p("order")}
          labelPlacement="above"
          size="sm"
          value={ladder.order}
          onChange={(v: string) => onLadder({ ...ladder, order: v === "xray" ? "xray" : "weight" })}
          options={(["weight", "xray"] as const).map((key) => ({ value: key, label: p(`orders.${key}`) }))}
        />
      ) : (
        <ToggleGroup
          label={p("empty")}
          labelPlacement="above"
          size="sm"
          value={String(ladder[`empty_${spot}`])}
          onChange={(v: string) => onLadder({ ...ladder, [`empty_${spot}`]: clamp(Number(v)) })}
          options={EMPTIES.map((key) => ({ value: key, label: key }))}
        />
      )}
      <p className="text-caption text-muted">{p(spot === "cobalt" ? "order_hint" : "empty_hint")}</p>
    </div>
  );
}

function MoseleyPlay({ start }: { start: Ladder }) {
  const { t } = useTranslation();
  const [ladder, setLadder] = useState(start);
  const shown = figures(ladder);

  // A check case's "Set it up": its spot, order and empty places.
  useCheckSetting("moseley", (setting) => {
    setLadder(ladderFrom(ladder, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.moseley.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LadderView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DriftView ladder={ladder} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.moseley.drift.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MoseleyControls ladder={ladder} onLadder={setLadder} />
          <MoseleyStatus ladder={ladder} shown={shown} />
          <Figures
            tiles={[
              { key: "right", label: p("right_tile"), value: shown.right, digits: 0, note: p("right_note") },
              { key: "jump", label: p("jump_tile"), value: shown.jump, digits: 2, note: p("jump_note") },
              { key: "counted", label: p("counted_tile"), value: shown.counted, digits: 0 },
              {
                key: "furthest",
                label: p("furthest_tile"),
                value: shown.furthest,
                digits: 2,
                note: p("furthest_note"),
              },
              { key: "gold", label: p("gold_tile"), value: shown.gold, digits: 0 },
              ...(shown.expected_pm === null
                ? []
                : [
                    { key: "expected", label: p("expected_tile"), value: shown.expected_pm, digits: 1, unit: "pm" },
                    {
                      key: "found",
                      label: p("found_tile"),
                      value: shown.found_pm,
                      digits: 1,
                      unit: "pm",
                      note: p(ladder.spot === "43" ? "found_computed" : "found_measured"),
                    },
                  ]),
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
