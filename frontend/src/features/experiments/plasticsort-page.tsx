import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { PlasticsortRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/plasticsort";
import { ExhibitFrame } from "./exhibit-frame";
import { PlasticsortComputed, PlasticsortModel, PlasticsortTrick } from "./plasticsort-sections";
import { LineView, TubView } from "./plasticsort-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  groups,
  MOST_TALC_PCT,
  mostShare,
  type Additive,
  type PlasticsortFigures,
  type Tub,
} from "./simulate/plasticsort";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview stirs anew so long after the last flake has arrived, s. */
const PREVIEW_REST_S = 2;
/** So many baths can be noted, no more: with the one in the tub, enough for every group there is. */
const MOST_NOTED = 5;
const ADDITIVES = ["alcohol", "salt"] as const;

const clamp = (value: number, most: number) => Math.min(most, Math.max(0, value));

const tubOf = ({ additive, share_pct, talc_pct }: PlasticsortRequest): Tub => ({ additive, share_pct, talc_pct });

/** When the last flake that moves has arrived, s. */
const endOf = (shown: PlasticsortFigures) => Math.max(...shown.pieces.map((piece) => piece.arrive_s ?? 0));

/**
 * Plastics sorted in a tub (`experiments.plasticsort`): six flakes float or sink in a bath of water with alcohol or salt, from
 * the browser port (`simulate/plasticsort.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function PlasticsortPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.plasticsort as PlasticsortRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="plasticsort"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.plasticsort.at.tub")}</p>
          <p>{t("experiments.plasticsort.at.play")}</p>
        </>
      }
      whatHappens={<PlasticsortModel />}
      computed={<PlasticsortComputed />}
      sweetSpot={<PlasticsortTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PlasticsortPlay start={tubOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The flakes parting in plain water, again and again, for the overview. */
export function PlasticsortPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.plasticsort as PlasticsortRequest | undefined;
  return start ? <PlasticsortPlay start={tubOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What is up, what is down and what hangs, in words. */
function useStatus(shown: PlasticsortFigures): string {
  const { t } = useTranslation();
  const names = (fate: "floats" | "hangs" | "sinks") =>
    shown.pieces
      .filter((piece) => piece.fate === fate)
      .map((piece) => piece.name)
      .join(", ");
  const [up, hang, down] = [names("floats"), names("hangs"), names("sinks")];
  const p = (key: string, o?: Record<string, string>) => t(`experiments.plasticsort.play.status.${key}`, o);
  return [up ? p("up", { up }) : p("none_up"), hang && p("hang", { hang }), p("down", { down })]
    .filter(Boolean)
    .join(" ");
}

/** The bath and the talc, what floats in words, the groups told apart and the figures, beside the views. */
function PlasticsortControls({
  tub,
  onTub,
  shown,
  noted,
  apart,
}: {
  tub: Tub;
  onTub: (change: Partial<Tub>) => void;
  shown: PlasticsortFigures;
  noted: number;
  apart: string[];
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.plasticsort.play.${key}`, o);
  const status = useStatus(shown);
  const most = mostShare(tub.additive);
  return (
    <>
      <ToggleGroup
        label={p("additive")}
        labelPlacement="above"
        size="sm"
        value={tub.additive}
        onChange={(additive: Additive) => onTub({ additive, share_pct: clamp(tub.share_pct, mostShare(additive)) })}
        options={ADDITIVES.map((value) => ({ value, label: p(value) }))}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={tub.share_pct}
        min={0}
        max={most}
        step={0.1}
        digits={1}
        hint={p(`share_hint_${tub.additive}`)}
        onChange={(v) => onTub({ share_pct: clamp(v, most) })}
      />
      <SliderField
        label={p("talc")}
        unit="%"
        value={tub.talc_pct}
        min={0}
        max={MOST_TALC_PCT}
        step={0.1}
        digits={1}
        hint={p("talc_hint")}
        onChange={(v) => onTub({ talc_pct: clamp(v, MOST_TALC_PCT) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <p className="text-sm">{p("apart", { groups: apart.join(" | ") })}</p>
      <Figures
        tiles={[
          { key: "groups", label: p("groups_tile"), value: apart.length, digits: 0 },
          { key: "noted", label: p("noted_tile"), value: noted, digits: 0 },
          {
            key: "sorted",
            label: p("sorted_tile"),
            value: shown.sorted_s,
            digits: 1,
            unit: "s",
            note: p("sorted_note"),
          },
          { key: "talc", label: p("talc_tile"), value: shown.hanging_talc_pct, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function PlasticsortPlay({ start, preview = false, paused = false }: { start: Tub } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tub, setTub] = useState(start);
  const [noted, setNoted] = useState<number[]>([]);
  const shown = figures(tub);
  // For a reader who asked for reduced motion the flakes lie where they end from the start.
  const [seconds, setSeconds] = useState(() => (preview || startsRunning() ? 0 : endOf(shown)));
  const end = endOf(shown);
  const over = seconds >= end;

  useFrameLoop(running, (dt) => {
    const next = seconds + dt;
    if (preview) {
      setSeconds(next < end + PREVIEW_REST_S ? next : 0);
      return;
    }
    setSeconds(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  // A check case's "Set it up": its bath with every flake arrived, and no bath noted.
  useCheckSetting("plasticsort", (setting) => {
    if (preview) return false;
    const additive = setting.additive === "alcohol" ? "alcohol" : "salt";
    const next: Tub = {
      additive,
      share_pct: clamp(settingNumber(setting, "share_pct", 0), mostShare(additive)),
      talc_pct: clamp(settingNumber(setting, "talc_pct", 0), MOST_TALC_PCT),
    };
    setTub(next);
    setNoted([]);
    setSeconds(endOf(figures(next)));
    setRunning(false);
    return true;
  });

  const scene = <TubView shown={shown} seconds={seconds} />;
  if (preview) return scene;

  // Another bath stirs the flakes up anew; for a reader who asked for reduced motion they lie where they end.
  const change = (part: Partial<Tub>) => {
    const next = { ...tub, ...part };
    const moves = startsRunning();
    setTub(next);
    setSeconds(moves ? 0 : endOf(figures(next)));
    setRunning(moves);
  };
  // While a flake hangs in it, a bath parts nothing for certain: it does not count.
  const hangs = shown.sorted_s === null;
  const apart = groups(tub.talc_pct, hangs ? noted : [...noted, shown.bath_g_cm3]);
  const p = (key: string) => t(`experiments.plasticsort.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // Every flake has arrived: they are stirred up anew.
              if (on && over) setSeconds(0);
              setRunning(on);
            }}
            started={seconds > 0 && !over}
          />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <Button
            size="sm"
            onClick={() => setNoted([...noted, shown.bath_g_cm3])}
            disabled={hangs || noted.length >= MOST_NOTED || noted.includes(shown.bath_g_cm3)}
          >
            {p("note")}
          </Button>
          <IconAction icon={Eraser} label={p("forget")} onClick={() => setNoted([])} disabled={noted.length === 0} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LineView pieces={shown.pieces} cuts={noted} current={shown.bath_g_cm3} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.plasticsort.line_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PlasticsortControls
            tub={tub}
            onTub={change}
            shown={shown}
            noted={noted.length}
            apart={apart.map((group) => group.join(", "))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
