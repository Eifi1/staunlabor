import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BindingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BindingComputed, BindingModel, BindingTrick } from "./binding-sections";
import { CurveChart, eventOf, SceneView } from "./binding-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/binding";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { FEWEST, figures, MOST, MOST_PIECES, type Nuclei, type Way } from "./simulate/binding";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What happens in the sky and on earth, a button each. */
const EXAMPLES = {
  sun: { nucleons: 4, pieces: 4, way: "join" },
  giant: { nucleons: 12, pieces: 3, way: "join" },
  iron: { nucleons: 112, pieces: 2, way: "join" },
  uranium: { nucleons: 236, pieces: 2, way: "split" },
} as const satisfies Record<string, Nuclei>;
type Example = keyof typeof EXAMPLES;
const EXAMPLE_NAMES = Object.keys(EXAMPLES) as Example[];

/** How long joining or splitting is drawn, s. */
const EVENT_S = 1.6;
/** The preview: what it shows, one after the other, and each one's rest before and in all, s. */
const PREVIEW = { shown: ["sun", "uranium", "iron"], rest: 0.8, each: 5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const same = (a: Nuclei, b: Nuclei) => a.nucleons === b.nucleons && a.pieces === b.pieces && a.way === b.way;

/**
 * Why the sun shines (`experiments.binding`): nuclei on a pair of scales, joined or
 * split; what goes missing has left as energy. From the browser port
 * (`simulate/binding.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function BindingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.binding as BindingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="binding"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.binding.at.scales")}</p>
          <p>{t("experiments.binding.at.play")}</p>
          <p>{t("experiments.binding.at.real")}</p>
        </>
      }
      whatHappens={<BindingModel />}
      computed={<BindingComputed />}
      sweetSpot={<BindingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BindingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Hydrogen joined, uranium split and iron joined in turn, for the overview. */
export function BindingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.binding as BindingRequest | undefined;
  return start ? <BindingShow paused={paused} /> : <PreviewPending />;
}

function BindingShow({ paused }: PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((now) => now + dt));
  const at = Math.floor(clock / PREVIEW.each) % PREVIEW.shown.length;
  const go = clamp(((clock % PREVIEW.each) - PREVIEW.rest) / EVENT_S, 0, 1);
  return <SceneView nuclei={EXAMPLES[PREVIEW.shown[at]]} go={go} />;
}

/** A share of the mass in per cent, with the digits a tiny one needs. */
function percent(share: number, locale: string): string {
  const shown = Math.abs(100 * share);
  return formatNumber(shown, shown < 0.01 ? 5 : 3, locale);
}

/** What the reader is told: level, before anything happens; then lighter or heavier. */
function useStatus(nuclei: Nuclei, done: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string>) => t(`experiments.binding.play.status.${key}`, o);
  const event = eventOf(nuclei);
  if (!done) return s("ready", { event });
  const { energy_mev, share } = figures(nuclei);
  return s(energy_mev > 0 ? "lighter" : "heavier", {
    event,
    share: percent(share, locale),
    mev: formatNumber(Math.abs(energy_mev), 2, locale),
  });
}

/** Joined or split, how many pieces, and how big the big nucleus is. */
function BindingSetting({ nuclei, onNuclei }: { nuclei: Nuclei; onNuclei: (next: Nuclei) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.binding.play.${key}`);
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <ToggleGroup<Way>
          label={p("way")}
          labelPlacement="above"
          size="sm"
          value={nuclei.way}
          onChange={(way) => onNuclei({ ...nuclei, way })}
          options={[
            { value: "join", label: p("way_join") },
            { value: "split", label: p("way_split") },
          ]}
        />
        <ToggleGroup
          label={p("pieces")}
          labelPlacement="above"
          size="sm"
          value={String(nuclei.pieces)}
          onChange={(count) => onNuclei({ ...nuclei, pieces: Number(count) })}
          options={Array.from({ length: MOST_PIECES - 1 }, (_, k) => ({ value: String(k + 2), label: String(k + 2) }))}
        />
      </div>
      <SliderField
        label={p("nucleons")}
        unit=""
        value={nuclei.nucleons}
        min={FEWEST}
        max={MOST}
        step={1}
        digits={0}
        marks={[56, 236]}
        hint={p("nucleons_hint")}
        onChange={(v) => onNuclei({ ...nuclei, nucleons: clamp(Math.round(v), FEWEST, MOST) })}
      />
    </>
  );
}

/** What is seen in words, and the figures; what comes after only once it has happened. */
function BindingReadings({ nuclei, done }: { nuclei: Nuclei; done: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.binding.play.${key}`);
  const shown = figures(nuclei);
  const said = useStatus(nuclei, done);
  const costs = done && shown.energy_mev < 0;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {said}
      </p>
      <Figures
        tiles={[
          { key: "before", label: p("before"), value: shown.before_u, digits: 5, unit: "u" },
          { key: "after", label: p("after"), value: done ? shown.after_u : null, digits: 5, unit: "u" },
          { key: "energy", label: p("energy"), value: done ? shown.energy_mev : null, digits: 2, unit: "MeV" },
          {
            key: "coal",
            label: p("coal"),
            value: done ? shown.coal_t : null,
            digits: shown.coal_t < 0.1 ? 3 : 1,
            unit: "t",
            note: costs ? p("coal_needed") : undefined,
          },
          { key: "small", label: p("small"), value: shown.small_mev, digits: 2, unit: "MeV" },
          { key: "big", label: p("big"), value: shown.big_mev, digits: 2, unit: "MeV" },
        ]}
      />
    </>
  );
}

function BindingPlay({ start }: { start: BindingRequest }) {
  const { t } = useTranslation();
  const [nuclei, setNuclei] = useState<Nuclei>(start);
  const [go, setGo] = useState(0);
  const [moving, setMoving] = useState(false);

  useFrameLoop(moving, (dt) => {
    const next = Math.min(1, go + dt / EVENT_S);
    setGo(next);
    if (next === 1) setMoving(false);
  });

  /** Back to the level scales, with `next` on the pan. */
  const change = (next: Nuclei) => {
    setNuclei(next);
    setGo(0);
    setMoving(false);
  };
  /** Joins or splits; at once for a reader who asked for reduced motion. */
  const happen = () => {
    const moves = startsRunning();
    setGo(moves ? 0 : 1);
    setMoving(moves);
  };

  // A check case's "Set it up": its nuclei, joined or split already, since what it checks is the outcome.
  useCheckSetting("binding", (setting) => {
    const way = setting.way === "split" ? "split" : "join";
    const n = (key: "nucleons" | "pieces") => Math.round(settingNumber(setting, key, nuclei[key]));
    change({ nucleons: n("nucleons"), pieces: n("pieces"), way });
    setGo(1);
    return true;
  });

  const p = (key: string) => t(`experiments.binding.play.${key}`);
  const example = EXAMPLE_NAMES.find((name) => same(EXAMPLES[name], nuclei)) ?? "";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={moving} onClick={happen}>
            {p(nuclei.way === "join" ? "do_join" : "do_split")}
          </Button>
          <RestartButton labels={{ restart: p("back") }} disabled={go === 0} onClick={() => change(nuclei)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<Example | "">
            label={p("example")}
            labelPlacement="above"
            size="sm"
            value={example}
            onChange={(name) => name && change(EXAMPLES[name])}
            options={EXAMPLE_NAMES.map((name) => ({ value: name, label: p(`examples.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView nuclei={nuclei} go={go} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurveChart nuclei={nuclei} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.binding.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BindingSetting nuclei={nuclei} onNuclei={change} />
          <BindingReadings nuclei={nuclei} done={go === 1} />
        </div>
      </div>
    </WidgetCard>
  );
}
