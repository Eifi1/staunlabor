"""The swing door and the revolving door, checked: the flow through an open door against the orifice equation; one passage against Kiel and Wilson's
formula; the revolving door's air against Schutrum's measurement of 1961; how many people it takes against the thesis that sizes one; and,
derived, the flow with an opening high up, summed strip by strip, and the heat.

The sources were read on 2026-12-28. Schutrum's paper itself was not read (it is sold): his curve stands in the thesis, figure 4.11, and the
306 L/s were read off that chart, to about 3 L/s.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import revolving_door as engine

_ORIFICE = Source(
    cite="N. K. Jha, D. Frank, L. Darracq, P. F. Linden, “Contaminant transport by human passage through an air curtain separating two sections "
    "of a corridor: Part II”, arXiv:2009.05841, §3.2, eq. (8)",
    url="https://arxiv.org/abs/2009.05841",
    quote="Conventionally, q is calculated using the theoretical expression, also known as the orifice equation q = (Cd/3) A √(g′H), (8) where A is "
    "the area and H is the height of the opening, respectively. The experimentally measured discharge coefficient is Cd ≈ 0.6 for "
    "sharp-edged openings",
)
_PASSAGE = Source(
    cite="D. E. Kiel, D. J. Wilson, “Combining Door Swing Pumping with Density Driven Flow”, ASHRAE Transactions 95 (1989), part 2, preprint, "
    "eq. (7) and (9), figure 5",
    url="https://www.aivc.org/sites/default/files/airbase_3538.pdf",
    quote="Qn = (KW/3) [gH³ Δρ/ρ̄]^0.5 (7) … Assuming that the orifice coefficient does not vary significantly with door position and that the "
    "door swing speed is constant allows Equation 8 to be reduced to Vn = Qn [th + 2to/π + 2tc/π] (9)",
)
_THESIS = "N. Karlsson, “Air Infiltration through Building Entrances”, Master’s Thesis 2013:109, Chalmers University of Technology"
_THESIS_URL = "https://publications.lib.chalmers.se/records/fulltext/184752/184752.pdf"
_SCHUTRUM = Source(
    cite=f"L. F. Schutrum and others 1961, as plotted in {_THESIS}, §4.2.1, §4.3, §4.3.2 and figure 4.11",
    url=_THESIS_URL,
    quote="Schutrum et al conducted full scale experiments on a four bay revolving door. … Type: 4-wing, Height: 2,0 [m], Diameter: 2,1 [m], "
    "Operation Speed: 5 [RPM] … In the results the indoor air movement is set to 0,18 m/s and a mean outdoor wind to 0,9 m/s. The outdoor "
    "wind and the indoor air movement have impacts on the infiltration due to the revolving motion of the door. … Figure 4.11. Air infiltration induced by a door revolving at 5 RPM depending on the temperature difference.",
)
_CAPACITY = Source(
    cite=f"{_THESIS}, §4.3.3",
    url=_THESIS_URL,
    quote="A 4 winged revolving door allowing one person per compartment, revolving at a speed of 5 RPM has a capacity of 1200 people per hour.",
)
_STACK = Source(
    cite="Wikipedia, “Revolving door”, §Construction",
    url="https://en.wikipedia.org/wiki/Revolving_door",
    quote="Skyscraper design requires a means of draft block, such as revolving doors, to prevent the chimney effect of the tall structure from "
    "sucking in air at high speed at the base and ejecting it through vents in the roof while the building is being heated",
)
_DENSITY = Source(
    cite="Wikipedia, “Density of air”, §Dry air",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="the specific gas constant for dry air, which using the values presented above would be approximately 287.0500676 in J⋅kg⁻¹⋅K⁻¹.",
)
_HEAT = Source(
    cite="Wikipedia, “Table of specific heat capacities”",
    url="https://en.wikipedia.org/wiki/Table_of_specific_heat_capacities",
    quote="Air (Sea level, dry, 0 °C (273.15 K)): gas, 1.0035 [J⋅g⁻¹⋅K⁻¹]",
)

#: The page's doors and rooms by hand: 20 °C inside, freezing outside; a leaf 0.9 m by 2 m, 3.7 s each way.
_PULL = 9.81 * 20 / 283.15
_AREA = 0.9 * 2.0
_SWING_S = 3.7


def _orifice() -> float:
    """The source's equation (8) for the page's door."""
    return 0.6 / 3 * _AREA * math.sqrt(_PULL * 2.0)


def _passage(hold_s: float) -> float:
    """The source's equation (9)."""
    return _orifice() * (hold_s + 2 * _SWING_S / math.pi + 2 * _SWING_S / math.pi)


def _strips(level_m: float, n: int = 20_000) -> float:
    """What a doorway lets in less what it lets out with the neutral level at ``level_m``: strip by strip, each at its own speed."""
    strip = 2.0 / n
    total = 0.0
    for i in range(n):
        below = level_m - (i + 0.5) * strip
        total += math.copysign(math.sqrt(2 * _PULL * abs(below)), below)
    return 0.6 * 0.9 * strip * total


def _with_shaft(shaft_m: float) -> float:
    """What comes in when the stairwell is open ``shaft_m`` up: the neutral level by the secant rule until the opening lets out as much."""

    def surplus(level: float) -> float:
        return _strips(level) - 0.6 * 0.5 * math.sqrt(2 * _PULL * (shaft_m - level))

    a, b = 2.2, 2.6
    fa, fb = surplus(a), surplus(b)
    for _ in range(8):
        if fb == fa:
            break
        a, b, fa = b, b - fb * (b - a) / (fb - fa), fb
        fb = surplus(b)
    return _strips(b)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a tight house, and what the case changes."""
    out: dict[str, float | str] = {"outside_c": 0.0, "people_min": 5.0, "hold_s": 2.0, "shaft_m": 0.0, "rpm": 5.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="open",
        unit="m³/s",
        # 0.2 · 1.8 m² · √(0.6929 · 2) = 0.4238 m³/s.
        expected=_orifice,
        measured=lambda: engine.figures(engine.Setup(shaft_m=0.0)).open_m3_s,
        tolerance=1e-9,
        sources=(_ORIFICE,),
        setting=_setting(),
    ),
    Case(
        key="passage",
        unit="m³",
        # 0.4238 · (0.5 + 4.711) = 2.208 m³ with the half second Kiel and Wilson held their door open.
        expected=lambda: _passage(0.5),
        measured=lambda: engine.figures(engine.Setup(shaft_m=0.0, hold_s=0.5)).swing_m3,
        # Simpson's rule for the leaf's sine.
        tolerance=1e-6,
        sources=(_PASSAGE,),
        setting=_setting(hold_s=0.5),
    ),
    Case(
        key="stairwell",
        unit="m³/s",
        # The neutral level comes out at 2.421 m: 1.4807 m³/s in through the door and out at the top.
        expected=lambda: _with_shaft(20.0),
        measured=lambda: engine.figures(engine.Setup(shaft_m=20.0)).open_m3_s,
        tolerance=1e-6,
        sources=(_STACK, _ORIFICE),
        derived=True,
        setting=_setting(shaft_m=20.0),
    ),
    Case(
        key="measured",
        unit="m³/min",
        # 306 L/s at a difference of 22.2 K, sixty seconds long: 18.4 m³; the model's bays carry 21.2.
        expected=lambda: 0.306 * 60,
        measured=lambda: (
            engine.figures(engine.Setup(outside_c=20 - 22.2, people_min=20.0, shaft_m=0.0)).revolving_m3_min
        ),
        # The model of how a bay fills is our own; it carries 15 % more here than was measured.
        tolerance=0.2,
        sources=(_SCHUTRUM,),
        setting=_setting(outside_c=20 - 22.2, people_min=20.0),
    ),
    Case(
        key="capacity",
        unit="1/min",
        expected=lambda: 1200 / 60,
        measured=lambda: engine.figures(engine.Setup()).capacity_min,
        tolerance=1e-12,
        sources=(_CAPACITY,),
        setting=_setting(people_min=20.0),
    ),
    Case(
        key="heat",
        unit="kW",
        # Five times 2.844 m³ a minute, 1.2923 kg each, warmed by 20 K: 6.15 kW.
        expected=lambda: 5 * _passage(2.0) / 60 * 101_325 / (287.05 * 273.15) * 1003.5 * 20 / 1000,
        measured=lambda: engine.figures(engine.Setup(shaft_m=0.0)).swing_kw,
        tolerance=1e-6,
        sources=(_PASSAGE, _DENSITY, _HEAT),
        derived=True,
        setting=_setting(),
    ),
)
