"""The maple seed that spins as it falls, checked: the sink speed of the measured Norway maple's weight for its area,
against Lentink's formula with the descent factor Nave and others found; the turning of their 3D-printed seed, against
their reading; the way the wind takes a seed from a tree, against their formula; how far a seed falls before it
settles, against their "about 1 m"; where on the wing the air stops driving, against the sums worked out strip by strip
(derived); and the same wing flat and not turning, against NASA's flat plate (derived).

The descent factor and the ratio of tip and sink speed are put into the model, so the first case checks that the wing,
strip by strip, brakes as the formula says. The turning (the printed seed's length is not in the fit), and the start, which
follows from the centre of mass alone, are the model's own.

Read on 2026-12-24. Lentink and others (2009) itself was read as its abstract only (Europe PMC); its formula is
quoted from Nave and others, who print it with its number.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import maple_seed as engine

_NAVE = "G. K. Nave Jr. and others, “Wind dispersal of natural and biomimetic maple samaras”, Biomimetics 6, 23 (2021)"
_NAVE_URL = "https://arxiv.org/abs/2010.12553"

_FORMULA = Source(
    cite=f"{_NAVE}, §4.4, eq. (6)",
    url=_NAVE_URL,
    quote="Using a basic aerodynamic performance analysis, Lentink et al. [21] derived a formula relating the descent "
    "speed to the square root of the wing loading divided by a descent factor, v_d = √((W/S)/(0.61 DF)) (6), where the "
    "descent factor DF is a dimensionless number of order 1 that represents a seed’s aerodynamic efficacy.",
)
_FACTOR = Source(
    cite=f"{_NAVE}, §5",
    url=_NAVE_URL,
    quote="From the observed behaviors, the natural and artificial samaras both showed approximately equivalent descent "
    "factors, DF≈3, as shown in Figure 6.",
)
_NATURAL = Source(
    cite=f"{_NAVE}, table 1, the natural Norway maple",
    url=_NAVE_URL,
    quote="Wing loading, W/S 2.09±0.50 N/m2 … Lab descent speed, v_d 1.10±0.24 m/s",
)
_PRINTED = Source(
    cite=f"{_NAVE}, table 1, the 3D-printed Norway maple",
    url=_NAVE_URL,
    quote="5.00±0.00 cm … Wing loading, W/S 3.18±0.13 N/m2 … Rotational velocity, Ω 93.7±14.4 rad/s … Lab descent "
    "speed, v_d 1.28±0.17 m/s",
)
_TIP = Source(
    cite=f"{_NAVE}, §4.2",
    url=_NAVE_URL,
    quote="In panel (c), we show the descent speed vs. tip velocity, v_t=RΩ, where R is the mean of the distance of the "
    "samara tip from the center of mass. A few contours of the ratio of these two velocities, v_d/RΩ, are shown. They "
    "are both close to v_d/RΩ=0.4",
)
_WINDAGE = Source(
    cite=f"{_NAVE}, §3.4, eqs. (4) and (5), and table 1",
    url=_NAVE_URL,
    quote="Ignoring turbulence [32, 33], the drop time is approximately related to the release height and terminal "
    "velocity of the seed, that is, the seed descent rate in still air (v_d), t=h/v_d, (4) thus, the distance traveled "
    "is estimated as, d=C_w h u_w/v_d. (5) … Windage coefficient, C_w 0.87±0.39",
)
_TREE = Source(
    cite=f"{_NAVE}, §5",
    url=_NAVE_URL,
    quote="Acer platanoides (Norway maples) have a canopy diameter of approximately D≈12 m and a tree height of "
    "approximately h≈18 m [44]",
)
_TRANSITION = Source(
    cite=f"{_NAVE}, §1",
    url=_NAVE_URL,
    quote="After abscission, the samara, after falling from rest, goes through a transition phase (about 1 m descent) "
    "which leads to autorotation and a steady descent, slower than what would be predicted from the terminal velocity "
    "based on mass and drag considerations alone.",
)
_CENTRE = Source(
    cite=f"{_NAVE}, §4.1",
    url=_NAVE_URL,
    quote="The average center of mass was 28.5 ± 4.0%, as illustrated for a seed of Acer platanoides (Norway maple)",
)
_VORTEX = Source(
    cite="D. Lentink, W. B. Dickson, J. L. van Leeuwen, M. H. Dickinson, “Leading-edge vortices elevate lift of "
    "autorotating plant seeds”, Science 324, 1438 (2009), abstract",
    url="https://doi.org/10.1126/science.1174196",
    quote="Our results indicate that these seeds attain high lift by generating a stable leading-edge vortex (LEV) as "
    "they descend. The compact LEV, which we verified on real specimens, allows maple seeds to remain in the air more "
    "effectively than do a variety of nonautorotating seeds.",
)
_PLATE = Source(
    cite="NASA Glenn Research Center, “Shape Effects on Drag”",
    url="https://www.grc.nasa.gov/www/k-12/VirtualAero/BottleRocket/airplane/shaped.html",
    quote="A flat plate has Cd = 1.28",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.81
_PAGE = engine.Seed()


def _with_loading(mass_mg: float, loading: float, length_cm: float) -> engine.Seed:
    """A seed of the source's weight for its area: the area follows."""
    return engine.Seed(mass_mg=mass_mg, area_cm2=mass_mg * 1e-6 * _G / loading * 1e4, length_cm=length_cm)


_NORWAY = _with_loading(102.4, 2.09, 5.65)
_COPY = _with_loading(183.6, 3.18, 5.0)


def _setting(seed: engine.Seed) -> dict[str, float | str]:
    return {
        "mass_mg": seed.mass_mg,
        "area_cm2": seed.area_cm2,
        "length_cm": seed.length_cm,
        "height_m": seed.height_m,
        "wind_m_s": seed.wind_m_s,
    }


def _balance_point() -> float:
    """The wing cut into 20 000 strips, the tip 2.5 times as fast as the fall: driving and holding back are even if the
    change lies at the mean place, each strip counted by its place times the air's speed there."""
    n = 20_000
    pull = hold = 0.0
    for i in range(n):
        s = (i + 0.5) / n
        weight = s * math.hypot(1, 2.5 * s)
        pull += weight
        hold += weight * s
    return hold / pull


CASES: tuple[Case, ...] = (
    Case(
        key="sink",
        unit="m/s",
        # √(2.09/(0.61 · 3)) = 1.069 m/s; measured 1.10 ± 0.24.
        expected=lambda: math.sqrt(2.09 / (0.61 * 3)),
        measured=lambda: engine.figures(_NORWAY).sink_m_s,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_FORMULA, _FACTOR, _NATURAL),
        setting=_setting(_NORWAY),
    ),
    Case(
        key="printed",
        unit="1/s",
        # 93.7 rad/s are 14.9 turns a second.
        expected=lambda: 93.7 / (2 * math.pi),
        measured=lambda: engine.figures(_COPY).turns_s,
        # The reading's own scatter, 14.4 of 93.7.
        tolerance=0.15,
        sources=(_PRINTED, _TIP, _CENTRE),
        setting=_setting(_COPY),
    ),
    Case(
        key="drift",
        unit="m",
        # 0.87 · 18 m · 3 m/s over √(2.0928/(0.61 · 3)) m/s = 43.9 m.
        expected=lambda: 0.87 * 18 * 3 / math.sqrt(102.4e-6 * _G / 4.8e-4 / (0.61 * 3)),
        measured=lambda: engine.figures(_PAGE).drift_m,
        # The formula has the seed sink steadily from the first moment; in the model it starts from rest.
        tolerance=0.01,
        sources=(_WINDAGE, _TREE, _FORMULA),
        setting=_setting(_PAGE),
    ),
    Case(
        key="start",
        unit="m",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_PAGE).settled_m,
        # "About": one digit, and what counts as steady is the page's choice (5 %).
        tolerance=0.25,
        sources=(_TRANSITION, _CENTRE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="balance",
        unit="",
        # The same two sums, cut into strips instead of in closed form: 0.7226.
        expected=_balance_point,
        measured=lambda: engine.figures(_PAGE).drives_to,
        # 20 000 strips leave less than a hundred-millionth.
        tolerance=1e-6,
        sources=(_TIP, _VORTEX),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="flat",
        unit="m/s",
        # √(2 · 2.0928/(1.22 · 1.28)) = 1.637 m/s.
        expected=lambda: math.sqrt(2 * 102.4e-6 * _G / (1.22 * 4.8e-4 * 1.28)),
        measured=lambda: engine.figures(_PAGE).flat_m_s,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_PLATE, _FORMULA),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
