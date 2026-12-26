"""The peg and the shallow line (the page ``tentpeg``): the wind pushes a tent, one line and its peg hold against it.

**The line.** A line only pulls along itself. Of its pull ``T`` only the level part ``T·cos β`` (OpenStax, "College Physics 2e",
§3.3) works against the wind's push ``H``, so ``T = H/cos β`` with ``β`` the line's slope against the ground, and the peg is
lifted with ``H·tan β``. The steeper the line, the harder it pulls: the row this page was planned from had it the other way
round, which is true of a line that carries a weight (``clothesline``), not of one that holds against the wind.

**The peg.** Leaning by ``α``, its head away from the tent, it stands at ``ψ = β − α`` off square to the line: ``T·sin ψ`` draws it
out along itself, ``T·cos ψ`` presses it sideways through the ground. The two take very different forces. Ryan Jordan
("How Do Tent Stakes Interact With Soils to Create Holding Power?", Backpacking Light) measured them on upright pegs of 9 and 6
inches in loamy and in sandy ground, the mean of six pulls each, with a standard error of 15 to 25 per cent: ``GRIPS_LBF``.

**Both at once.** For piles pulled askew Meyerhof's approximation is ``(along/A)ⁿ + (across/B)ⁿ = 1`` with ``n = 2`` (Johnson,
PhD thesis, James Cook University 2005, §6.2; it was made for piles pressed into sand, so using it for a pulled peg is a step of
this page). It meets Jordan's four pulls at 45 degrees, which it was not fitted to, to between 2 and 14 per cent.

**The lean.** A leaning peg reaches less deep, by ``cos α``. The page takes ground that gets firmer in proportion to the depth,
so all it can hold shrinks by ``cos α`` too (assumed). That gives

    P = cos α / √((sin ψ/A)² + (cos ψ/B)²),

and a best lean in closed form (:func:`best_lean_deg`). Leaning further than square to the line, the pull presses the peg into the
ground; that is counted as if all of it went sideways, no gain.

**Where measurements disagree.** The pocket guide of the Industrial Fabrics Association International (2006) gives steel stakes
0.9 m long the same hold from 0 to 15 degrees of lean and 0.77 of it at 30, pulled at 45; the model has them hold more there.
``MEASURED_LEAN`` is drawn beside the model's curve, and the page says that it does not settle the lean.

**What it leaves out.** Gusts and shaking, that tug a peg loose bit by bit; the line's stretch and its pull before the wind; a line
tied above the ground, which levers; pegs that bend; wet ground; other shapes of peg; the other lines of the tent.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The pound-force, N.
LBF_N = 0.45359237 * 9.80665

#: What it takes to draw the upright peg out along itself, and to lever it out sideways, pounds-force (Jordan's table 1).
GRIPS_LBF: dict[str, tuple[float, float]] = {
    "loam_long": (12.2, 54.7),
    "loam_short": (5.5, 18.7),
    "sand_long": (8.4, 24.2),
    "sand_short": (3.0, 7.1),
}
#: The guide's correction for the lean, degrees and share of the upright stake's hold, the line at 45 degrees.
MEASURED_LEAN = ((0.0, 1.0), (15.0, 1.0), (30.0, 0.77))

#: The bounds: the wind's push on this line, N, the line's slope and the peg's lean, degrees.
WIND_N = (0.0, 300.0)
LINE_DEG = (15.0, 70.0)
LEAN_DEG = (-20.0, 70.0)


@dataclass(frozen=True)
class Pitch:
    #: H, N; β and α, degrees; which peg in which ground.
    wind_n: float = 40.0
    line_deg: float = 45.0
    lean_deg: float = 0.0
    peg: str = "loam_long"

    def __post_init__(self) -> None:
        if not WIND_N[0] <= self.wind_n <= WIND_N[1]:
            raise ValueError("the wind pushes with 0 to 300 N")
        if not LINE_DEG[0] <= self.line_deg <= LINE_DEG[1]:
            raise ValueError("the line slopes by 15 to 70 degrees")
        if not LEAN_DEG[0] <= self.lean_deg <= LEAN_DEG[1]:
            raise ValueError("the peg leans by -20 to 70 degrees")
        if self.peg not in GRIPS_LBF:
            raise ValueError("the peg is a long or a short one in loam or in sand")


def pull_n(wind_n: float, line_deg: float) -> float:
    """``T = H/cos β``: how hard the line pulls when it holds against the wind's push."""
    return wind_n / math.cos(math.radians(line_deg))


def hold_n(peg: str, line_deg: float, lean_deg: float) -> float:
    """``P``: the pull at which the peg gives way, N."""
    along, across = (LBF_N * pounds for pounds in GRIPS_LBF[peg])
    # Leaning past square, the pull presses the peg in: counted as going sideways, all of it.
    off = math.radians(max(0.0, line_deg - lean_deg))
    return math.cos(math.radians(lean_deg)) / math.hypot(math.sin(off) / along, math.cos(off) / across)


def best_lean_deg(peg: str, line_deg: float) -> float:
    """The lean at which the model's peg holds most: ``1/P²`` is a parabola in ``tan α``, and this is its lowest point."""
    along, across = GRIPS_LBF[peg]
    a, b = 1 / along**2, 1 / across**2
    s, c = math.sin(math.radians(line_deg)), math.cos(math.radians(line_deg))
    return math.degrees(math.atan((a - b) * s * c / (a * c * c + b * s * s)))


@dataclass(frozen=True)
class TentpegFigures:
    #: T, and the part of it that lifts.
    pull_n: float
    lift_n: float
    #: How far from the pole the peg stands for each metre of the pole's height, m.
    reach_m: float
    #: The pull's two parts at the peg: along it (below naught: into the ground) and across it.
    along_n: float
    across_n: float
    #: P, whether that is enough, and the wind's push at which it no longer is.
    hold_n: float
    holds: bool
    most_wind_n: float
    #: The lean at which the model has this peg hold most against this line.
    best_lean_deg: float


def figures(pitch: Pitch) -> TentpegFigures:
    """The page's numbers for one line and its peg."""
    beta, off = math.radians(pitch.line_deg), math.radians(pitch.line_deg - pitch.lean_deg)
    pull = pull_n(pitch.wind_n, pitch.line_deg)
    hold = hold_n(pitch.peg, pitch.line_deg, pitch.lean_deg)
    return TentpegFigures(
        pull_n=pull,
        lift_n=pitch.wind_n * math.tan(beta),
        reach_m=1 / math.tan(beta),
        along_n=pull * math.sin(off),
        across_n=pull * math.cos(off),
        hold_n=hold,
        holds=pull <= hold,
        most_wind_n=hold * math.cos(beta),
        best_lean_deg=best_lean_deg(pitch.peg, pitch.line_deg),
    )
