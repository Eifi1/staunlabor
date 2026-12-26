import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CreakingdoorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/creakingdoor";
import { begun, held, later, settled, sticksLately, type Run } from "./creakingdoor-run";
import { CreakingdoorComputed, CreakingdoorModel, CreakingdoorTrick } from "./creakingdoor-sections";
import { BoxView, PullChart, RegimeMap } from "./creakingdoor-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MASSES_KG,
  SLIDE_MU,
  SPEEDS_M_S,
  SPRINGS_N_M,
  STICK_MUS,
  figures,
  type Box,
  type BoxFigures,
} from "./simulate/creakingdoor";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the buttons change of the box the page starts with. */
const PULLS: Record<string, Partial<Box>> = {
  slow: {},
  fast: { speed_m_s: 0.35 },
  stiff: { spring_n_m: 400 },
  oiled: { stick_mu: SLIDE_MU },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The door that creaks only slowly (`experiments.creakingdoor`): a box on a belt, held back by a spring, followed as it jerks or
 * glides, from the browser port (`simulate/creakingdoor.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function CreakingdoorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.creakingdoor as CreakingdoorRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="creakingdoor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.creakingdoor.at.door")}</p>
          <p>{t("experiments.creakingdoor.at.page")}</p>
        </>
      }
      whatHappens={<CreakingdoorModel />}
      computed={<CreakingdoorComputed />}
      sweetSpot={<CreakingdoorTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CreakingdoorPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The box jerking on the slow belt, for the overview. */
export function CreakingdoorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.creakingdoor as CreakingdoorRequest | undefined;
  return start ? <CreakingdoorPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what the box does now, and at which speed that would change. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  box: Box,
  shown: BoxFigures,
  sticks: boolean,
  locale: string,
): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.creakingdoor.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const values = {
    rate: n(shown.jerk?.rate_hz ?? 0, 1),
    from: n(shown.glide_from_m_s * 100, 1),
    until: n(shown.jerk_until_m_s * 100, 1),
  };
  if (shown.regime === "jerks") return s(sticks ? "jerks" : "waking", values);
  if (shown.regime === "both") return s(sticks ? "both_jerks" : "both_glides", values);
  if (sticks) return s("calming");
  return s(box.stick_mu <= SLIDE_MU ? "oiled" : "glides", values);
}

/** The belt's speed first, which the page is about; then the spring, the friction at rest and the box. */
function BoxSliders({ box, onBox }: { box: Box; onBox: (next: Box) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.creakingdoor.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="cm/s"
        value={box.speed_m_s * 100}
        min={SPEEDS_M_S[0] * 100}
        max={SPEEDS_M_S[1] * 100}
        step={1}
        digits={0}
        marks={[5, 15, 35]}
        hint={p("speed_hint")}
        onChange={(v) => onBox({ ...box, speed_m_s: clamp(v / 100, SPEEDS_M_S) })}
      />
      <SliderField
        label={p("spring")}
        unit="N/m"
        value={box.spring_n_m}
        min={SPRINGS_N_M[0]}
        max={SPRINGS_N_M[1]}
        step={10}
        digits={0}
        hint={p("spring_hint")}
        onChange={(v) => onBox({ ...box, spring_n_m: clamp(v, SPRINGS_N_M) })}
      />
      <SliderField
        label={p("grip")}
        unit=""
        value={box.stick_mu}
        min={STICK_MUS[0]}
        max={STICK_MUS[1]}
        step={0.01}
        digits={2}
        hint={p("grip_hint")}
        onChange={(v) => onBox({ ...box, stick_mu: clamp(v, STICK_MUS) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={box.mass_kg}
        min={MASSES_KG[0]}
        max={MASSES_KG[1]}
        step={0.1}
        digits={1}
        hint={p("mass_hint")}
        onChange={(v) => onBox({ ...box, mass_kg: clamp(v, MASSES_KG) })}
      />
    </>
  );
}

/** The figures of what the box does now; those of the other motion are left away. */
function BoxTiles({ shown, sticks }: { shown: BoxFigures; sticks: boolean }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.creakingdoor.play.${key}`),
    value,
    digits,
    unit,
  });
  const { jerk } = shown;
  const now =
    jerk && sticks
      ? [
          tile("rate", jerk.rate_hz, 2, "1/s"),
          tile("slide", jerk.slide_m * 100, 1, "cm"),
          tile("most", jerk.most_n, 1, "N"),
          tile("least", jerk.least_n, 1, "N"),
        ]
      : [tile("glide", shown.friction_n, 1, "N")];
  return (
    <Figures
      tiles={[
        ...now,
        tile("from", shown.glide_from_m_s * 100, 1, "cm/s"),
        tile("until", shown.jerk_until_m_s * 100, 1, "cm/s"),
      ]}
    />
  );
}

/** The box on the page and its last seconds; `change` keeps the box where it is, `restart` sets it down anew. */
function useBox(start: Box, running: boolean) {
  const [kept, setHeld] = useState<{ box: Box; run: Run }>(() => ({ box: start, run: begun(start) }));
  useFrameLoop(running, (dt) => setHeld((h) => ({ ...h, run: later(h.run, h.box, dt) })));
  return {
    ...kept,
    change: (box: Box) => setHeld((h) => ({ box, run: running ? h.run : settled(h.run, box) })),
    restart: (box: Box) => setHeld({ box, run: begun(box) }),
    hold: () => setHeld((h) => ({ ...h, run: held(h.run, h.box) })),
  };
}

function CreakingdoorPlay({ start, preview = false, paused = false }: { start: Box } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const { box, run, change, restart, hold } = useBox(start, running);
  const shown = useMemo(() => figures(box), [box]);
  const sticks = sticksLately(run);

  // A check case's "Set it up": its box, set down anew.
  useCheckSetting("creakingdoor", (setting) => {
    if (preview) return false;
    const n = (key: keyof Box) => settingNumber(setting, key, box[key]);
    restart({
      speed_m_s: n("speed_m_s"),
      spring_n_m: n("spring_n_m"),
      mass_kg: n("mass_kg"),
      stick_mu: n("stick_mu"),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.creakingdoor.play.${key}`);
  const scene = <BoxView box={box} run={run} />;
  if (preview) return scene;

  const pull = Object.keys(PULLS).find((key) =>
    Object.entries({ ...start, ...PULLS[key] }).every(([name, value]) => box[name as keyof Box] === value),
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started />
          <Button
            size="sm"
            onClick={() => {
              hold();
              setRunning(true);
            }}
          >
            {p("hold")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("pulls")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={pull ?? ""}
            onChange={(v: string) => restart({ ...start, ...PULLS[v] })}
            options={Object.keys(PULLS).map((key) => ({ value: key, label: p(`pull_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <figure className="space-y-1" data-no-dock>
              <PullChart box={box} run={run} />
              <figcaption className="text-center text-caption text-muted">{p("pull_caption")}</figcaption>
            </figure>
            <figure className="space-y-1" data-no-dock>
              <RegimeMap box={box} shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("map_caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <BoxSliders box={box} onBox={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, box, shown, sticks, locale)}
          </p>
          <BoxTiles shown={shown} sticks={sticks} />
        </div>
      </div>
    </WidgetCard>
  );
}
