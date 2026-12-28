import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MagicnucleiRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/magicnuclei";
import { ExhibitFrame } from "./exhibit-frame";
import { MagicnucleiComputed, MagicnucleiModel, MagicnucleiTrick } from "./magicnuclei-sections";
import { LadderView, StepChart } from "./magicnuclei-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ELEMENTS,
  fewest,
  figures,
  MAGIC,
  most,
  STRONGEST,
  WELLS,
  type ElementName,
  type Setup,
  type ShellFigures,
  type Well,
} from "./simulate/magicnuclei";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES = Object.keys(ELEMENTS) as ElementName[];
/** How long the coupling takes from none to nature's, s. */
const COUPLE_S = 2.5;
/** The preview: a rest without the coupling, its rise, a rest with it, s in all. */
const PREVIEW = { rest: 1, each: 7.5 } as const;
/** A step up the ladder that rounds to naught, MeV: the next place is as high as the last. */
const SAME_MEV = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const magicOf = (element: ElementName) => MAGIC.filter((n) => n >= fewest(element) && n <= most(element));

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const element = NAMES.find((name) => name === setting.element) ?? current.element;
  const neutrons = Math.round(settingNumber(setting, "neutrons", current.neutrons));
  return {
    element,
    neutrons: clamp(neutrons, fewest(element), most(element)),
    coupling: settingNumber(setting, "coupling", current.coupling),
    well: WELLS.find((well) => well === setting.well) ?? current.well,
  };
}

/** The nucleus's name, tin-132. */
function useNucleus() {
  const { t } = useTranslation();
  return (element: ElementName, nucleons: number) =>
    t("experiments.magicnuclei.nucleus", {
      element: t(`experiments.magicnuclei.elements.${element}`),
      a: String(nucleons),
    });
}

/**
 * Numbers that nuclei like (`experiments.magicnuclei`): what a nucleus's last neutron costs, measured, and the model's
 * places whose gaps move to the magic numbers with the spin-orbit coupling, from the browser port
 * (`simulate/magicnuclei.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MagicnucleiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.magicnuclei as MagicnucleiRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="magicnuclei"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.magicnuclei.at.nucleus")}</p>
          <p>{t("experiments.magicnuclei.at.numbers")}</p>
          <p>{t("experiments.magicnuclei.at.tin")}</p>
        </>
      }
      whatHappens={<MagicnucleiModel />}
      computed={<MagicnucleiComputed />}
      sweetSpot={<MagicnucleiTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MagicnucleiPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The gaps moving to the magic numbers as the coupling comes on, for the overview. */
export function MagicnucleiPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magicnuclei as MagicnucleiRequest | undefined;
  return start ? <MagicnucleiShow start={start} paused={paused} /> : <PreviewPending />;
}

function MagicnucleiShow({ start, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const nucleus = useNucleus();
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((now) => now + dt));
  const coupling = clamp(((clock % PREVIEW.each) - PREVIEW.rest) / COUPLE_S, 0, 1);
  const setup = { ...start, coupling };
  return <LadderView setup={setup} name={nucleus(setup.element, figures(setup).nucleons)} />;
}

/** What was measured at this nucleus, whether its number is magic, and what the model has there. */
function useStatus(setup: Setup, shown: ShellFigures, moving: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const nucleus = useNucleus();
  const n = String(setup.neutrons);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.magicnuclei.play.status.${key}`, values);
  const measured = say("measured", {
    name: nucleus(setup.element, shown.nucleons),
    n,
    last: formatNumber(shown.last_mev, 2, locale),
    next: formatNumber(shown.next_mev, 2, locale),
  });
  const gap = formatNumber(shown.gap_mev, 1, locale);
  const model = moving
    ? say("moving")
    : shown.closed
      ? say("closed", { gap })
      : shown.gap_mev < SAME_MEV
        ? say("open")
        : say("small", { gap });
  return [measured, MAGIC.includes(setup.neutrons) ? say("magic", { n }) : "", model].filter(Boolean).join(" ");
}

/** The element and its neutrons, then the model's coupling and well. */
function MagicnucleiSetting({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.magicnuclei.play.${key}`);
  const [low, high] = [fewest(setup.element), most(setup.element)];
  return (
    <>
      <ToggleGroup<ElementName>
        label={p("element")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.element}
        onChange={(element) => onSetup({ ...setup, element, neutrons: magicOf(element)[0] })}
        options={NAMES.map((name) => ({ value: name, label: t(`experiments.magicnuclei.elements.${name}`) }))}
      />
      <SliderField
        label={p("neutrons")}
        unit=""
        value={setup.neutrons}
        min={low}
        max={high}
        step={1}
        digits={0}
        marks={magicOf(setup.element)}
        hint={p("neutrons_hint")}
        onChange={(v) => onSetup({ ...setup, neutrons: clamp(Math.round(v), low, high) })}
      />
      <SliderField
        label={p("coupling")}
        unit="%"
        value={100 * setup.coupling}
        min={0}
        max={100 * STRONGEST}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("coupling_hint")}
        onChange={(v) => onSetup({ ...setup, coupling: clamp(Math.round(v) / 100, 0, STRONGEST) })}
      />
      <ToggleGroup<Well>
        label={p("well")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.well}
        onChange={(well) => onSetup({ ...setup, well })}
        options={WELLS.map((well) => ({ value: well, label: p(`wells.${well}`) }))}
      />
    </>
  );
}

/** What is seen in words, and the figures. */
function MagicnucleiReadings({ setup, shown, moving }: { setup: Setup; shown: ShellFigures; moving: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.magicnuclei.play.${key}`);
  const said = useStatus(setup, shown, moving);
  const list = (numbers: readonly number[]) => (numbers.length > 0 ? numbers.join(", ") : undefined);
  return (
    <>
      <p role="status" className="min-h-[5lh] text-sm font-medium text-primary">
        {said}
      </p>
      <Figures
        tiles={[
          { key: "last", label: p("last"), value: shown.last_mev, digits: 2, unit: "MeV" },
          { key: "next", label: p("next"), value: shown.next_mev, digits: 2, unit: "MeV" },
          { key: "drop", label: p("drop"), value: shown.drop_next_mev, digits: 2, unit: "MeV" },
          { key: "gap", label: p("gap"), value: shown.gap_mev, digits: 1, unit: "MeV" },
          { key: "hits", label: p("hits"), value: shown.hits.length, digits: 0, note: list(shown.hits) },
          { key: "wrong", label: p("wrong"), value: shown.wrong.length, digits: 0, note: list(shown.wrong) },
        ]}
      />
    </>
  );
}

function MagicnucleiPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const nucleus = useNucleus();
  const [setup, setSetup] = useState<Setup>(start);
  /** Where the coupling is going while the button moves it; null at rest. */
  const [target, setTarget] = useState<number | null>(null);
  const moving = target !== null;
  const shown = figures(setup);

  useFrameLoop(moving, (dt) => {
    if (target === null) return;
    const way = target - setup.coupling;
    const step = dt / COUPLE_S;
    const there = Math.abs(way) <= step;
    setSetup({ ...setup, coupling: there ? target : setup.coupling + Math.sign(way) * step });
    if (there) setTarget(null);
  });

  /** The reader's hand on anything stops the run. */
  const change = (next: Setup) => {
    setTarget(null);
    setSetup(next);
  };
  /** The coupling from none to nature's strength, or from any strength to none; at once for a reader who asked for reduced motion. */
  const on = setup.coupling === 0;
  const couple = () => {
    if (startsRunning()) setTarget(on ? 1 : 0);
    else change({ ...setup, coupling: on ? 1 : 0 });
  };

  // A check case's "Set it up": its nucleus and its model.
  useCheckSetting("magicnuclei", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const locale = useLocale();
  const p = (key: string) => t(`experiments.magicnuclei.play.${key}`);
  const add = (more: number) => change({ ...setup, neutrons: setup.neutrons + more });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={moving} onClick={couple}>
            {p(on || moving ? "couple" : "uncouple")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("take")}
            disabled={setup.neutrons <= fewest(setup.element)}
            onClick={() => add(-1)}
          >
            {`\u2212${formatNumber(1, 0, locale)}`}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("give")}
            disabled={setup.neutrons >= most(setup.element)}
            onClick={() => add(1)}
          >
            {`+${formatNumber(1, 0, locale)}`}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LadderView setup={setup} name={nucleus(setup.element, shown.nucleons)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <StepChart element={setup.element} neutrons={setup.neutrons} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.magicnuclei.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MagicnucleiSetting setup={setup} onSetup={change} />
          <MagicnucleiReadings setup={setup} shown={shown} moving={moving} />
        </div>
      </div>
    </WidgetCard>
  );
}
