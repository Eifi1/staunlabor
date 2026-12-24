"""The truss bridge, checked: the rods of a frame of nine joints, against
Wikipedia's count; the first rods of a bridge of equilateral triangles, against a
statics text's worked joint; Pratt's inner diagonal pulled and Howe's pushed under
an even load, against Wikipedia's account of the two and the section cut by hand
(derived); the upper chord in the middle, against the bridge seen as one beam
(derived); and the load at which a rod buckles, against Euler's formula.

The worked joint is Meriam and Kraige's sample problem 4/1, a cantilever of
equilateral triangles that hangs 30 kN on its free end. A bridge's end is that
cantilever upside down: the support pushes up with 30 kN, so every force keeps its
size and changes its sign, up to the next loaded joint.

There is no time loop here: the page draws the browser port
(``simulate/truss.ts``), held to this engine by ``engine-cases.json``. The
expected values are the sources' sums worked by hand, never the engine's.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import truss_forces as engine

_URL_TRUSS = "https://en.wikipedia.org/wiki/Truss"
_URL_BRIDGE = "https://en.wikipedia.org/wiki/Truss_bridge"
_URL_EULER = "https://en.wikipedia.org/wiki/Euler%27s_critical_load"
_URL_STATICS = "https://engineeringstatics.org/pdf/statics.pdf"
_URL_SAMPLE = "https://edshare.gcu.ac.uk/2700/2/files/SP4_1.pdf"

_COUNT = Source(
    cite="Wikipedia, “Truss”, §Analysis",
    url=_URL_TRUSS,
    quote="Illustrated is a simple, statically determinate flat truss with 9 joints and (2 x 9) − 3 = 15 members.",
)
_FAILS = Source(
    cite="Wikipedia, “Truss”, §Statics of trusses",
    url=_URL_TRUSS,
    quote="Given a certain number of joints, this is the minimum number of members, in the sense that if any member is "
    "taken out (or fails), then the truss as a whole fails.",
)
_BALANCE = Source(
    cite="D. W. Baker, W. Haynes, Engineering Statics: Open and Interactive, §6.3.2",
    url=_URL_STATICS,
    quote="Simple trusses are determinate, having a balance of equations and unknowns, following the equation: "
    "2 × (number of joints) = (number of reaction forces) + (number of members)",
)
_SAMPLE = Source(
    cite="J. L. Meriam, L. G. Kraige, Engineering Mechanics: Statics, sample problem 4/1 (a page at Glasgow "
    "Caledonian University's edShare)",
    url=_URL_SAMPLE,
    quote="[ΣFy = 0] 0.866AB − 30 = 0, AB = 34.6 kN T … [ΣFx = 0] AC − 0.5(34.6) = 0, AC = 17.32 kN C … "
    "[ΣFy = 0] 0.866BC − 0.866(34.6) = 0, BC = 34.6 kN C",
)
_JOINTS = Source(
    cite="D. W. Baker, W. Haynes, Engineering Statics: Open and Interactive, §6.4",
    url=_URL_STATICS,
    quote="For planar trusses, each joint yields two scalar equations, ΣFx = 0 and ΣFy = 0, and so two unknowns can be "
    "found.",
)
_SECTIONS = Source(
    cite="D. W. Baker, W. Haynes, Engineering Statics: Open and Interactive, §6.5",
    url=_URL_STATICS,
    quote="The method involves dividing the truss into sections by cutting through the selected members "
    "and analyzing the section as a rigid body.",
)
_PRATT = Source(
    cite="Wikipedia, “Truss bridge”, §Pratt truss",
    url=_URL_BRIDGE,
    quote="A Pratt truss includes vertical members and diagonals that slope down towards the center, the opposite of "
    "the Howe truss. The interior diagonals are under tension under balanced loading and vertical elements under "
    "compression.",
)
_HOWE = Source(
    cite="Wikipedia, “Truss bridge”, §Howe truss",
    url=_URL_BRIDGE,
    quote="In contrast to the Pratt truss, the diagonal web members are in compression and the vertical web members "
    "are in tension.",
)
_BEAM = Source(
    cite="Wikipedia, “Truss”, §Design of members",
    url=_URL_TRUSS,
    quote="In the truss, the lower horizontal member (the bottom chord) and the upper horizontal member (the top "
    "chord) carry tension and compression, fulfilling the same function as the flanges of an I-beam.",
)
_EULER = Source(
    cite="Wikipedia, “Euler's critical load”",
    url=_URL_EULER,
    quote="Euler's critical load or Euler's buckling load is the compressive load at which a slender column will "
    "suddenly bend or buckle. It is given by the formula: Pcr = π²EI/(KL)² … The following model applies to columns "
    "simply supported at each end (K=1).",
)
_CIRCLE = Source(
    cite="Wikipedia, “List of second moments of area”",
    url="https://en.wikipedia.org/wiki/List_of_second_moments_of_area",
    quote="A filled circular area of radius r: Ix = Iy = πr⁴/4",
)

#: The page's bridge: 30 m in six panels, 5 m high, 100 kN in the middle.
_START: dict[str, float | str] = {
    "kind": "warren",
    "panels": 6.0,
    "panel_m": 5.0,
    "height_m": 5.0,
    "load_kn": 100.0,
    "spread": "one",
    "at_m": 15.0,
    "rod_mm": 100.0,
    "out": 0.0,
    # The rod the page has chosen.
    "rod": 9.0,
}
_NINE = engine.Bridge(panels=4, at_m=10.0)
#: Equilateral triangles of 5 m, 60 kN in the middle: 30 kN on each support.
_EQUILATERAL = 5.0 * math.sqrt(3) / 2
_SIXTY = engine.Bridge(panels=4, height_m=_EQUILATERAL, load_kn=60.0, at_m=10.0)
#: 600 kN spread along six panels: 100 kN on every inner joint.
_EVEN = {"load_kn": 600.0, "spread": "all", "rod": 13.0}


def _setting(**values: float | str) -> dict[str, float | str]:
    return {**_START, **values}


def _force(b: engine.Bridge, rod: int) -> Callable[[], float]:
    return lambda: engine.figures(b).forces_kn[rod - 1]


CASES: tuple[Case, ...] = (
    Case(
        key="count",
        unit="",
        # 2 · 9 − 3 = 15.
        expected=lambda: 2 * 9 - 3,
        measured=lambda: float(engine.figures(_NINE).rods),
        tolerance=1e-12,
        sources=(_COUNT, _BALANCE, _FAILS),
        setting=_setting(panels=4.0, at_m=10.0),
    ),
    Case(
        key="joint",
        unit="kN",
        # 30 kN / sin 60° = 34.64 kN, pushed: the source's AB upside down. Rod 8 is the left end post.
        expected=lambda: -30 / math.sin(math.pi / 3),
        measured=_force(_SIXTY, 8),
        tolerance=1e-9,
        sources=(_SAMPLE, _JOINTS),
        setting=_setting(panels=4.0, height_m=_EQUILATERAL, load_kn=60.0, at_m=10.0, rod=8.0),
    ),
    Case(
        key="pratt",
        unit="kN",
        # The cut through the second panel: 250 kN up at the support, 100 kN down at the first joint,
        # so 150 kN for the diagonal at 45°: 150·√2 = 212.1 kN, pulled. Rod 13 runs from top to deck.
        expected=lambda: 150 * math.sqrt(2),
        measured=_force(engine.Bridge(kind="pratt", load_kn=600.0, spread="all"), 13),
        tolerance=1e-9,
        sources=(_PRATT, _SECTIONS),
        derived=True,
        setting=_setting(kind="pratt", **_EVEN),
    ),
    Case(
        key="howe",
        unit="kN",
        # The same cut, the diagonal leaning the other way: the same 212.1 kN, pushed.
        expected=lambda: -150 * math.sqrt(2),
        measured=_force(engine.Bridge(kind="howe", load_kn=600.0, spread="all"), 13),
        tolerance=1e-9,
        sources=(_HOWE, _SECTIONS),
        derived=True,
        setting=_setting(kind="howe", **_EVEN),
    ),
    Case(
        key="chord",
        unit="kN",
        # About the loaded joint: 50 kN · 15 m = 750 kN·m, over 5 m of height: 150 kN, pushed.
        expected=lambda: 100 * 30 / 4 / 5,
        measured=lambda: engine.figures(engine.Bridge()).push_kn,
        tolerance=1e-9,
        sources=(_BEAM, _SECTIONS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="euler",
        unit="kN",
        # π² · 200 GPa · π·(0.05 m)⁴/4 / (5 m)² = 387.6 kN in the rod, which bears 1.5 times the load W:
        # W = 258.4 kN.
        expected=lambda: math.pi**2 * 200e6 * (math.pi * 0.05**4 / 4) / 5**2 / 1.5,
        measured=lambda: engine.figures(engine.Bridge()).breaks_kn or 0.0,
        tolerance=1e-9,
        sources=(_EULER, _CIRCLE),
        setting=_setting(),
    ),
)
