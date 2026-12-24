"""Drops that carry whole helpings only, checked: how fast a drop falls and how
much Stokes's law alone would miss, against a drop of Millikan's own table (its radius is what his
law gives for its speed, so ``fall`` checks his reckoning, not nature; ``hold`` has what he measured); the
voltage that holds it, from his voltages and times; the helping found in ten drops,
against the elementary charge; and the same with his viscosity of 1913, against
the value he got.

The task named Wikipedia's "Oil drop experiment", "Elementary charge" and "Stokes's
law" and Millikan's paper of 1913; they hold, and the paper was read in a scan. Its §10
says his ``p`` is in mm of mercury; his ``1/pa`` and ``l/a`` only fit together in cm, so
the engine takes his ``b`` per cm. D. Goodstein (2000) writes that today's value lies within
Millikan's 0.2 %; it lies 0.6 % above, as Wikipedia and NIST have it.

There is no route: what is measured is the engine's, which the browser port
(``simulate/millikan.ts``) is held to.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import oil_drop as engine

_WIKI = "https://en.wikipedia.org/wiki/Oil_drop_experiment"
_PAPER = "https://doi.org/10.1103/PhysRev.2.109"
_CITE = "R. A. Millikan, “On the Elementary Electrical Charge and the Avogadro Constant”, Phys. Rev. 2, 109 (1913)"

_DROP = Source(
    cite=f"{_CITE}, Table V, drop no. 16",
    url=_PAPER,
    quote="Fᵢ = 5106 / V_f = 5100 / t = 23.7° C. / p = 74.68 / v₁ = .05449 / a = .0002188 / l/a = .04390 / e₁ = 5.065",
)
_TIMES = Source(
    cite=f"{_CITE}, Table V (first rows, n = 16) and Table IV",
    url=_PAPER,
    quote="18.638 / 18.686 / 18.689 17.756 / 18.730 17.778 … 16 … Plate distance = 16 mm., Fall distance = 10.21 mm.",
)
_VALUE = Source(
    cite=f"{_CITE}, §10",
    url=_PAPER,
    quote="This corresponds to e = 4.774 × 10⁻¹⁰ electrostatic units.",
)
_BALANCE = Source(
    cite="Wikipedia, “Oil drop experiment”, §Method",
    url=_WIKI,
    quote="One conceivable way to work out q would be to adjust V until the oil drop remained steady. Then we could "
    "equate F_E with w. … A more practical approach is to turn V up slightly so that the oil drop rises with a new "
    "terminal velocity v₂. Then qE − w = 6πη(r·v₂) = |v₂/v₁|w.",
)
_WHOLE = Source(
    cite="Wikipedia, “Elementary charge”, §Oil-drop experiment",
    url="https://en.wikipedia.org/wiki/Elementary_charge",
    quote="By measuring the charges of many different oil drops, it can be seen that the charges are all integer "
    "multiples of a single small charge, namely e.",
)
_EXACT = Source(
    cite="Wikipedia, “Oil drop experiment”, §Comparison to modern values",
    url=_WIKI,
    quote="Effective from the 2019 revision of the SI, the value of the elementary charge is defined to be exactly "
    "1.602176634×10⁻¹⁹ C. … In his Nobel lecture, Millikan gave his measurement as 4.774(5)×10⁻¹⁰ statC, which equals "
    "1.5924(17)×10⁻¹⁹ C.",
)
_NIST = Source(
    cite="NIST, “The NIST Reference on Constants, Units, and Uncertainty”, Historical context",
    url="https://pml.nist.gov/cuu/Constants/historical1.html",
    quote="The major source of this disturbing discrepancy was traced in the latter part of the 1930s to the use by "
    "Millikan of an incorrect value for the viscosity of air.",
)
_BOND = Source(
    cite="W. N. Bond, “Viscosity of Air”, Nature 137, 1031 (1936)",
    url="https://doi.org/10.1038/1371031b0",
    quote="In deducing the value of the electronic charge, Millikan assumed for the viscosity of air η₂₃ = (1822·7 ± "
    "0·9) × 10⁻⁷. … I find η₂₃ = (1834·7 ± 0·8) × 10⁻⁷.",
)

#: Drop no. 16, written out again: its radius, µm, its 16 helpings, its mean voltage and its times, s.
_RADIUS_UM, _HELPINGS = 2.188, 16
_VOLTS = (5106 + 5100) / 2
_FALL_S, _RISE_S = 1.021 / 0.05449, (17.756 + 17.778) / 2
#: What would have held it: q·U/d = w and q·V/d = w·(1 + v₂/v₁).
_HOLD_V = _VOLTS / (1 + _FALL_S / _RISE_S)

_SETTING: dict[str, float | str] = {
    "radius_um": _RADIUS_UM,
    "units": _HELPINGS,
    "volts": 2470.0,
    "air": "1936",
    "noted": 1,
}


def _figures() -> engine.DropFigures:
    return engine.figures(engine.Setup(_RADIUS_UM, _HELPINGS, 2470.0))


def _missed() -> float:
    """By what factor Stokes's law alone puts the drop's charge too high."""
    note = engine.Note(2470.0, _figures().fall_s)
    return engine.reckon(note, "1936", slip=False).charge_c / engine.reckon(note, "1936").charge_c


def _helping(air: engine.Air) -> float:
    """The helping of the page's first ten drops, C."""
    helping = engine.helping_c([engine.reckon(engine.held(d), air).charge_c for d in engine.drops(engine.SEED)])
    if helping is None:
        raise ValueError("the page's ten drops share no helping")
    return helping


CASES: tuple[Case, ...] = (
    Case(
        key="fall",
        unit="m/s",
        expected=lambda: 0.05449e-2,
        measured=lambda: _figures().fall_m_s,
        # His viscosity of 1913 is 0.6 % lower than the page's air; his air was 0.7 °C warmer.
        tolerance=0.01,
        sources=(_DROP,),
        setting=_SETTING,
    ),
    Case(
        key="slip",
        unit="",
        # His e₁ is Stokes's law alone, reckoned with 1825 instead of 1824·10⁻⁷ (his note to Table IV).
        expected=lambda: 5.065 / 4.774 * (1824 / 1825) ** 1.5,
        measured=_missed,
        # "But one drop in the 58 whose departure from the line amounts to as much as 0.5 per cent."
        tolerance=0.005,
        sources=(_DROP, _VALUE),
        derived=True,
        setting=_SETTING,
    ),
    Case(
        key="hold",
        unit="V",
        expected=lambda: _HOLD_V,
        measured=lambda: _figures().balance_v,
        # Measured voltages and times, and the elementary charge he found from them was 0.6 % low.
        tolerance=0.01,
        sources=(_DROP, _TIMES, _BALANCE),
        derived=True,
        setting=_SETTING,
    ),
    Case(
        key="helping",
        unit="C",
        expected=lambda: 1.602176634e-19,
        measured=lambda: _helping("1936"),
        # Ten drops, each voltage to 10 V, each time scattered by Brownian motion.
        tolerance=0.005,
        sources=(_WHOLE, _EXACT),
        setting={"air": "1936", "noted": engine.DROPS},
    ),
    Case(
        key="old",
        unit="C",
        expected=lambda: 1.5924e-19,
        measured=lambda: _helping("1913"),
        # The viscosity is the page's only error; his other factors had up to 0.1 % each, and the ten drops scatter.
        tolerance=0.005,
        sources=(_EXACT, _NIST, _BOND),
        setting={"air": "1913", "noted": engine.DROPS},
    ),
)
