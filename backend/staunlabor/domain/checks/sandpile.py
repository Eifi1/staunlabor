"""The heap that gets no steeper, checked: the width of a dry sand heap against the
fixed funnel's rule and the table of angles; the slope of a wet heap against Halsey and
Levine's equation (12) solved by halving, with the page's own depth (derived); the height
a wet wall stands to against Mohr and Coulomb's criterion for a column pressed from above
only (derived); one grain of Dhar's worked example, toppling for toppling; the mean level
of a full grid against the endless grid's 17/8; and the mean number of topplings a grain
sets off against Dhar's balance, solved cell by cell.

The task's references were written from memory. Not read: Bak, Tang and Wiesenfeld's paper
(1987), Dhar's of 1990 and Held et al.'s (1990), which stand behind the publisher's bot
check; the model is taken from Dhar's lectures of 1999. Of Hornbaker et al. (1997) and
Frette et al. (1996) the abstracts were read.

There is no time loop: the page draws the browser port (``simulate/sandpile.ts``), held
to this engine by ``engine-cases.json``. The expected values are worked by hand here,
never by the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sandpile_slope as engine

_URL_REPOSE = "https://en.wikipedia.org/wiki/Angle_of_repose"
_URL_DHAR = "https://arxiv.org/abs/cond-mat/9909009"
_CITE_DHAR = "D. Dhar, “Studying self-organized criticality with exactly solved models” (1999), arXiv:cond-mat/9909009"

_FUNNEL = Source(
    cite="Wikipedia, “Angle of repose”, §Fixed funnel method",
    url=_URL_REPOSE,
    quote="Rather than attempting to measure the angle of the resulting cone directly, the cone height is divided by "
    "half the width of its base; the angle of repose is the inverse tangent of this ratio.",
)
_SAND = Source(
    cite="Wikipedia, “Angle of repose”, §Of various materials (after T. J. Glover, Pocket Ref, 1995)",
    url=_URL_REPOSE,
    quote="Sand (dry) || 34°",
)
_SANDCASTLES = Source(
    cite="T. C. Halsey, A. J. Levine, “How Sandcastles Fall” (1998), arXiv:cond-mat/9801204, eq. (12)",
    url="https://arxiv.org/abs/cond-mat/9801204",
    quote="On the other hand, for a sandpile of fixed depth D, the failure must occur at most at depth D. Thus the "
    "critical angle will be the solution of the equation k = tan θc(D) (1 + sA/(ρgD cos θc(D)))⁻¹, giving an critical "
    "angle θc(D) that decreases monotonically with D. Thus finite humid sandpiles have a depth-dependent critical "
    "angle, unlike dry sandpiles",
)
_WET = Source(
    cite="V. Richefeu, M. S. El Youssoufi, F. Radjaï, “Shear strength properties of wet granular materials” (2006), "
    "arXiv:cond-mat/0604368, §II.C",
    url="https://arxiv.org/abs/cond-mat/0604368",
    quote="It is remarkable that ϕ ≃ 33° is almost independant of w. On the other hand, the Coulomb cohesion increases "
    "nonlinearly with w and saturates to cm ≃ 600 Pa at wm ≃ 0.03",
)
_COULOMB = Source(
    cite="Wikipedia, “Mohr–Coulomb theory”, §Mohr–Coulomb failure criterion",
    url="https://en.wikipedia.org/wiki/Mohr%E2%80%93Coulomb_theory",
    quote="where τm = (σ1 − σ3)/2; σm = (σ1 + σ3)/2 and σ1 is the maximum principal stress and σ3 is the minimum "
    "principal stress. Therefore, the Mohr–Coulomb criterion may also be expressed as τm = σm sin ϕ + c cos ϕ.",
)
_EXAMPLE = Source(
    cite=f"{_CITE_DHAR}, §2",
    url=_URL_DHAR,
    quote="We now add a grain of sand at a randomly selected site: let us say the site on the second row from the top "
    "and the third column from the left. Then it will reach height 5, become unstable and topple … In this "
    "configuration all sites are stable. One speaks in this case of an event of size s = 4, since there were 4 "
    "topplings.",
)
_LEVEL = Source(
    cite="L. Levine, Y. Peres, “The looping constant of Z^d” (2011), arXiv:1106.2226, abstract",
    url="https://arxiv.org/abs/1106.2226",
    quote="(2) The expected density of a uniform recurrent state of the abelian sandpile model on G … In the case of "
    "Z² their respective values are 8, 17/8 and 1/8.",
)
_BALANCE = Source(
    cite=f"{_CITE_DHAR}, §3.6, eqs. (14) to (16)",
    url=_URL_DHAR,
    quote="Let Gij be the expected number of toppling at site j, upon adding a particle at site i in the steady state. "
    "Since in the steady state the expectation value of the number of particles at a site is constant, there must "
    "exist a balance between the average influx of particles from toppling at other sites, and the outflux from "
    "toppling at the site. For the square lattice model, this relation gives Gij1 + Gij2 + Gij3 + Gij4 = 4Gij where "
    "i ≠ j.",
)

#: The page's sand, by hand: 1600 kg/m³ under 9.81 m/s².
_WEIGHT = 1600 * 9.81
_DRY = 34.0
_SIDE = 30


def _wet_slope(repose_deg: float, height_m: float, cohesion_pa: float) -> float:
    """Equation (12) with ``s = c/k`` and ``D = h·cos θ``: ``tan θ`` against ``k·(1 + s/(ρgD·cos θ))``,
    the lowest angle where they meet, found by walking up in hundredths and halving."""
    k = math.tan(math.radians(repose_deg))

    def over(theta: float) -> float:
        c = math.cos(math.radians(theta))
        return math.tan(math.radians(theta)) - k * (1 + cohesion_pa / k / (_WEIGHT * height_m * c * c))

    low = repose_deg
    while over(low + 0.01) < 0:
        low += 0.01
    high = low + 0.01
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if over(middle) < 0 else (low, middle)
    return low


def _mean_by_balance(side: int) -> float:
    """Dhar's balance summed over where the grain falls: ``4·g = 1 + `` the neighbours' ``g`` in every
    cell, naught beyond the edge, solved by over-relaxation; the mean of ``g``."""
    w = side + 2
    g = [0.0] * (w * w)
    inner = [r * w + c for r in range(1, side + 1) for c in range(1, side + 1)]
    pull = 2 / (1 + math.sin(math.pi / (side + 1)))
    for _ in range(40 * side):
        for i in inner:
            g[i] += pull * ((1 + g[i - 1] + g[i + 1] + g[i - w] + g[i + w]) / 4 - g[i])
    return sum(g) / side**2


def _level_of_a_run() -> float:
    grid = engine.Grid(_SIDE, 1987)
    grid.pour(3 * _SIDE**2 + 10_000)
    return grid.level_sum / grid.counted / _SIDE**2


def _example_size() -> float:
    row, column = engine.EXAMPLE_AT
    return float(engine.Grid(4, 0, engine.EXAMPLE).drop(4 * row + column).size)


def _heap(**values: float) -> dict[str, float | str]:
    """The page on its heap: half a metre of dry sand, and what the case changes."""
    return {"view": "heap", "repose_deg": _DRY, "height_m": 0.5, "cohesion_pa": 0.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="funnel",
        unit="m",
        # 2 · 1 m / tan 34° = 2/0.6745 = 2.965 m.
        expected=lambda: 2 * 1.0 / math.tan(math.radians(34)),
        measured=lambda: engine.figures(engine.Heap(_DRY, 1.0)).width_m or 0.0,
        # The same quotient by another hand: rounding only.
        tolerance=1e-12,
        sources=(_FUNNEL, _SAND),
        setting=_heap(height_m=1.0),
    ),
    Case(
        key="wet",
        unit="°",
        # 33°, 600 Pa, half a metre: 37.6°.
        expected=lambda: _wet_slope(33.0, 0.5, 600.0),
        measured=lambda: engine.slope_deg(engine.Heap(33.0, 0.5, 600.0)),
        # Sixty halvings of a hundredth of a degree against a square root: rounding only.
        tolerance=1e-10,
        sources=(_SANDCASTLES, _WET),
        derived=True,
        setting=_heap(repose_deg=33.0, cohesion_pa=600.0),
    ),
    Case(
        key="upright",
        unit="m",
        # σ1·(1 − sin 33°) = 2·600·cos 33° at the foot, σ1 = 1600·9.81·h: h = 0.1408 m.
        expected=lambda: 2 * 600 * math.cos(math.radians(33)) / (1 - math.sin(math.radians(33))) / _WEIGHT,
        measured=lambda: engine.upright_m(engine.Heap(33.0, 0.14, 600.0)),
        tolerance=1e-12,
        sources=(_COULOMB, _WET),
        derived=True,
        setting=_heap(repose_deg=33.0, cohesion_pa=600.0, height_m=0.14),
    ),
    Case(
        key="example",
        unit="",
        expected=lambda: 4.0,
        measured=_example_size,
        # A count.
        tolerance=0.0,
        sources=(_EXAMPLE,),
        setting={"view": "grid", "side": 4.0, "example": 1.0},
    ),
    Case(
        key="level",
        unit="",
        expected=lambda: 17 / 8,
        measured=_level_of_a_run,
        # The edge of 30 cells, where grains get lost, stands lower: 2 % here, and 10,000 grains scatter.
        tolerance=0.03,
        sources=(_LEVEL,),
        setting={"view": "grid", "side": float(_SIDE), "grains": 12_700.0},
    ),
    Case(
        key="mean",
        unit="",
        # The balance in all 900 cells: 35.94 topplings a grain.
        expected=lambda: _mean_by_balance(_SIDE),
        measured=lambda: engine.mean_topplings(_SIDE),
        # A sum of waves against a relaxation run till it moves no more: rounding only.
        tolerance=1e-10,
        sources=(_BALANCE,),
        setting={"view": "grid", "side": float(_SIDE), "grains": 12_700.0},
    ),
)
