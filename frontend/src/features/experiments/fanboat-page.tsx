import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FanboatRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fanboat";
import { ExhibitFrame } from "./exhibit-frame";
import { FanboatComputed, FanboatModel, FanboatTrick } from "./fanboat-sections";
import { CartView, TurnChart } from "./fanboat-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CAUGHT,
  FRICTIONS_N,
  JETS_M_S,
  KEPTS,
  TURNS_DEG,
  figures,
  type Cart,
  type CartFigures,
} from "./simulate/fanboat";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The four sails of the buttons: laid down, too small, flat, and bent back at the edges. */
const SAILS = {
  down: { caught: 0 },
  small: { caught: 0.5, turn_deg: 90 },
  flat: { caught: 1, turn_deg: 90 },
  cup: { caught: 1, turn_deg: 120 },
} as const;
type Sail = keyof typeof SAILS;
/** How long the preview's cart stands at the end before it starts again, seconds. */
const REST_S = 1.5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The cart a check case asks for, over the reader's. */
function cartFrom(current: Cart, setting: CheckSetting): Cart {
  const n = (key: keyof Cart) => settingNumber(setting, key, current[key]);
  return {
    caught: n("caught"),
    turn_deg: n("turn_deg"),
    kept: n("kept"),
    jet_m_s: n("jet_m_s"),
    friction_n: n("friction_n"),
  };
}

/** The button whose sail this is, none if the sliders made another; laid down, a sail's bend does not count. */
function sailOf(cart: Cart): Sail | "" {
  if (cart.caught === 0) return "down";
  if (cart.turn_deg === 120) return cart.caught === 1 ? "cup" : "";
  if (cart.turn_deg !== 90) return "";
  return cart.caught === 1 ? "flat" : cart.caught === 0.5 ? "small" : "";
}

/**
 * A sail in one's own wind (`experiments.fanboat`): a cart whose fan blows into its own sail, the two pushes on it and
 * where it rolls, from the browser port (`simulate/fanboat.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function FanboatPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fanboat as FanboatRequest | undefined) ?? null;
  const [chosen, setCart] = useState<Cart | null>(null);
  const cart = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="fanboat"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fanboat.at.cart")}</p>
          <p>{t("experiments.fanboat.at.page")}</p>
        </>
      }
      whatHappens={<FanboatModel />}
      computed={<FanboatComputed />}
      sweetSpot={<FanboatTrick />}
    >
      {defaults.isPending || !cart ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FanboatPlay cart={cart} onCart={setCart} />
      )}
    </ExhibitFrame>
  );
}

/** The cart with the cupped sail rolling off, again and again, for the overview. */
export function FanboatPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fanboat as FanboatRequest | undefined;
  return start ? <FanboatPlay cart={{ ...start, ...SAILS.cup }} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the cart rolls and with how much of the fan's push, or why it stands. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  cart: Cart,
  shown: CartFigures,
  locale: string,
) {
  const s = (key: string) =>
    t(`experiments.fanboat.play.status.${key}`, { pct: formatNumber(Math.abs(100 * shown.share), 0, locale) });
  if (shown.kind !== "still") return s(shown.kind === "back" && cart.caught === 0 ? "alone" : shown.kind);
  return Math.abs(shown.share) < 1e-9 ? s("balance") : s("held");
}

/** The sail, the fan and the wheels. */
function CartSliders({ cart, onCart }: { cart: Cart; onCart: (next: Cart) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fanboat.play.${key}`);
  return (
    <>
      <SliderField
        label={p("caught")}
        unit="%"
        value={100 * cart.caught}
        min={100 * CAUGHT[0]}
        max={100 * CAUGHT[1]}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("caught_hint")}
        onChange={(v) => onCart({ ...cart, caught: clamp(Math.round(v) / 100, CAUGHT) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={cart.turn_deg}
        min={TURNS_DEG[0]}
        max={TURNS_DEG[1]}
        step={1}
        digits={0}
        marks={[120]}
        hint={p("turn_hint")}
        onChange={(v) => onCart({ ...cart, turn_deg: clamp(v, TURNS_DEG) })}
      />
      <SliderField
        label={p("kept")}
        unit="%"
        value={100 * cart.kept}
        min={100 * KEPTS[0]}
        max={100 * KEPTS[1]}
        step={1}
        digits={0}
        marks={[78]}
        hint={p("kept_hint")}
        onChange={(v) => onCart({ ...cart, kept: clamp(Math.round(v) / 100, KEPTS) })}
      />
      <SliderField
        label={p("jet")}
        unit="m/s"
        value={cart.jet_m_s}
        min={JETS_M_S[0]}
        max={JETS_M_S[1]}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("jet_hint")}
        onChange={(v) => onCart({ ...cart, jet_m_s: clamp(v, JETS_M_S) })}
      />
      <SliderField
        label={p("friction")}
        unit="N"
        value={cart.friction_n}
        min={FRICTIONS_N[0]}
        max={FRICTIONS_N[1]}
        step={0.005}
        digits={3}
        marks={[0.02]}
        hint={p("friction_hint")}
        onChange={(v) => onCart({ ...cart, friction_n: clamp(v, FRICTIONS_N) })}
      />
    </>
  );
}

/** The two pushes, what is left, and the run. */
function CartTiles({ shown }: { shown: CartFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.fanboat.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <Figures
      tiles={[
        {
          key: "fan",
          label: p("fan"),
          value: shown.fan_n,
          digits: 3,
          unit: "N",
          note: p("fan_note", { air: n(1000 * shown.air_kg_s, 0) }),
        },
        { key: "sail", label: p("sail_push"), value: shown.sail_n, digits: 3, unit: "N" },
        {
          key: "net",
          label: p("net"),
          value: Math.abs(shown.net_n),
          digits: 3,
          unit: "N",
          note: p("net_note", { pct: n(Math.abs(100 * shown.share), 0) }),
        },
        {
          key: "enough",
          label: p("enough"),
          value: 100 * shown.enough,
          digits: 0,
          unit: "%",
          // A sail that throws nothing back only just holds the cart with all the air, and there is no more to catch.
          note: p(shown.enough > 1 - 1e-9 ? "enough_all_note" : "enough_note"),
        },
        {
          key: "metre",
          label: p("metre"),
          value: shown.metre_s,
          digits: 1,
          unit: "s",
          note: shown.metre_s === null ? p("stands") : undefined,
        },
        { key: "end", label: p("end"), value: Math.abs(shown.end_m_s), digits: 2, unit: "m/s", note: p("end_note") },
      ]}
    />
  );
}

function FanboatPlay({
  cart,
  onCart,
  preview = false,
  paused = false,
}: { cart: Cart; onCart?: (next: Cart) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(cart), [cart]);
  const loop = (shown.metre_s ?? 0) + REST_S;

  useFrameLoop(running, (dt) => setClock((c) => (preview ? (c + dt) % loop : c + dt)));

  /** Another cart starts from the middle again. */
  const change = (next: Cart) => {
    setClock(0);
    onCart?.(next);
  };

  // A check case's "Set it up": its sail, its fan and its wheels.
  useCheckSetting("fanboat", (setting) => {
    if (preview || !onCart) return false;
    change(cartFrom(cart, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.fanboat.play.${key}`);
  const scene = <CartView cart={cart} shown={shown} clock={clock} />;
  if (preview || !onCart) return scene;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("sail")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={sailOf(cart)}
            onChange={(v: string) => change({ ...cart, ...SAILS[v as Sail] })}
            options={(Object.keys(SAILS) as Sail[]).map((key) => ({ value: key, label: p(`sail_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TurnChart cart={cart} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fanboat.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CartSliders cart={cart} onCart={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, cart, shown, locale)}
          </p>
          <CartTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
