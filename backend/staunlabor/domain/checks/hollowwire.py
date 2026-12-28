"""The current on the outside, checked: the skin depth, the solid bar and the thin tube against printed tables; the solid bar's resistance against
the closed formula with Bessel's functions; and, derived, the best wall in the flat limit and a current so slow that only the metal left counts.

The sources were read on 2026-12-28. All of them reckon, none of them measures: the tables of Circular 74 are computed too, from the same equation. So
the cases check that the page solves it rightly, not that nature agrees. The measurement we looked for (A. E. Kennelly, F. A. Laws and P. H. Pierce,
"Experimental Researches on Skin Effect in Conductors", 1915) was refused to our address and is not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import skin_effect as engine

_WIKI = "https://en.wikipedia.org/wiki/Skin_effect"
_CIRCULAR = "https://nvlpubs.nist.gov/nistpubs/Legacy/circ/nbscircular74e2.pdf"
_CIRCULAR_CITE = "Bureau of Standards, Circular 74, “Radio Instruments and Measurements”, 2nd ed. (1924)"

_DEPTHS = Source(
    cite="Wikipedia, “Skin effect”, §Examples, table “Skin depth in copper”",
    url=_WIKI,
    quote="1 MHz: 65.2 μm",
)
_DEPTH = Source(
    cite="Wikipedia, “Skin effect”, §Examples",
    url=_WIKI,
    quote="ρ = the resistivity of the medium in Ω·m, also equal to the reciprocal of its conductivity: ρ = 1/σ (for copper, ρ = 1.68×10⁻⁸ Ω·m)",
)
_TABLE_17 = Source(
    cite=f"{_CIRCULAR_CITE}, table 17, p. 309, “Ratio of High-Frequency Resistance to the Direct-Current Resistance”",
    url=_CIRCULAR,
    quote="x 4.2: R/R0 1.752",
)
_ARGUMENT = Source(
    cite=f"{_CIRCULAR_CITE}, section 74, formula (207), p. 300",
    url=_CIRCULAR,
    quote="If d is the diameter of the cross section of the wire in cm, the quantity x = πd √(2μf/(ρ·1000)) must be calculated",
)
_IMPEDANCE = Source(
    cite="Wikipedia, “Skin effect”, §Impedance",
    url=_WIKI,
    quote="The internal impedance per unit length of a segment of round wire is given by: Z_int = (k ρ / 2πR) · J₀(kR) / J₁(kR).",
)
_WAVE_NUMBER = Source(
    cite="Wikipedia, “Skin effect”, §Round wire",
    url=_WIKI,
    quote="k = √(−jωμ/ρ) = (1 − j)/δ the wave number in the conductor",
)
_TUBE = Source(
    cite=f"{_CIRCULAR_CITE}, section 74, “Tubular Conductors”, p. 301",
    url=_CIRCULAR,
    quote="The resistance ratio of tubular conductors in which the thickness of the walls of the tube is small in comparison with the mean diameter "
    "of the tube, may be calculated by the theoretical formula for an infinite plane of twice the thickness of the walls of the tube.",
)
_TABLE_20 = Source(
    cite=f"{_CIRCULAR_CITE}, table 20, p. 311",
    url=_CIRCULAR,
    quote="β 2.0: R/R0 1.898",
)
_AREA = Source(
    cite="Wikipedia, “Litz wire”, §Skin effect",
    url="https://en.wikipedia.org/wiki/Litz_wire",
    quote="The resistance of a conductor depends on its cross-sectional area; a conductor with a larger area has a lower resistance for a given length.",
)

_DEPTH_SET: dict[str, float | str] = {"diameter_mm": 10.0, "frequency_hz": 1e6, "hole_pct": 0, "metal": "copper"}
_TABLE_SET: dict[str, float | str] = {"diameter_mm": 50.0, "frequency_hz": 60.0, "hole_pct": 0, "metal": "copper"}
_BAR: dict[str, float | str] = {**_TABLE_SET, "frequency_hz": 50.0}
#: A wall of 1.5 mm is two skin depths thick at this frequency.
_THIN: dict[str, float | str] = {"diameter_mm": 60.0, "frequency_hz": 7565.0, "hole_pct": 95, "metal": "copper"}
#: And π/2 of them at this one.
_BEST: dict[str, float | str] = {**_THIN, "frequency_hz": 4667.0}
_SLOW: dict[str, float | str] = {"diameter_mm": 10.0, "frequency_hz": 1.0, "hole_pct": 50, "metal": "copper"}


def _figures(values: dict[str, float | str]) -> engine.HollowwireFigures:
    return engine.figures(
        engine.Setup(
            diameter_mm=float(values["diameter_mm"]),
            frequency_hz=float(values["frequency_hz"]),
            hole_pct=int(values["hole_pct"]),
            metal=str(values["metal"]),
        )
    )


def _bessel(order: int, z: complex) -> complex:
    """Bessel's function of the first kind by its power series, enough terms for the few skin depths here."""
    term = (z / 2) ** order / math.factorial(order)
    total = term
    for k in range(1, 60):
        term *= -((z / 2) ** 2) / (k * (k + order))
        total += term
    return total


def _by_bessel() -> float:
    """The bar of 50 mm at 50 Hz: ``Re(Z)·πR²/ρ = Re(kR·J₀(kR)/(2·J₁(kR)))``."""
    z = (1 - 1j) * 0.025 / math.sqrt(1.68e-8 / (math.pi * 50 * 4e-7 * math.pi))
    return (z * _bessel(0, z) / (2 * _bessel(1, z))).real


def _best_wall() -> float:
    """A flat wall ``b = π/2`` skin depths thick against a very thick one: ``(sinh 2b + sin 2b)/(cosh 2b − cos 2b)``."""
    return (math.sinh(math.pi) + math.sin(math.pi)) / (math.cosh(math.pi) - math.cos(math.pi))


def _thin_tube() -> float:
    """The tube with alternating current over the same tube with direct current."""
    now = _figures(_THIN)
    return now.solid_times * now.hollow_share * (1 - now.saved)


CASES: tuple[Case, ...] = (
    Case(
        key="depth",
        unit="µm",
        expected=lambda: 65.2,
        measured=lambda: 1000 * _figures(_DEPTH_SET).skin_mm,
        # The table's three digits.
        tolerance=1e-3,
        sources=(_DEPTHS, _DEPTH),
        setting=dict(_DEPTH_SET),
    ),
    Case(
        key="solid",
        unit="",
        expected=lambda: 1.752,
        measured=lambda: _figures(_TABLE_SET).solid_times,
        # x is 4.198 here, not quite the table's 4.2.
        tolerance=1e-3,
        sources=(_TABLE_17, _ARGUMENT),
        setting=dict(_TABLE_SET),
    ),
    Case(
        key="bessel",
        unit="",
        expected=_by_bessel,
        measured=lambda: _figures(_BAR).solid_times,
        tolerance=1e-6,
        sources=(_IMPEDANCE, _WAVE_NUMBER),
        setting=dict(_BAR),
    ),
    Case(
        key="thin_tube",
        unit="",
        expected=lambda: 1.898,
        measured=_thin_tube,
        # The table is for a wall without curvature; this one is a twentieth of the radius.
        tolerance=0.02,
        sources=(_TABLE_20, _TUBE),
        setting=dict(_THIN),
    ),
    Case(
        key="best_wall",
        unit="",
        expected=_best_wall,
        measured=lambda: _figures(_BEST).hollow_share,
        # The flat limit again: the bar is round, and 0.15 % remain.
        tolerance=0.005,
        sources=(_TABLE_20, _TUBE),
        derived=True,
        setting=dict(_BEST),
    ),
    Case(
        key="slow",
        unit="",
        expected=lambda: 1 / (1 - 0.5**2),
        measured=lambda: _figures(_SLOW).hollow_share,
        # At 1 Hz a skin depth is 65 mm: the current is as good as steady.
        tolerance=1e-5,
        sources=(_AREA,),
        derived=True,
        setting=dict(_SLOW),
    ),
)
