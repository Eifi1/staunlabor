"""The egg under load, checked: the pull in the shell pushed from within and pressed from outside against F. Liu and others' finite elements,
the place of the crack and the breaking force against their eggs, the dent against Reissner's stiffness, and the pull at the load worked out
a second way.

What is measured is the engine's :func:`figures`, the numbers the page shows. The eggs' sizes are not all in the paper, so the first four are
held only as closely as a ball of the page's radius and a spot of the page's width can be expected to come.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import egg_shell_load as engine

_LIU = "F. Liu, X. Jiang, Z. Chen, L. Wang, Acta Biomaterialia 178 (2024) 233-243"
_LIU_URL = "https://doi.org/10.1016/j.actbio.2024.02.036"

_INSIDE = Source(
    cite=f"{_LIU}, 3.1",
    url=_LIU_URL,
    quote="However, the highest maximum principal stress on the outer surface of the eggshell at ϕ = 90° is 25.2 MPa, which is greater "
    "than the eggshell’s tensile strength of 19.9 MPa (Table S3), indicating all cracks initiate at this point",
)
_OUTSIDE = Source(
    cite=f"{_LIU}, figure 3",
    url=_LIU_URL,
    quote="The simulated maximum principal stress at ϕ = 79° reaches the highest value of 17.3 MPa, which is slightly lower than the "
    "tensile strength.",
)
_RING = Source(
    cite=f"{_LIU}, figure 3",
    url=_LIU_URL,
    quote="A radial crack initiates at ϕ = ∼75° and propagates to ϕ = ∼55° on the eggshell.",
)
_FORCES = Source(
    cite=f"{_LIU}, 2",
    url=_LIU_URL,
    quote="indicating a nearly 20 times larger force needed to break the eggshell from the outside (49.0 N) as compared to the force from "
    "the inside (2.6 N).",
)
_MATERIAL = Source(
    cite=f"{_LIU}, 2.1",
    url=_LIU_URL,
    quote="leading to an elastic modulus of 30.0 ± 4.6 GPa (Table S2) and a strength of 19.9 ± 2.5 MPa (Table S3) of the eggshell material",
)
_STIFFNESS = Source(
    cite="W. Sun, J. Paulose, Indentation responses of pressurized ellipsoidal and cylindrical elastic shells, eq. (3.4)",
    url="https://arxiv.org/abs/2103.06307",
    quote="Taking the inverse then gives the zero-pressure stiffness k_{p=0} = 8√κY √K.",
)

_PECKED = engine.Egg(way="peck", force_n=2.6)
_PRESSED = engine.Egg(way="press", force_n=49.0)
#: The narrowest spot, next to a point.
_POINT = engine.Egg(way="press", spot_mm=0.5, force_n=49.0)
_WIDE = engine.Egg(way="peck", spot_mm=3.0, force_n=10.0)


def _setting(egg: engine.Egg) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {
        "way": egg.way,
        "thickness_mm": egg.thickness_mm,
        "radius_mm": egg.radius_mm,
        "spot_mm": egg.spot_mm,
        "force_n": egg.force_n,
    }


def _dent() -> float:
    """F/k, k = 8·√(κ·Y)/R, by hand: 49 N, 18 mm, 0.38 mm, 30 000 MPa and 0.3."""
    bending, stretching = 30_000.0 * 0.38**3 / (12 * (1 - 0.3**2)), 30_000.0 * 0.38
    return 49.0 * 18.0 / (8 * math.sqrt(bending * stretching))


def _by_waves() -> float:
    """The outer face's pull right over a load from within, the load taken apart into waves of every length instead of Kelvin's
    functions: Simpson's rule up to 150 waves' numbers, J₁ by its own integral."""
    t, nu, long = 0.38, 0.3, math.sqrt(18.0 * 0.38) / (12 * (1 - 0.3**2)) ** 0.25
    m = 1.5 / long
    turns = [math.pi * (i + 0.5) / 128 for i in range(128)]

    def share(k: float) -> float:
        if k == 0:
            return 0.0
        bessel = sum(math.cos(a - k * m * math.sin(a)) for a in turns) / 128
        return 2 * bessel / m * (3 * (1 + nu) * k**2 + math.sqrt(3 * (1 - nu**2))) / (1 + k**4)

    steps, step = 3000, 0.05
    total = sum((1 if i in (0, steps) else 4 if i % 2 else 2) * share(i * step) for i in range(steps + 1)) * step / 3
    return 10.0 / (2 * math.pi * t**2) * total


CASES: tuple[Case, ...] = (
    Case(
        key="inside",
        unit="MPa",
        expected=lambda: 25.2,
        measured=lambda: engine.figures(_PECKED).outer_mpa,
        # How wide their needle touched is not given; the page's spot is 1 mm.
        tolerance=0.15,
        sources=(_INSIDE, _FORCES),
        setting=_setting(_PECKED),
    ),
    Case(
        key="outside",
        unit="MPa",
        expected=lambda: 17.3,
        measured=lambda: engine.figures(_PRESSED).outer_mpa,
        # An egg's end against a ball, a thin shell's theory against a thick one's finite elements.
        tolerance=0.15,
        sources=(_OUTSIDE,),
        setting=_setting(_PRESSED),
    ),
    Case(
        key="ring",
        unit="°",
        # From the tip, 90°, to where the crack was seen to begin, about 75°.
        expected=lambda: 15.0,
        measured=lambda: math.degrees(engine.figures(_PRESSED).ring_mm / _PRESSED.radius_mm),
        tolerance=0.2,
        sources=(_RING,),
        setting=_setting(_PRESSED),
    ),
    Case(
        key="breaks",
        unit="N",
        expected=lambda: 49.0,
        measured=lambda: engine.figures(_PRESSED).break_n,
        # The strength alone is known to 13 %, and the model's ring is pulled 12 % less than the finite elements'.
        tolerance=0.35,
        sources=(_FORCES, _MATERIAL),
        setting=_setting(_PRESSED),
    ),
    Case(
        key="dent",
        unit="mm",
        expected=_dent,
        measured=lambda: engine.figures(_POINT).dent_mm,
        # The formula is for a point, the page's narrowest spot is 0.5 mm.
        tolerance=0.02,
        sources=(_STIFFNESS, _MATERIAL),
        setting=_setting(_POINT),
    ),
    Case(
        key="waves",
        unit="MPa",
        expected=_by_waves,
        measured=lambda: engine.figures(_WIDE).outer_mpa,
        # The waves beyond the last one counted.
        tolerance=1e-5,
        sources=(_STIFFNESS, _MATERIAL),
        derived=True,
        setting=_setting(_WIDE),
    ),
)
