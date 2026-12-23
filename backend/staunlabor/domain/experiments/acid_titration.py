"""The drop that turns it all (the page ``titration``): lye dripped into an acid,
the whole glass colourless for five hundred drops, and one drop later pink.

**The flask** (:class:`Flask`). Acid of a known strength, 25 mL at 0.1 mol/L as
the page starts it, the setting of OpenStax, *Chemistry 2e*, §14.7, tables and
examples 14.21 and 14.22: hydrochloric acid, which falls apart into ions
altogether, or acetic acid, the acid of vinegar, which mostly does not (pKa
4.756, English Wikipedia, "Acetic acid"). Lye (sodium hydroxide) of the same
strength falls in drops of 0.05 mL (Wikipedia, "Drop (unit)": what pharmacists
round a drop to).

**The acidity** (:func:`hydrogen_mol_l`). The solution carries no charge:
``[Na⁺] + [H⁺] = [OH⁻] + [A⁻]``, with ``[OH⁻] = Kw/[H⁺]``, ``Kw`` = 10⁻¹⁴ at 25 °C,
and ``[A⁻] = c·Ka/(Ka + [H⁺])`` for the weak acid, all of it for the strong one.
Wikipedia ("pH", §Weak acids and bases) writes the same balance as one of
hydrogen, ``C_H = [H] + [HA] − Kw/[H]``, and adds hydroxide by taking it from
``C_H``. One equation from the first drop to the last, solved by halving; the
textbook's four stretches (before the first drop, before, at and after the
equivalence point) are its approximations. ``pH = −log₁₀[H⁺]``.

**The dye** (:func:`share`). An indicator is itself a weak acid, one colour with
its hydrogen and another without. Of one step, the share without is ``1/(1 +
[H⁺]/K)``: bromothymol blue (pKa 7.0) and methyl orange (3.47). Phenolphthalein
gives off two and is pink only without both, ``1/(1 + [H⁺]/K₂·(1 + [H⁺]/K₁))``,
pKa 9.05 and 9.50 (all from their Wikipedia articles). So little of it is in the
flask that its own hydrogen does not count.

**The end point** (:func:`turning_drop`): the first drop with half the dye
changed. The *equivalence point* is where as much lye as acid has fallen,
``V·c_acid = n·v·c_lye``: what the colour is there to find.

**What it leaves out.** The mixing: where a drop falls it is basic for a moment,
and a real flask flashes pink there until it is swirled. Carbon dioxide out of
the air, which makes the water a little acid, bends the curve of a thin solution
and lets the pink fade in a while. Activities: the pH is the ions'
concentration here, not what an electrode reads (0.1 mol/L of hydrochloric acid
reads somewhat over 1). Other temperatures than 25 °C. The slow bleaching of
phenolphthalein in strong lye, towards pH 13, which the page's lye does not
reach. How dark a colour the eye needs: half the dye is the page's own line.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water's ion product at 25 °C, (mol/L)².
KW = 1e-14
#: A drop, mL.
DROP_ML = 0.05
#: The acids by their pKa; none for the one that falls apart altogether.
ACIDS: dict[str, float | None] = {"hydrochloric": None, "acetic": 4.756}
#: The indicators by their pKa, the first step's (none where one step does it)
#: and that of the step that changes the colour.
INDICATORS: dict[str, tuple[float | None, float]] = {
    "phenolphthalein": (9.05, 9.50),
    "bromothymol": (None, 7.0),
    "methyl_orange": (None, 3.47),
}
#: The dye has turned with half of it changed, less a hair: at pH 7.0 bromothymol
#: blue is at one half exactly, which the last bit must not decide.
TURNED = 0.5 - 1e-6
#: It has begun to turn with a tenth of it changed.
BEGUN = 0.1

#: The engine's bounds: the solutions' strength, mol/L; the acid in the flask, mL.
STRENGTH = (0.001, 0.2)
FLASK_ML = (5.0, 50.0)
#: The lye runs until twice as much has fallen as the acid takes.
MOST_TIMES = 2

#: The concentrations the halving starts from, mol/L, pH 15 to −1, and how often:
#: 37 powers of e halved 56 times are below the last bit.
_LEAST_H = 1e-15
_MOST_H = 10.0
_HALVINGS = 56


@dataclass(frozen=True)
class Flask:
    """What stands on the table: the acid, the dye, how strong acid and lye are,
    how much acid, and how many drops of lye have fallen."""

    acid: str = "hydrochloric"
    indicator: str = "phenolphthalein"
    strength_mol_l: float = 0.1
    flask_ml: float = 25.0
    drops: int = 0

    def __post_init__(self) -> None:
        if self.acid not in ACIDS:
            raise ValueError("the acid is hydrochloric or acetic")
        if self.indicator not in INDICATORS:
            raise ValueError("the indicator is phenolphthalein, bromothymol or methyl_orange")
        if not (math.isfinite(self.strength_mol_l) and STRENGTH[0] <= self.strength_mol_l <= STRENGTH[1]):
            raise ValueError("the solutions are 0.001 to 0.2 mol/L")
        if not (math.isfinite(self.flask_ml) and FLASK_ML[0] <= self.flask_ml <= FLASK_ML[1]):
            raise ValueError("the flask holds 5 to 50 mL of acid")
        if self.drops != int(self.drops) or not 0 <= self.drops <= most_drops(self):
            raise ValueError("the drops are whole, up to twice as many as the acid takes")


def equivalence_drops(flask: Flask) -> float:
    """``n = V/v``: the drops that hold as much lye as the flask holds acid, both
    being equally strong."""
    return flask.flask_ml / DROP_ML


def most_drops(flask: Flask) -> int:
    """How many drops the page lets fall."""
    # Rounded first: 25/0.05 may miss 500 by a last bit.
    return math.floor(round(MOST_TIMES * equivalence_drops(flask), 6))


def hydrogen_mol_l(flask: Flask, drops: float) -> float:
    """``[H⁺]`` after ``drops`` drops: the root of ``[Na⁺] + [H⁺] − Kw/[H⁺] − [A⁻]``,
    which grows with ``[H⁺]`` throughout, by halving its powers."""
    base_ml = drops * DROP_ML
    volume_ml = flask.flask_ml + base_ml
    sodium = flask.strength_mol_l * base_ml / volume_ml
    acid = flask.strength_mol_l * flask.flask_ml / volume_ml
    pka = ACIDS[flask.acid]
    ka = None if pka is None else 10**-pka
    low, high = _LEAST_H, _MOST_H
    for _ in range(_HALVINGS):
        h = math.sqrt(low * high)
        anion = acid if ka is None else acid * ka / (ka + h)
        if sodium + h - KW / h - anion > 0:
            high = h
        else:
            low = h
    return math.sqrt(low * high)


def ph_after(flask: Flask, drops: float) -> float:
    """``pH = −log₁₀[H⁺]`` after ``drops`` drops."""
    return -math.log10(hydrogen_mol_l(flask, drops))


def share(indicator: str, ph: float) -> float:
    """The share of the dye that has given its hydrogen away and with it changed
    its colour: ``1/(1 + [H⁺]/K₂·(1 + [H⁺]/K₁))``, without the bracket for a dye
    of one step."""
    if indicator not in INDICATORS:
        raise ValueError("the indicator is phenolphthalein, bromothymol or methyl_orange")
    if not math.isfinite(ph):
        raise ValueError("a pH is a number")
    first, second = INDICATORS[indicator]
    held = 1.0 if first is None else 1 + 10 ** (first - ph)
    return 1 / (1 + 10 ** (second - ph) * held)


def _first_drop(flask: Flask, wanted: float) -> int:
    """The first drop with ``wanted`` of the dye changed: naught where it is so
    from the start. By halving, since every drop raises the pH; the last drop of
    all has turned every dye of the page."""
    if share(flask.indicator, ph_after(flask, 0)) >= wanted:
        return 0
    low, high = 0, most_drops(flask)
    while high - low > 1:
        middle = (low + high) // 2
        if share(flask.indicator, ph_after(flask, middle)) >= wanted:
            high = middle
        else:
            low = middle
    return high


def turning_drop(flask: Flask) -> int:
    """The end point: the first drop with half the dye changed."""
    return _first_drop(flask, TURNED)


@dataclass(frozen=True)
class TitrationFigures:
    """The page's numbers for a flask and the drops that have fallen."""

    #: The lye so far, mL; the acidity; the share of the dye that has changed.
    base_ml: float
    hydrogen_mol_l: float
    ph: float
    share: float
    #: How much the next drop will raise the pH.
    next_step: float
    #: As much lye as acid; where the dye begins to turn and where half of it has.
    equivalence_drops: float
    begun_drop: int
    turning_drop: int
    #: The drop before the turning one and that one: the pH, the dye.
    ph_before: float
    ph_turned: float
    share_before: float
    share_turned: float
    #: The acid in the flask and what the turning drop says it is, mmol.
    acid_mmol: float
    counted_mmol: float


def figures(flask: Flask) -> TitrationFigures:
    """The flask after its drops, and its end point."""
    hydrogen = hydrogen_mol_l(flask, flask.drops)
    ph = -math.log10(hydrogen)
    turned = turning_drop(flask)
    before = ph_after(flask, max(0, turned - 1))
    after = ph_after(flask, turned)
    return TitrationFigures(
        base_ml=flask.drops * DROP_ML,
        hydrogen_mol_l=hydrogen,
        ph=ph,
        share=share(flask.indicator, ph),
        next_step=ph_after(flask, flask.drops + 1) - ph,
        equivalence_drops=equivalence_drops(flask),
        begun_drop=_first_drop(flask, BEGUN),
        turning_drop=turned,
        ph_before=before,
        ph_turned=after,
        share_before=share(flask.indicator, before),
        share_turned=share(flask.indicator, after),
        acid_mmol=flask.strength_mol_l * flask.flask_ml,
        counted_mmol=flask.strength_mol_l * turned * DROP_ML,
    )
