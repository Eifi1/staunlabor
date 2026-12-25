"""The storm that cuts the power, checked: Oak Ridge's two electric fields for March 1989 on two grounds; the field's formula
against its form in time, summed over the past (derived); the skin depth by Wikipedia's formula; the line's current against
the network formula of Lehtinen and Pirjola for two stations (derived); Oak Ridge's step from a mild storm to a severe one;
and the length that gives half of an endless line's current (derived).

Read on 2026-12-25. Boteler's paper on the 1989 storm (Space Weather 17, 2019) was not to be had without its publisher's page,
which refused; Lehtinen and Pirjola (1985) only as Blake and others give them.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import geomagnetic_storm as engine

_ORNL = "P. R. Barnes et al., “Electric Utility Industry Experience with Geomagnetic Disturbances”, ORNL-6665, 1991"
_ORNL_URL = "https://info.ornl.gov/sites/publications/Files/Pub57561.pdf"

_TWO_GROUNDS = Source(
    cite=f"{_ORNL}, §3.8, p. 37",
    url=_ORNL_URL,
    quote="The electric field components were calculated for a ground conductivity of 1.0 x 10⁻⁴ mhos per meter. … It can "
    "therefore be concluded from the available data that the HQ power system was shut down by a severe geomagnetic storm with "
    "fields on the order of 10 V/km (14 V/km for a ground conductivity of 5.0 x 10⁻⁵ mhos per meter).",
)
_MILD_SEVERE = Source(
    cite=f"{_ORNL}, §3.3, p. 28",
    url=_ORNL_URL,
    quote="In Fig. 3.3(b), peak current is about 3.5 A and the corresponding field is about 0.35 V/km. For a very severe K-9 "
    "storm with an electric field of 6 V/km, peak currents on the order of 60 A to 80 A can be expected.",
)
_BLAKE = (
    "S. P. Blake et al., “Geomagnetically Induced Currents in the Irish Power Network during Geomagnetic Storms”, 2016"
)
_BLAKE_URL = "https://arxiv.org/abs/1611.08587"
_IN_TIME = Source(
    cite=f"{_BLAKE}, equation 7",
    url=_BLAKE_URL,
    quote="E(t) = ± 1/√(πµ₀σ) ∫₀^∞ 1/√τ · dB(t − τ)/dt dτ, where dB/dt is the varying magnetic field component perpendicular "
    "to E, τ is a time increment and σ is a single conductivity value. This equation is the plane wave approximation assuming "
    "a uniform Earth.",
)
_NETWORK = Source(
    cite=f"{_BLAKE}, equations 8 to 12, after Lehtinen and Pirjola 1985",
    url=_BLAKE_URL,
    quote="A power transmission system can be represented as a discrete system with N earthed nodes (transformer substations). "
    "GICs can be calculated as follows I = (1 + YZ)⁻¹ J, where 1 is the unit matrix, Y is the network admittance matrix, and "
    "Z is the earthing impedance matrix.",
)
_STATION = Source(
    cite=f"{_BLAKE}, §2.3",
    url=_BLAKE_URL,
    quote="Grounding resistances for all transformers were assumed to be 0.1 Ω, with transformer resistances assumed to be "
    "0.5 Ω. These are approximate values which are used frequently where true resistances are not known",
)
_TABLE = Source(
    cite="University of Utah, ECE 3600, Transmission Line notes (2025), “Transmission Line Typical Values”",
    url="https://my.ece.utah.edu/~ece3600/Notes_TransmissionLines_S25.pdf",
    quote="Nominal Voltages … r Ω/km … 230. kV 1 0.055 … 345. kV 2 0.037 … 500. kV 3 0.029 … 765. kV 4 0.013",
)
_SKIN = Source(
    cite="Wikipedia, “Skin effect”",
    url="https://en.wikipedia.org/wiki/Skin_effect",
    quote="δ = 1/√(π f µ σ) ≈ 503 √(ρ/(µ_r f)) … δ = the skin depth in meters",
)

#: A swing of two minutes that gives 10 V/km over 10,000 Ω·m, now over ground of half the conductivity.
_HALF = engine.Storm(swing_nt=489.898, period_min=2.0, ground_ohm_m=20_000.0)
_PAGE = engine.Storm()
_LINE = engine.Storm(line_kv=500, length_km=200.0)
#: 230 kV over 14.7 km lets 10 A through for every V/km, as the source's line; the swing gives 6 V/km.
_SEVERE = engine.Storm(swing_nt=464.758, ground_ohm_m=10_000.0, length_km=1.2 / (0.1 - 0.055 / 3), line_kv=230)
_HALFWAY = engine.Storm(length_km=6 * 0.6 / 0.013)


def _in_time() -> float:
    """The page's peak field, V/km, from the formula in time. With a swing ``B·sin ωt`` it is ``B·√(ω/(πµ₀σ))`` times the
    length of ``(∫cos u/√u du, ∫sin u/√u du)``; each is summed from naught to turn to turn, and the swinging sums averaged."""

    def total(wave) -> float:
        # u = v²: du/√u = 2 dv, which has no pole at naught; Simpson's rule between the zeros.
        sums, so_far = [], 0.0
        for k in range(40):
            a, b = math.sqrt(k * math.pi), math.sqrt((k + 1) * math.pi)
            h = (b - a) / 400
            parts = (1, *(4 if i % 2 else 2 for i in range(1, 400)), 1)
            so_far += h / 3 * sum(w * 2 * wave((a + i * h) ** 2) for i, w in enumerate(parts))
            sums.append(so_far)
        while len(sums) > 1:
            sums = [(x + y) / 2 for x, y in itertools.pairwise(sums)]
        return sums[0]

    sigma = 1 / _PAGE.ground_ohm_m
    omega = 2 * math.pi / 300
    size = math.hypot(total(math.cos), total(math.sin))
    return 100e-9 * math.sqrt(omega / (math.pi * engine.MU0 * sigma)) * size * 1000


def _two_stations() -> float:
    """The current into the ground at one of two stations, from the source's matrices written out for N = 2."""
    line = 0.029 * 200 / 3
    voltage = engine.field_v_km(_LINE) * 200
    driven = voltage / line
    # 1 + YZ with Y = [[1, −1], [−1, 1]]/line and Z = 0.6 on the diagonal; J = (driven, −driven). Cramer's rule.
    near, far = 1 + 0.6 / line, -0.6 / line
    return (driven * near - far * -driven) / (near * near - far * far)


CASES: tuple[Case, ...] = (
    Case(
        key="two_grounds",
        unit="V/km",
        expected=lambda: 14.0,
        measured=lambda: engine.figures(_HALF).field_v_km,
        # The source rounds: 10·√2 is 14.14.
        tolerance=0.011,
        sources=(_TWO_GROUNDS,),
        setting=asdict(_HALF),
    ),
    Case(
        key="in_time",
        unit="V/km",
        expected=_in_time,
        measured=lambda: engine.figures(_PAGE).field_v_km,
        tolerance=1e-6,
        sources=(_IN_TIME,),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="depth",
        unit="km",
        expected=lambda: 0.503 * math.sqrt(10_000 * 300),
        measured=lambda: engine.figures(_PAGE).depth_km,
        # 503 is 503.29 rounded.
        tolerance=1e-3,
        sources=(_SKIN,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="two_stations",
        unit="A",
        expected=_two_stations,
        measured=lambda: engine.figures(_LINE).current_a,
        tolerance=1e-9,
        sources=(_NETWORK, _STATION, _TABLE),
        derived=True,
        setting=asdict(_LINE),
    ),
    Case(
        key="severe",
        unit="A",
        expected=lambda: 3.5 / 0.35 * 6,
        measured=lambda: engine.figures(_SEVERE).current_a,
        # The swing is given to six figures.
        tolerance=1e-4,
        sources=(_MILD_SEVERE,),
        setting=asdict(_SEVERE),
    ),
    Case(
        key="halfway",
        unit="A",
        expected=lambda: engine.field_v_km(_HALFWAY) / 0.013 / 2,
        measured=lambda: engine.figures(_HALFWAY).phase_a,
        tolerance=1e-9,
        sources=(_NETWORK, _STATION, _TABLE),
        derived=True,
        setting=asdict(_HALFWAY),
    ),
)
