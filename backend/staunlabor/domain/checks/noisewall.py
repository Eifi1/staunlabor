"""Where noise comes round the corner, checked: what a wall takes whose edge just touches the line of sight, against the
5 dB of the U.S. road administration; two octaves behind the page's own wall against two other formulas fitted to barriers,
Yamamoto and Takagi's to Maekawa's chart and the one with the hyperbolic tangent; a lorry's sound power in the thousand-hertz
octave from CNOSSOS-EU's table; a whole road against the road administration's rule of thumb, which gives real walls far
less than the model does; and how far light gets into the shadow (derived).

No route: what is measured is the engine's :func:`figures`, which the browser port (``simulate/noisewall.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sound_barrier_wall as engine

_FHWA = Source(
    cite="Federal Highway Administration (U.S. Department of Transportation), “Keeping the Noise Down: Highway Traffic "
    "Noise Barriers”, as kept by the Internet Archive",
    url="https://web.archive.org/web/2023/https://www.fhwa.dot.gov/environMent/noise/noise_barriers/"
    "design_construction/keepdown.cfm",
    quote="A noise barrier can achieve a 5 dB noise level reduction, when it is tall enough to break the line-of-sight "
    "from the highway to the home or receiver. After it breaks the line-of-sight, it can achieve approximately 1.5dB of "
    "additional noise level reduction for each meter of barrier height.",
)
_TATGE = Source(
    cite="S. P. Maher, R. S. Matoza, C. de Groot-Hedlin, K. Kim and K. L. Gee, “Evaluating the applicability of a screen "
    "diffraction approximation to local volcano infrasound”, Volcanica 4 (2021) 67–85, eq. 2",
    url="https://doi.org/10.30909/vol.04.01.6785",
    quote="Lacanna and Ripepe [2013] present a logarithmic fit to this chart which was originally introduced by Tatge "
    "[1973] and is commonly used in engineering applications: IL_pT = 10 log(3 + 20N)",
)
_YAMAMOTO = Source(
    cite="S. P. Maher et al. (2021), as above, eq. 3",
    url="https://doi.org/10.30909/vol.04.01.6785",
    quote="We therefore follow the approach of Yamamoto and Takagi [1992], who provide independent fits in the ranges "
    "−0.3 < N < 1 and N ≥ 1 … 10 log10(N) + 13 for N ≥ 1.",
)
_TANH = Source(
    cite="Arup, Strutt Help, “Barrier Attenuation”",
    url="https://strutt.arup.com/help/Environmental_Noise/EnviroBarrierAtten.htm",
    quote="IL = -[5 + 20log_10(sqrt(2 pi N_F)/tanh(sqrt(2 pi N_F)))] where, N_F = 2(delta/lambda) is the Fresnel number",
)
_CNOSSOS = Source(
    cite="A. Kok and A. van Beek, “Amendments for CNOSSOS-EU”, RIVM Letter report 2019-0023, annex 7, “Pure diffraction” "
    "(with C″ = 1 for one edge)",
    url="https://doi.org/10.21945/RIVM-2019-0023",
    quote="The attenuation due to diffraction is given by: Δdif = −10 lg(3 + max(−2, 40 C″ δ/λ))",
)
_TABLE = Source(
    cite="A. Kok and A. van Beek, RIVM Letter report 2019-0023, table F-1, category 3 (heavy vehicles), 1000 Hz: A_R, A_P",
    url="https://doi.org/10.21945/RIVM-2019-0023",
    quote="Coefficients AR,i,m and BR,i,m for rolling noise and AP,i,m and BP,i,m for propulsion noise … 105,3 … 104,6",
)
_SUM = Source(
    cite="M.-A. Pallas, A. Le Bellec and D. Ecotière, “Matching noise emission from French medium-heavy vehicles and "
    "CNOSSOS models”, ICA 2019, §2.1",
    url="https://pub.dega-akustik.de/ICA2019/data/articles/000990.pdf",
    quote="the total power radiated by the point source LWT,i is composed of a propulsion noise component LWP,i and a "
    "rolling noise component LWR,i, depending on vehicle speed v … where the operator ⊕ stands for the energetic sum of "
    "both components … and vref = 70 km/h.",
)

#: The page's wall: 3 m high, the road 8 m before it, the ear 20 m behind it and 1.6 m up.
_WALL, _ROAD, _BEHIND, _EAR = 3.0, 8.0, 20.0, 1.6
#: The ear's height at which a wall of a metre just touches the line of sight: 0.05 + 0.95 · 28/8.
_TOUCHING_EAR = 3.375


def _fresnel(hz: float) -> float:
    """``N = 2δ/λ`` behind the page's wall, the detour from Pythagoras, sound at 343 m/s."""
    over = math.sqrt(_ROAD**2 + 2.95**2) + math.sqrt(_BEHIND**2 + 1.4**2)
    return 2 * (over - math.sqrt(28**2 + 1.55**2)) * hz / 343


def _hyperbolic(n: float) -> float:
    root = math.sqrt(2 * math.pi * n)
    return 5 + 20 * math.log10(root / math.tanh(root))


def _light_depth_mm() -> float:
    """The road level with the edge: how far under the shadow's border, 20 m behind the wall, the way over the edge is
    97/40 wavelengths of 550 nm longer; found by halving."""
    low, high = 0.0, 1.0
    for _ in range(80):
        y = (low + high) / 2
        detour = _ROAD + math.hypot(_BEHIND, y) - math.hypot(_ROAD + _BEHIND, y)
        low, high = (y, high) if detour < 97 / 40 * 550e-9 else (low, y)
    return 1000 * low


def _figures(**setting: float) -> engine.NoisewallFigures:
    return engine.figures(engine.Setup(**setting))


def _setting(speed_kmh: float = 80.0, wall_m: float = _WALL, ear_m: float = _EAR) -> dict[str, float | str]:
    """What "Set it up" sets: the whole of the page's start, but for the speed, the wall and the ear."""
    return {
        "vehicle": "lorry",
        "speed_kmh": speed_kmh,
        "wall_m": wall_m,
        "road_m": _ROAD,
        "behind_m": _BEHIND,
        "ear_m": ear_m,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="touch",
        unit="dB",
        expected=lambda: 5.0,
        measured=lambda: _figures(wall_m=1.0, ear_m=_TOUCHING_EAR).taken_db,
        # The formula says 10·lg 3 = 4.77 there, the source's rule rounds to 5.
        tolerance=0.05,
        sources=(_FHWA, _TATGE),
        setting=_setting(wall_m=1.0, ear_m=_TOUCHING_EAR),
    ),
    Case(
        key="chart",
        unit="dB",
        # N = 1.553: 14.91 dB.
        expected=lambda: 10 * math.log10(_fresnel(500)) + 13,
        measured=lambda: _figures().losses_db[3],
        # Two fits to one chart.
        tolerance=0.04,
        sources=(_YAMAMOTO, _CNOSSOS),
        setting=_setting(),
    ),
    Case(
        key="tanh",
        unit="dB",
        # N = 0.776: 12.09 dB.
        expected=lambda: _hyperbolic(_fresnel(250)),
        measured=lambda: _figures().losses_db[2],
        tolerance=0.06,
        sources=(_TANH, _CNOSSOS),
        setting=_setting(),
    ),
    Case(
        key="lorry",
        unit="dB",
        expected=lambda: 10 * math.log10(10**10.53 + 10**10.46),
        measured=lambda: _figures(speed_kmh=70.0).source_db[4],
        tolerance=1e-9,
        sources=(_TABLE, _SUM),
        setting=_setting(speed_kmh=70.0),
    ),
    Case(
        key="rule",
        unit="dB(A)",
        # The line of sight passes the wall at 0.493 m: 5 + 1.5 · 2.507 = 8.76.
        expected=lambda: 5 + 1.5 * (_WALL - (0.05 + 1.55 * 8 / 28)),
        measured=lambda: _figures().road_taken_db,
        # A rule for real walls on real ground; the model has neither ground nor ends and gives half as much again.
        tolerance=0.6,
        sources=(_FHWA,),
        setting=_setting(),
    ),
    Case(
        key="light",
        unit="mm",
        expected=_light_depth_mm,
        measured=lambda: _figures().light_mm,
        tolerance=1e-6,
        sources=(_CNOSSOS,),
        derived=True,
        setting=_setting(),
    ),
)
