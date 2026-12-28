import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BubblecoloursRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BubblecoloursComputed, BubblecoloursModel, BubblecoloursTrick } from "./bubblecolours-sections";
import { BubbleView, ThicknessChart } from "./bubblecolours-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bubblecolours";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  NEWTON,
  SPOT,
  THICKEST_NM,
  TIME_S,
  VIEW_DEG,
  figures,
  type Bubble,
  type BubbleFigures,
} from "./simulate/bubblecolours";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The bubble's seconds in one of the reader's. */
const RATE = 10;
/** The preview: from where and how far it drains, how steeply it is seen, the bubble's seconds in one of the reader's. */
const PREVIEW = { from: 8, to: 200, view: 30, rate: 14 } as const;
/** Above this the black top is too small to speak of: a hundredth of the height. */
const HARDLY = 0.99;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * Where the soap bubble turns black (`experiments.bubblecolours`): a half bubble on a wet plate drains, its bands of colour slide down
 * and its top goes black, from the browser port (`simulate/bubblecolours.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function BubblecoloursPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bubblecolours as BubblecoloursRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="bubblecolours"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bubblecolours.at.bubble")}</p>
          <p>{t("experiments.bubblecolours.at.bands")}</p>
          <p>{t("experiments.bubblecolours.at.newton")}</p>
        </>
      }
      whatHappens={<BubblecoloursModel />}
      computed={<BubblecoloursComputed />}
      sweetSpot={<BubblecoloursTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BubblecoloursPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bubble draining until its top is black, again and again, for the overview. */
export function BubblecoloursPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bubblecolours as BubblecoloursRequest | undefined;
  if (!start) return <PreviewPending />;
  const seen = { ...start, time_s: PREVIEW.from, view_deg: PREVIEW.view };
  return <BubblecoloursPlay start={seen} preview paused={paused} />;
}

/** What the reader is told: how far down the bubble is black, and how thick the film is at the spot, with Newton's colour for it. */
function useStatus(): (bubble: Bubble) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  return (bubble) => {
    const shown = figures(bubble);
    const s = (key: string, values?: Record<string, string>) =>
      t(`experiments.bubblecolours.play.status.${key}`, values);
    const top = s(shown.black_from >= HARDLY ? "none" : "cap", {
      time: formatNumber(bubble.time_s, 0, locale),
      edge: formatNumber(100 * shown.black_from, 0, locale),
    });
    const values: Record<string, string> = { thick: formatNumber(shown.thick_nm, 0, locale) };
    if (shown.thick_nm >= THICKEST_NM) return `${top} ${s("full", values)}`;
    if (shown.newton < 0) return `${top} ${s("pale", values)}`;
    if (shown.newton === 0) return `${top} ${s("black", values)}`;
    const [order, name] = NEWTON[shown.newton];
    const colour = t(`experiments.bubblecolours.play.colours.${name}`);
    return `${top} ${s("spot", { ...values, colour, order: String(order) })}`;
  };
}

function BubblecoloursSliders({
  now,
  onHold,
  onChange,
}: {
  now: Bubble;
  onHold: () => void;
  onChange: (next: Bubble) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bubblecolours.play.${key}`);
  return (
    <>
      {/* Whoever is in this field stops the clock, or the next frame would write over what he types. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("time")}
          unit="s"
          value={now.time_s}
          min={TIME_S[0]}
          max={TIME_S[1]}
          step={1}
          digits={0}
          hint={p("time_hint")}
          onChange={(v) => onChange({ ...now, time_s: clamp(v, TIME_S) })}
        />
      </div>
      <SliderField
        label={p("spot")}
        unit="%"
        value={100 * now.spot}
        min={100 * SPOT[0]}
        max={100 * SPOT[1]}
        step={1}
        digits={0}
        hint={p("spot_hint")}
        onChange={(v) => onChange({ ...now, spot: clamp(v / 100, SPOT) })}
      />
      <SliderField
        label={p("view")}
        unit="°"
        value={now.view_deg}
        min={VIEW_DEG[0]}
        max={VIEW_DEG[1]}
        step={1}
        digits={0}
        hint={p("view_hint")}
        onChange={(v) => onChange({ ...now, view_deg: clamp(v, VIEW_DEG) })}
      />
    </>
  );
}

function BubblecoloursTiles({ shown }: { shown: BubbleFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bubblecolours.play.${key}`);
  const never = shown.black_at_s === null || shown.black_at_s > TIME_S[1];
  return (
    <Figures
      tiles={[
        { key: "thick", label: p("thick_tile"), value: shown.thick_nm, digits: 0, unit: "nm" },
        { key: "detour", label: p("detour_tile"), value: shown.detour_nm, digits: 0, unit: "nm" },
        { key: "green", label: p("green_tile"), value: shown.green_pct, digits: 2, unit: "%" },
        { key: "bright", label: p("bright_tile"), value: 100 * shown.bright, digits: 1, unit: "%" },
        {
          key: "black",
          label: p("black_tile"),
          value: never ? null : shown.black_at_s,
          digits: 0,
          unit: "s",
          note: never ? p("black_later") : undefined,
        },
      ]}
    />
  );
}

function BubblecoloursPlay({ start, preview = false, paused = false }: { start: BubblecoloursRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the bands are there to be looked at first.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [bubble, setBubble] = useState<Bubble>(() => ({ ...start }));
  const shown = useMemo(() => figures(bubble), [bubble]);
  const statusOf = useStatus();

  useFrameLoop(running, (dt) => {
    if (preview) {
      const next = bubble.time_s + PREVIEW.rate * dt;
      setBubble({ ...bubble, time_s: next > PREVIEW.to ? PREVIEW.from : next });
      return;
    }
    const next = bubble.time_s + RATE * dt;
    if (next >= TIME_S[1]) setRunning(false);
    setBubble({ ...bubble, time_s: clamp(next, TIME_S) });
  });

  /** Another setting: the clock stands. */
  const set = (next: Bubble) => {
    setRunning(false);
    setBubble(next);
  };
  /** Run at the end begins anew. */
  const run = (on: boolean) => {
    if (on && bubble.time_s >= TIME_S[1]) setBubble({ ...bubble, time_s: TIME_S[0] });
    setRunning(on);
  };

  // A check case's "Set it up".
  useCheckSetting("bubblecolours", (setting) => {
    if (preview) return false;
    set({
      time_s: settingNumber(setting, "time_s", bubble.time_s),
      spot: settingNumber(setting, "spot", bubble.spot),
      view_deg: settingNumber(setting, "view_deg", bubble.view_deg),
    });
    return true;
  });

  if (preview) return <BubbleView bubble={bubble} spot={false} />;

  const p = (key: string) => t(`experiments.bubblecolours.play.${key}`);
  // The widest the running numbers get: early, on the way and at the end.
  const widest = [2, 20, 40, 100, TIME_S[1]].map((time_s) => statusOf({ ...bubble, time_s }));
  const blackAt = shown.black_at_s;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setBubble({ ...bubble, time_s: TIME_S[0] })} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={blackAt === null || blackAt >= TIME_S[1]}
            // The next whole second, or the spot would stand a hair above the black.
            onClick={() => set({ ...bubble, time_s: clamp(Math.floor(blackAt ?? 0) + 1, TIME_S) })}
          >
            {p("to_black")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BubbleView bubble={bubble} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ThicknessChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bubblecolours.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BubblecoloursSliders now={bubble} onHold={() => setRunning(false)} onChange={set} />
          <StatusLine widest={widest}>{statusOf(bubble)}</StatusLine>
          <BubblecoloursTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
