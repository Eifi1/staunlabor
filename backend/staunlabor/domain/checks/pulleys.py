"""The pulley block, checked: German Wikipedia's golden rule on twelve strands,
English Wikipedia's 600 lb on six, the hook in the ceiling, the oil industry's
efficiency formula for six plain-bearing sheaves, and the Crosby Group's two
tables for ten strands over bronze-bushed sheaves, lifting and lowering.

API RP 9B itself was not read, only what English Wikipedia quotes of it. The
Crosby catalogue names no sheave friction factor: 1.045 is chosen to fit its
twenty entries for lifting (all within 0.6 %), so ``lifting`` shows that one
factor fits, and ``lowering`` tests that same factor on the other table. The expected values are the sources' numbers or
their formulas worked by hand, never the engine's sums.

There is no time loop to check: the page draws the browser port
(``simulate/pulleys.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import block_and_tackle as engine

_EN = "https://en.wikipedia.org/wiki/Block_and_tackle"
_DE = "https://de.wikipedia.org/wiki/Flaschenzug"
_CROSBY = "https://www.thecrosbygroup.com/wp-content/uploads/catalog/2022/en-US/443.pdf"

_GOLDEN = Source(
    cite="Wikipedia (de), “Flaschenzug”, §Faktorenflaschenzug",
    url=_DE,
    quote="Es lässt sich leicht zeigen, dass die dazu benötigte Energie E von n unabhängig ist: "
    "E = F_Z · s = (F_L/n) · n · h = F_L · h = m · g · h.",
)
_HOOK = Source(
    cite="Wikipedia (de), “Flaschenzug”, §Faktorenflaschenzug",
    url=_DE,
    quote="Die Belastung des Deckenhakens (F_H) ergibt sich aus der Summe von Zugkraft F_Z und Gewichtskraft F_L. "
    "F_H = F_Z + F_L",
)
_SIX = Source(
    cite="Wikipedia, “Mechanical advantage”, §Block and tackle",
    url="https://en.wikipedia.org/wiki/Mechanical_advantage",
    quote="As an example, using a block and tackle with six rope sections and a 600 lb load, the operator of an ideal "
    "system would be required to pull the rope six feet and exert 100 lbf of force to lift the load one foot.",
)
_POUND = Source(
    cite="Wikipedia, “Pound (force)”, §Product of avoirdupois pound and standard gravity",
    url="https://en.wikipedia.org/wiki/Pound_(force)",
    quote="1 lbf = 1 lb × 0.45359237 kg/lb × gn = 0.45359237 kg × 9.80665 m/s² = 4.4482216152605 N.",
)
_EFFICIENCY = Source(
    cite="Wikipedia, “Block and tackle”, §Friction (after API RP 9B, 12th ed., 2005, p. 33)",
    url=_EN,
    quote="A more precise estimate of efficiency is possible by use of the sheave friction factor, K (which may be "
    "obtainable from the manufacturer or published tables). The relevant equation is: "
    "eff = (K^N − 1)/(K^S N (K − 1)). Typical K values are 1.04 for roller bearing sheaves and 1.09 for plain bearing "
    "sheaves (with wire rope).",
)
_RATIO = Source(
    cite="The Crosby Group, General Catalog, “How to Figure Line Parts”, p. 443",
    url=_CROSBY,
    quote="When raising and lowering, the line tension is not equal throughout the system. … Ratio A, Bronze Bushed "
    "Sheaves: .96 [1 line part] … 7.91 [10] … Ratio A or B = Total Load to be Lifted / Single Line Pull (lb)",
)
_OVERHAUL = Source(
    cite="The Crosby Group, General Catalog, “How to Determine Overhauling Weights”, p. 443",
    url=_CROSBY,
    quote="To determine the weight of the block or overhaul ball that is required to free fall the block … "
    "Factor B – Overhaul Factors, Bronze Bushed Sheaves: 1.05 [1 line part] … 12.80 [10] … Required Block Weight = "
    "[(Boom Length x Factor A) + Drum Friction] x Factor B",
)

_G0 = 9.80665
_POUND_KG = 0.45359237


def _case(**values: float) -> engine.Tackle:
    """100 kg on weightless sheaves, the hand's 250 N, and what the case sets."""
    return engine.Tackle(**{"sheave_kg": 0.0, **values})  # type: ignore[arg-type]


def _setting(t: engine.Tackle) -> dict[str, float | str]:
    return {key: float(value) for key, value in asdict(t).items()}


_TWELVE = _case(parts=12, friction=0.0)
_SIX_HUNDRED = _case(parts=6, load_kg=600 * _POUND_KG, friction=0.0)
_FOUR = _case(parts=4, friction=0.0)
_PLAIN = _case(parts=6, friction=0.09)
_BRONZE = _case(parts=10, friction=0.045)


CASES: tuple[Case, ...] = (
    Case(
        key="golden_rule",
        unit="J",
        # 100 kg · 9.80665 m/s² · 1 m = 980.665 J, though twelve metres of rope are drawn.
        expected=lambda: 100 * _G0,
        measured=lambda: engine.figures(_TWELVE).work_j,
        tolerance=1e-12,
        sources=(_GOLDEN,),
        setting=_setting(_TWELVE),
    ),
    Case(
        key="six_hundred",
        unit="N",
        # 100 lbf = 444.82 N.
        expected=lambda: 100 * _POUND_KG * _G0,
        measured=lambda: engine.figures(_SIX_HUNDRED).pull_n,
        tolerance=1e-12,
        sources=(_SIX, _POUND),
        setting=_setting(_SIX_HUNDRED),
    ),
    Case(
        key="hook",
        unit="N",
        # 980.665 N + 980.665 N / 4 = 1225.83 N.
        expected=lambda: 100 * _G0 * 1.25,
        measured=lambda: engine.figures(_FOUR).ceiling_n,
        tolerance=1e-12,
        sources=(_HOOK,),
        setting=_setting(_FOUR),
    ),
    Case(
        key="plain",
        unit="",
        # (1.09⁶ − 1)/(1.09⁶ · 6 · 0.09) = 0.74765.
        expected=lambda: (1.09**6 - 1) / (1.09**6 * 6 * 0.09),
        measured=lambda: engine.figures(_PLAIN).efficiency,
        # A closed form against a sum of six terms: rounding only.
        tolerance=1e-12,
        sources=(_EFFICIENCY,),
        setting=_setting(_PLAIN),
    ),
    Case(
        key="lifting",
        unit="",
        # The table's own entry for ten strands.
        expected=lambda: 7.91,
        measured=lambda: engine.figures(_BRONZE).gain,
        # The table has two decimals, and K is fitted to all twenty of its entries.
        tolerance=5e-3,
        sources=(_RATIO,),
        setting=_setting(_BRONZE),
    ),
    Case(
        key="lowering",
        unit="",
        # The table's own entry for ten strands.
        expected=lambda: 12.80,
        measured=lambda: engine.figures(_BRONZE).load_n / engine.figures(_BRONZE).hold_n,
        # Three figures in the table, K from the table for lifting: 0.3 % off.
        tolerance=5e-3,
        sources=(_OVERHAUL,),
        setting=_setting(_BRONZE),
    ),
)
