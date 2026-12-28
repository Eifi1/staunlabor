import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BloodtypeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BloodtypeComputed, BloodtypeModel, BloodtypeTrick } from "./bloodtype-sections";
import { FamilyView, GivingView, PeopleView } from "./bloodtype-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bloodtype";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  A_PCT,
  B_PCT,
  figures,
  GENOTYPES,
  GROUPS,
  PRODUCTS,
  type BloodtypeFigures,
  type Genotype,
  type Group,
  type Product,
  type Setup,
} from "./simulate/bloodtype";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NBSP = "\u00a0";
/** The preview's couples, and how long each stands, seconds: all four groups, none of the parents', a hidden O twice, AB only. */
const COUPLES: readonly (readonly [Genotype, Genotype])[] = [
  ["AO", "BO"],
  ["AB", "OO"],
  ["AO", "AO"],
  ["AA", "BB"],
];
const COUPLE_S = 3;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    mother: GENOTYPES.find((name) => name === setting.mother) ?? current.mother,
    father: GENOTYPES.find((name) => name === setting.father) ?? current.father,
    receiver: GROUPS.find((name) => name === setting.receiver) ?? current.receiver,
    product: PRODUCTS.find((name) => name === setting.product) ?? current.product,
    a_pct: clamp(settingNumber(setting, "a_pct", current.a_pct), A_PCT),
    b_pct: clamp(settingNumber(setting, "b_pct", current.b_pct), B_PCT),
  };
}

/**
 * Who can give blood to whom (`experiments.bloodtype`): two parents, what they carry and their children's groups; whose blood suits whom; and how
 * common the groups are, from the browser port (`simulate/bloodtype.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function BloodtypePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bloodtype as BloodtypeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="bloodtype"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bloodtype.at.family")}</p>
          <p>{t("experiments.bloodtype.at.play")}</p>
        </>
      }
      whatHappens={<BloodtypeModel />}
      computed={<BloodtypeComputed />}
      sweetSpot={<BloodtypeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BloodtypePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One couple after the other with their children, for the overview. */
export function BloodtypePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bloodtype as BloodtypeRequest | undefined;
  return start ? <BloodtypeTour start={start} paused={paused} /> : <PreviewPending />;
}

function BloodtypeTour({ start, paused }: { start: BloodtypeRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const [mother, father] = COUPLES[Math.floor(clock / COUPLE_S) % COUPLES.length];
  const shown = useMemo(() => figures({ ...start, mother, father }), [start, mother, father]);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (COUPLES.length * COUPLE_S)));
  return <FamilyView mother={mother} father={father} shown={shown} />;
}

/** The children's groups and which of them no parent has; then who may give to the receiver, and how many people that is. */
function useStatus(setup: Setup, shown: BloodtypeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.bloodtype.play.status.${key}`, values);
  const name = (group: Group) => t(`experiments.bloodtype.names.${group}`);
  const pct = (value: number, digits: number) => `${formatNumber(value, digits, locale)}${NBSP}%`;
  const possible = GROUPS.filter((group) => shown.chances_pct[group] > 0);
  const foreign = possible.filter((group) => group !== shown.mother_group && group !== shown.father_group);
  const children = s("children", {
    chances: possible.map((group) => `${name(group)}${NBSP}(${pct(shown.chances_pct[group], 0)})`).join(", "),
  });
  const surprise = foreign.length ? s("foreign", { groups: foreign.map(name).join(", ") }) : s("familiar", {});
  const giving = s(setup.product, {
    receiver: name(setup.receiver),
    donors: shown.donors.map(name).join(", "),
    share: pct(shown.donors_pct, 1),
  });
  return [children, surprise, giving].join(" ");
}

interface Choice {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** What the two parents carry. */
function ParentChoices({ setup, onSetup }: Choice) {
  const { t } = useTranslation();
  return (["mother", "father"] as const).map((who) => (
    <ToggleGroup
      key={who}
      label={t(`experiments.bloodtype.play.${who}`)}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={setup[who]}
      onChange={(value: Genotype) => onSetup({ ...setup, [who]: value })}
      options={GENOTYPES.map((value) => ({ value, label: t(`experiments.bloodtype.names.${value}`) }))}
    />
  ));
}

/** Who is given what, and how common the forms of the gene are. */
function GivingChoices({ setup, onSetup }: Choice) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bloodtype.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("receiver")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.receiver}
        onChange={(receiver: Group) => onSetup({ ...setup, receiver })}
        options={GROUPS.map((value) => ({ value, label: t(`experiments.bloodtype.names.${value}`) }))}
      />
      <ToggleGroup
        label={p("product")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.product}
        onChange={(product: Product) => onSetup({ ...setup, product })}
        options={PRODUCTS.map((value) => ({ value, label: p(`products.${value}`) }))}
      />
      <SliderField
        label={p("a")}
        unit="%"
        value={setup.a_pct}
        min={A_PCT[0]}
        max={A_PCT[1]}
        step={0.1}
        digits={1}
        marks={[28.8]}
        hint={p("a_hint")}
        onChange={(v) => onSetup({ ...setup, a_pct: clamp(v, A_PCT) })}
      />
      <SliderField
        label={p("b")}
        unit="%"
        value={setup.b_pct}
        min={B_PCT[0]}
        max={B_PCT[1]}
        step={0.1}
        digits={1}
        marks={[7.3]}
        hint={p("b_hint")}
        onChange={(v) => onSetup({ ...setup, b_pct: clamp(v, B_PCT) })}
      />
    </>
  );
}

/** What cannot be seen: the hidden O, and what two genes would give. */
function BloodtypeTiles({ shown }: { shown: BloodtypeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bloodtype.play.${key}`);
  const share = (value: number) => ({ value, digits: 1, unit: "%" });
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "unknown", label: p("unknown"), ...share(shown.unknown_pct), note: p("unknown_note") },
        { key: "hidden_a", label: p("hidden_a"), ...share(shown.hidden_a_pct) },
        { key: "hidden_b", label: p("hidden_b"), ...share(shown.hidden_b_pct) },
        { key: "two", label: p("two"), ...share(shown.two_genes_pct), note: p("two_note") },
      ]}
    />
  );
}

function BloodtypePlay({ start }: { start: BloodtypeRequest }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  useCheckSetting("bloodtype", (setting) => {
    setSetup((current) => setupFrom(current, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.bloodtype.${key}`);
  return (
    <WidgetCard title={p("play.title")} hint={p("play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ParentChoices setup={setup} onSetup={setSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <FamilyView mother={setup.mother} father={setup.father} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("family.caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <GivingView receiver={setup.receiver} product={setup.product} />
            <figcaption className="text-center text-caption text-muted">
              {p(`giving.caption_${setup.product}`)}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <PeopleView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("people.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GivingChoices setup={setup} onSetup={setSetup} />
          <BloodtypeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
