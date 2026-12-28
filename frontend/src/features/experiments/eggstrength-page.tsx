import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EggstrengthRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/eggstrength";
import { EggstrengthComputed, EggstrengthModel, EggstrengthTrick } from "./eggstrength-sections";
import { ShellView } from "./eggstrength-views";
import { ExhibitFrame } from "./exhibit-frame";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type Egg, type EggFigures, type Way } from "./simulate/eggstrength";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WAYS: readonly Way[] = ["stand", "press", "peck"];
/** The sliders' ends. From outside an egg of the page's bounds breaks at 122 N at most, from inside at 9. */
const PRESS_N = { lowest: 0, highest: 130 } as const;
const PECK_N = { lowest: 0, highest: 10 } as const;
const THICKNESS_MM = { lowest: 0.25, highest: 0.5 } as const;
const RADIUS_MM = { lowest: 14, highest: 40 } as const;
const SPOT_MM = { lowest: 0.5, highest: 3 } as const;
const PERSON_KG = { lowest: 20, highest: 120 } as const;
const EGGS = { lowest: 6, highest: 60 } as const;
/** The force each way begins with: the shell holds. */
const FIRST_N: Record<Way, number> = { stand: 30, press: 30, peck: 1 };
/** The preview: from outside, the force rises to this and falls again in this many seconds. */
const PREVIEW = { most: 72, period: 8 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The egg a check case asks for, over the reader's. */
function eggFrom(current: Egg, setting: CheckSetting): Egg {
  const n = (key: Exclude<keyof Egg, "way">) => settingNumber(setting, key, current[key]);
  return {
    way: WAYS.find((way) => way === setting.way) ?? current.way,
    thickness_mm: n("thickness_mm"),
    radius_mm: n("radius_mm"),
    spot_mm: n("spot_mm"),
    force_n: n("force_n"),
    person_kg: n("person_kg"),
    eggs: n("eggs"),
  };
}

/**
 * Standing on eggs (`experiments.eggstrength`): the reader loads an egg from outside or from within, or puts a person on many, from the
 * browser port (`simulate/eggstrength.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function EggstrengthPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.eggstrength as EggstrengthRequest | undefined) ?? null;
  const [chosen, setEgg] = useState<Egg | null>(null);
  const egg = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="eggstrength"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eggstrength.at.stand")}</p>
          <p>{t("experiments.eggstrength.at.one")}</p>
        </>
      }
      whatHappens={<EggstrengthModel />}
      computed={<EggstrengthComputed />}
      sweetSpot={<EggstrengthTrick egg={start} />}
    >
      {defaults.isPending || !egg ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EggstrengthPlay egg={egg} onEgg={setEgg} onRestart={() => setEgg(null)} />
      )}
    </ExhibitFrame>
  );
}

/** The force from outside rising until the egg breaks, and falling again, for the overview. */
export function EggstrengthPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eggstrength as EggstrengthRequest | undefined;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((now) => (now + dt) % PREVIEW.period));
  if (!start) return <PreviewPending />;
  const force = (PREVIEW.most / 2) * (1 - Math.cos((2 * Math.PI * time) / PREVIEW.period));
  const egg: Egg = { ...start, way: "press", force_n: force };
  return <ShellView egg={egg} shown={figures(egg)} />;
}

/** What the egg does, in words, by the figures as they are written. */
function useStatus(egg: Egg, shown: EggFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, egg.way === "peck" ? 2 : 1, locale);
  const say = (key: string, o?: Record<string, string>) => t(`experiments.eggstrength.play.status.${key}`, o);
  const values = { force: n(shown.force_n), limit: n(shown.break_n), eggs: formatNumber(egg.eggs, 0, locale) };
  if (shown.force_n === 0) return say("none");
  const broken = shown.state === "broken";
  if (egg.way === "stand") {
    if (broken) return say("stand_broken", { ...values, fewest: formatNumber(shown.fewest, 0, locale) });
    const line = say("stand", values);
    return shown.state === "cracked" ? `${line} ${say("cracked")}` : line;
  }
  if (broken) return say(`${egg.way}_broken`, values);
  const line = say(egg.way, values);
  return shown.state === "cracked" ? `${line} ${say("cracked")}` : line;
}

/** The load, the shell, what the egg does and the figures, in the column beside the view. */
function EggstrengthControls({ egg, onEgg, shown }: { egg: Egg; onEgg: (next: Egg) => void; shown: EggFigures }) {
  const { t } = useTranslation();
  const status = useStatus(egg, shown);
  const p = (key: string) => t(`experiments.eggstrength.play.${key}`);
  const slider = (key: Exclude<keyof Egg, "way">, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: egg[key],
    onChange: (v: number) => onEgg({ ...egg, [key]: clamp(v, range.lowest, range.highest) }),
  });
  const eggs = slider("eggs", "", EGGS);
  const peck = egg.way === "peck";
  return (
    <>
      {egg.way === "stand" ? (
        <>
          <SliderField {...slider("person_kg", "kg", PERSON_KG)} step={1} digits={0} marks={[75]} />
          <SliderField {...eggs} onChange={(v) => eggs.onChange(Math.round(v))} step={1} digits={0} marks={[24]} />
        </>
      ) : (
        <SliderField
          {...slider("force_n", "N", peck ? PECK_N : PRESS_N)}
          step={peck ? 0.05 : 0.5}
          digits={peck ? 2 : 1}
        />
      )}
      <SliderField {...slider("thickness_mm", "mm", THICKNESS_MM)} step={0.01} digits={2} marks={[0.38]} />
      <SliderField {...slider("spot_mm", "mm", SPOT_MM)} step={0.1} digits={1} marks={[1]} />
      <SliderField {...slider("radius_mm", "mm", RADIUS_MM)} step={0.5} digits={1} marks={[18]} />
      {/* Room for the second sentence, or the figures below would jump. */}
      <p role="status" className="min-h-[6lh] text-sm font-medium text-primary">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "break", label: p("break_n"), value: shown.break_n, digits: peck ? 2 : 1, unit: "N" },
          { key: "crack", label: p("crack_n"), value: shown.crack_n, digits: 2, unit: "N" },
          { key: "outer", label: p("outer_mpa"), value: shown.outer_mpa, digits: 1, unit: "MPa" },
          { key: "inner", label: p("inner_mpa"), value: shown.inner_mpa, digits: 1, unit: "MPa" },
          { key: "dent", label: p("dent_mm"), value: shown.dent_mm, digits: 3, unit: "mm" },
        ]}
      />
    </>
  );
}

function EggstrengthPlay({ egg, onEgg, onRestart }: { egg: Egg; onEgg: (next: Egg) => void; onRestart: () => void }) {
  const { t } = useTranslation();
  const shown = figures(egg);

  // A check case's "Set it up": the shell, the way and the force.
  useCheckSetting("eggstrength", (setting) => {
    onEgg(eggFrom(egg, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.eggstrength.play.${key}`);
  const standing = egg.way === "stand";
  const toLimit = () =>
    onEgg(
      standing ? { ...egg, eggs: clamp(shown.fewest, EGGS.lowest, EGGS.highest) } : { ...egg, force_n: shown.break_n },
    );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={toLimit}>
            {p(standing ? "to_fewest" : "to_break")}
          </Button>
          <RestartButton onClick={onRestart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={egg.way}
            onChange={(way: Way) => onEgg({ ...egg, way, force_n: FIRST_N[way] })}
            options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ShellView egg={egg} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EggstrengthControls egg={egg} onEgg={onEgg} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
