"""Water that climbs by itself, checked: Jurin's height in a tube of 0.4 mm, against Wikipedia's rounded formula for it; the square-root law
at a quarter of the maker's time (derived); how soon a tube has done nine tenths, by Washburn's equation with the weight (derived);
the height the paper's pull could carry, by Jurin's law with the paper's capillary radius (derived); where drying ends the climb
(derived); and the water in the paper after ten minutes, by adding up the time it takes for each short piece (derived).

No measured climb of water in this very paper, upright and drying in a room, was found to hold the page to. The maker's 130 mm in
30 minutes goes into the model and therefore proves nothing about it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import capillary_rise as engine

_JURIN = Source(
    cite="Wikipedia, “Jurin's law”, §Examples",
    url="https://en.wikipedia.org/wiki/Jurin%27s_law",
    quote="For these values, the height of the water column is h ≈ (1.48 × 10⁻⁵)/r0 m. […] and for a 0.2 mm radius tube, the water "
    "would rise 70 mm.",
)
_ROOT = Source(
    cite="Wikipedia, “Washburn's equation”, §Derivation",
    url="https://en.wikipedia.org/wiki/Washburn%27s_equation",
    quote="A liquid having a dynamic viscosity η and surface tension γ will penetrate a distance L into the capillary whose pore "
    "radius is r following the relationship: L = √(γrt cos(ϕ)/2η)",
)
_WEIGHT = Source(
    cite="Wikipedia, “Washburn's equation”, §Derivation",
    url="https://en.wikipedia.org/wiki/Washburn%27s_equation",
    quote="Substituting these expressions leads to the first-order differential equation for the distance the fluid penetrates into "
    "the tube l: δl/δt = [P_A + gρ(h − l sin ψ) + (2γ/r) cos ϕ](r² + 4ϵr)/(8ηl)",
)
_FLOW = Source(
    cite="A. Espinosa et al., “Fabrication of paper-based microfluidic devices using a 3D printer and a commercially-available wax "
    "filament”, Talanta Open 6, 100142 (2022), §2.1",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC9454060/",
    quote="This chromatography paper’s linear flow rate (water) is 130 mm/30 min.",
)
_PAPER = Source(
    cite="R. S. Chandra Murthy, N. Kumar, “Evaporation limited spreading of ethanol on rectangular porous strips”, arXiv:2407.20776 "
    "(2024), §3 and table 1",
    url="https://arxiv.org/abs/2407.20776",
    quote="Eq. (5) yields Rc values to be 59 µm, 64 µm, and 75 µm for 1005FP, 1001FP, and 1004FP, respectively. […] Table 1, grade "
    "1001: Paper Thickness 180 × 10⁻⁶ m, Porosity 0.48",
)
_DRYING = Source(
    cite="R. S. Chandra Murthy, N. Kumar, “Evaporation limited spreading of ethanol on rectangular porous strips”, arXiv:2407.20776 "
    "(2024), abstract",
    url="https://arxiv.org/abs/2407.20776",
    quote="The results showed a steady-state height (Lc) significantly lower than Jurin’s limit in all cases, indicating that "
    "evaporative mass loss, and not gravity, limits the process.",
)

_CONSTANT = Source(
    cite="R. S. Chandra Murthy, N. Kumar, “Evaporation limited spreading of ethanol on rectangular porous strips”, arXiv:2407.20776 "
    "(2024), on the constant evaporation model of Fries and others (2008)",
    url="https://arxiv.org/abs/2407.20776",
    quote="The pivotal point of Fries analysis was to assume a constant evaporation rate throughout the wet zone. […] The "
    "experimental data supports the theoretical model qualitatively, although the theoretical solution model tends to "
    "overestimate the reached height by ~35%.",
)

#: The paper's pull, weight and drying worked out by hand: 130²/(2·1800) mm²/s, that over 23.2 cm, 50 g/(m²·h) over 86.4 g/m².
_A = 0.130**2 / 3600
_B = _A / (2 * 0.0728 / (1000 * 9.81 * 64e-6))
_C = 50 / 3600 / 86.4


def _figures(**values: float) -> engine.RaceFigures:
    return engine.figures(engine.Race(**values))


def _setting(**values: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {"width_mm": 0.1, "angle_deg": 0.0, "drying_g": 50.0, "time_min": 10.0}
    return out | values


def _seconds_to(height: float, pieces: int = 200) -> float:
    """The time of each short piece of the climb, ``h/(a − b·h − c·h²)``, added up by Simpson's rule."""
    step = height / pieces
    slow = [k * step / (_A - _B * k * step - _C * (k * step) ** 2) for k in range(pieces + 1)]
    return step / 3 * (slow[0] + slow[-1] + 4 * sum(slow[1:-1:2]) + 2 * sum(slow[2:-1:2]))


def _after_ten_minutes_cm() -> float:
    low, high = 0.0, 0.1
    for _ in range(45):
        middle = (low + high) / 2
        low, high = (middle, high) if _seconds_to(middle) < 600 else (low, middle)
    return 100 * low


CASES: tuple[Case, ...] = (
    Case(
        key="jurin",
        unit="cm",
        # 1.48e-5 m²/0.2 mm = 7.4 cm; the source's own sentence rounds this further, to 70 mm.
        expected=lambda: 100 * 1.48e-5 / 0.2e-3,
        measured=lambda: _figures(width_mm=0.4).tube_end_cm,
        # The source rounds 1.4842 to 1.48.
        tolerance=5e-3,
        sources=(_JURIN,),
        setting=_setting(width_mm=0.4),
    ),
    Case(
        key="quarter",
        unit="cm",
        # A quarter of 30 min, half of 13 cm: 6.5 cm.
        expected=lambda: 13.0 / 2,
        measured=lambda: _figures(time_min=7.5).root_cm,
        tolerance=1e-9,
        sources=(_ROOT, _FLOW),
        derived=True,
        setting=_setting(time_min=7.5),
    ),
    Case(
        key="most",
        unit="min",
        # 8ηH/(ρg·r²)·(ln 10 − 0.9) with H = 29.7 cm: 2.27 min.
        expected=lambda: 8 * 1.0016e-3 * 2 * 0.0728 / (1000 * 9.81) ** 2 / 0.05e-3**3 * (math.log(10) - 0.9) / 60,
        measured=lambda: _figures().tube_most_min or 0.0,
        tolerance=1e-9,
        sources=(_WEIGHT,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="lift",
        unit="cm",
        # 2·0.0728/(1000·9.81·64 µm) = 23.2 cm.
        expected=lambda: 100 * 2 * 0.0728 / (1000 * 9.81 * 64e-6),
        measured=lambda: _figures(drying_g=0.0).paper_end_cm,
        tolerance=1e-9,
        sources=(_PAPER, _JURIN),
        derived=True,
        setting=_setting(drying_g=0.0),
    ),
    Case(
        key="drying",
        unit="cm",
        # a = b·h + c·h²: 11.9 cm.
        expected=lambda: 100 * (math.sqrt(_B**2 + 4 * _A * _C) - _B) / (2 * _C),
        measured=lambda: _figures().paper_end_cm,
        tolerance=1e-9,
        sources=(_DRYING, _CONSTANT, _PAPER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="climb",
        unit="cm",
        # 6.42 cm.
        expected=_after_ten_minutes_cm,
        measured=lambda: _figures().paper_cm,
        tolerance=1e-6,
        sources=(_WEIGHT, _FLOW, _PAPER),
        derived=True,
        setting=_setting(),
    ),
)
