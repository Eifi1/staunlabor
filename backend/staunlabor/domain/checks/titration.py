"""The drop that turns it all, checked: the pH two drops before and two drops
after the equivalence point, against the worked titration of OpenStax's
*Chemistry 2e*; the vinegar's acid at that point, 8.73 and not 7, against the
same book's formula; half way there, where the pH is the acid's pKa; a drop in
solutions a hundred times thinner, where water's own ions count (derived); and
the share of the dye that the turning drop turns pink (derived from the two pKa
of phenolphthalein).

The task's references were written from memory. OpenStax's section 14.7 holds,
with a table of 19 volumes for the strong and the weak acid, which the engine's
tests hold it to line by line; its acetic acid has Ka = 1.8·10⁻⁵, pKa 4.74, the
page takes Wikipedia's 4.756, so the two differ by a hundredth. Wikipedia's "pKa
for the color change is 9.50" leaves out that phenolphthalein must give off two
hydrogens, whose two values stand in the sentence before; the page uses both.

There is no time loop: the page draws the browser port (``simulate/titration.ts``),
held to this engine by ``engine-cases.json``. The expected values are the sources'
formulas worked by hand, never the engine's one equation for all drops.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import acid_titration as engine

_URL_OS = "https://openstax.org/books/chemistry-2e/pages/14-7-acid-base-titrations"
_CITE_OS = "P. Flowers et al., Chemistry 2e (OpenStax 2019), §14.7 Acid-Base Titrations"
_URL_PH = "https://en.wikipedia.org/wiki/PH"
_URL_PP = "https://en.wikipedia.org/wiki/Phenolphthalein"

_STRONG = Source(
    cite=f"{_CITE_OS}, Example 14.21",
    url=_URL_OS,
    quote="A titration is carried out for 25.00 mL of 0.100 M HCl (strong acid) with 0.100 M of a strong base NaOH … "
    "this titrant addition involves less than a stoichiometric amount of base, and so it is completely consumed by "
    "reaction with the excess acid in the sample. The concentration of acid remaining is computed by subtracting the "
    "consumed amount from the intial amount and then dividing by the solution volume",
)
_EXCESS = Source(
    cite=f"{_CITE_OS}, Example 14.21 (d)",
    url=_URL_OS,
    quote="This involves the addition of titrant in excess of the equivalence point. The solution pH is then calculated "
    "using the concentration of hydroxide ion: … pH = 14 − pOH = 14 + log([OH−])",
)
_TABLE = Source(
    cite=f"{_CITE_OS}, Table 14.2",
    url=_URL_OS,
    quote="Volume of 0.100 M NaOH Added (mL) … pH Values 0.100 M HCl … pH Values 0.100 M CH3CO2H: 24.9 … 3.70 … 7.14; "
    "25.0 … 7.00 … 8.72; 25.1 … 10.30 … 10.30",
)
_WEAK = Source(
    cite=f"{_CITE_OS}, Example 14.22 (b)",
    url=_URL_OS,
    quote="The solution pH is computed considering the base ionization of acetate, which is present at a concentration "
    "of 0.00250 mol / 0.0500 L = 0.0500 M CH3CO2− … Kb = Kw/Ka … Assuming x << 0.0500, the pH may be calculated via "
    "the usual ICE approach: Kb = x²/0.0500 M … Note that the pH at the equivalence point of this titration is "
    "significantly greater than 7, as expected when titrating a weak acid with a strong base.",
)
_HALF = Source(
    cite=f"{_CITE_OS}, Example 14.22 (c)",
    url=_URL_OS,
    quote="This volume represents one-half of the stoichiometric amount of titrant, and so one-half of the acetic acid "
    "has been neutralized to yield an equivalent amount of acetate ion. The concentrations of these conjugate "
    "acid-base partners, therefore, are equal. … (pH = pKa at the half-equivalence point in a titration of a weak acid)",
)
_ACETIC = Source(
    cite="Wikipedia, “Acetic acid”, infobox and §Acidity",
    url="https://en.wikipedia.org/wiki/Acetic_acid",
    quote="Acidity (pKa) 4.756 … In aqueous solution, it has a pKa value of 4.76.",
)
_WATER = Source(
    cite="Wikipedia, “pH”, §Strong acids and bases",
    url=_URL_PH,
    quote="However, self-ionization of water must also be considered when concentrations of a strong acid or base is very "
    "low or high. … By accounting for the self-ionization of water, the true pH of the solution can be calculated.",
)
_KW = Source(
    cite="P. Flowers et al., Chemistry 2e (OpenStax 2019), §14.1 Brønsted-Lowry Acids and Bases",
    url="https://openstax.org/books/chemistry-2e/pages/14-1-bronsted-lowry-acids-and-bases",
    quote="The slight ionization of pure water is reflected in the small value of the equilibrium constant; at 25 °C, Kw "
    "has a value of 1.0 × 10−14.",
)
_DROP = Source(
    cite="Wikipedia, “Drop (unit)”, §History",
    url="https://en.wikipedia.org/wiki/Drop_(unit)",
    quote="Pharmacists have since moved to metric measurements, with a drop being rounded to exactly 0.05 mL (50 μL, that "
    "is, 20 drops per milliliter).",
)
_TWO_STEPS = Source(
    cite="Wikipedia, “Phenolphthalein”, §pH indicator",
    url=_URL_PP,
    quote="The lactone form (H2In) is colorless and dominates between strongly acidic and slightly basic conditions. The "
    "doubly deprotonated (In2-) phenolate form (the anion form of phenol) gives the familiar pink color. … The pKa "
    "values of phenolphthalein were found to be 9.05, 9.50 and 12",
)
_DYE = Source(
    cite="Wikipedia, “pH indicator”, §Theory",
    url="https://en.wikipedia.org/wiki/PH_indicator",
    quote="The ratio of concentration of conjugate acid/base to concentration of the acidic/basic indicator determines "
    "the pH (or pOH) of the solution and connects the color to the pH (or pOH) value. … pH = pKa + log10 [Ind−]/[HInd]",
)

#: The sources' numbers, written out again by hand.
_KW_25 = 1.0e-14
_ACID_ML = 25.0
_C = 0.1
_DROP_ML = 0.05
_KA_ACETIC = 10**-4.756
_K1, _K2 = 10**-9.05, 10**-9.50


def _setting(drops: int, acid: str = "hydrochloric", strength: float = _C) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its flask, phenolphthalein in it, and so many drops."""
    return {
        "acid": acid,
        "indicator": "phenolphthalein",
        "strength_mol_l": strength,
        "flask_ml": _ACID_ML,
        "drops": float(drops),
    }


def _shown(drops: int, acid: str = "hydrochloric", strength: float = _C) -> engine.TitrationFigures:
    return engine.figures(engine.Flask(acid=acid, strength_mol_l=strength, drops=drops))


def _excess(drops: int, strength: float) -> float:
    """The lye left over, mol/L: ``(n·v − V)·c/(V + n·v)``."""
    lye_ml = drops * _DROP_ML
    return (lye_ml - _ACID_ML) * strength / (_ACID_ML + lye_ml)


def _thin_ph() -> float:
    """``x·(x − d) = Kw`` for the hydroxide ``x`` with ``d`` of lye left over."""
    d = _excess(501, 0.001)
    return 14 + math.log10((d + math.sqrt(d * d + 4 * _KW_25)) / 2)


def _pink() -> float:
    """``K₁K₂/(h² + K₁h + K₁K₂)`` at the hydrogen the 501st drop leaves."""
    h = _KW_25 / _excess(501, _C)
    return _K1 * _K2 / (h * h + _K1 * h + _K1 * _K2)


CASES: tuple[Case, ...] = (
    Case(
        key="before",
        unit="",
        # 24.90 of 25.00 mL: 0.0100 mmol of 2.5 left in 49.90 mL, pH 3.698; the table has 3.70.
        expected=lambda: -math.log10((_ACID_ML - 498 * _DROP_ML) * _C / (_ACID_ML + 498 * _DROP_ML)),
        measured=lambda: _shown(498).ph,
        # The book leaves out water's own ions, 5·10⁻¹¹ of 2·10⁻⁴ mol/L.
        tolerance=1e-6,
        sources=(_STRONG, _TABLE, _DROP),
        setting=_setting(498),
    ),
    Case(
        key="after",
        unit="",
        # 25.10 mL: 0.0100 mmol of lye too much in 50.10 mL, pH 10.300.
        expected=lambda: 14 + math.log10(_excess(502, _C)),
        measured=lambda: _shown(502).ph,
        tolerance=1e-6,
        sources=(_EXCESS, _TABLE, _DROP),
        setting=_setting(502),
    ),
    Case(
        key="vinegar",
        unit="",
        # x² = (Kw/Ka)·0.05: 5.34·10⁻⁶ mol/L of hydroxide, pH 8.7275; the table's 8.72 has Ka = 1.8·10⁻⁵.
        expected=lambda: 14 + math.log10(math.sqrt(_KW_25 / _KA_ACETIC * _C / 2)),
        measured=lambda: _shown(500, "acetic").ph,
        # The book's x << 0.05: x is a ten-thousandth of it, which moves the pH by 0.00005; three times that.
        tolerance=2e-5,
        sources=(_WEAK, _TABLE, _ACETIC),
        setting=_setting(500, "acetic"),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 4.756,
        measured=lambda: _shown(250, "acetic").ph,
        # The acid gives off a little more than the lye took: 1.8·10⁻⁵ of 0.033 mol/L, 0.0005 of a pH unit.
        tolerance=2e-4,
        sources=(_HALF, _ACETIC),
        setting=_setting(250, "acetic"),
    ),
    Case(
        key="thin",
        unit="",
        # d = 0.001·0.05/50.05 = 9.99·10⁻⁷ mol/L, x = 1.009·10⁻⁶: pH 8.004, where the same drop makes 10.00 above.
        expected=_thin_ph,
        measured=lambda: _shown(501, strength=0.001).ph,
        tolerance=1e-9,
        sources=(_WATER, _KW),
        derived=True,
        setting=_setting(501, strength=0.001),
    ),
    Case(
        key="pink",
        unit="",
        # h = 1.001·10⁻¹⁰: 2.82/(0.10 + 0.89 + 2.82) = 0.740 of the dye without both its hydrogens.
        expected=_pink,
        measured=lambda: _shown(501).share,
        tolerance=1e-5,
        sources=(_TWO_STEPS, _DYE),
        derived=True,
        setting=_setting(501),
    ),
)
