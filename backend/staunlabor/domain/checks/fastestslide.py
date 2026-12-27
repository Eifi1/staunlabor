"""The slide drawn by hand, checked: the fastest track's time where it ends level (Huygens: π/2 times the fall through the
wheel's diameter), its place half-way through that time and its length; Galileo's quarter circle, whose exact time the pendulum's
formula gives, against five corners laid on it; the straight slide by the mean of its two speeds (derived); and Bernoulli's law
as the price of a way across, which is nearly even on a slide laid on the fastest track (derived).

The task's reference, Wikipedia's "Brachistochrone curve", holds. Galileo's sentence was read in Crew and de Salvio's
translation at the University of Virginia; Wikipedia's wording of it differs slightly.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import drawn_slide as engine
from staunlabor.domain.experiments.constants import G

_BRACHISTOCHRONE = "https://en.wikipedia.org/wiki/Brachistochrone_curve"
_CYCLOID = Source(
    cite="Wikipedia, “Brachistochrone curve”, §Indirect method",
    url=_BRACHISTOCHRONE,
    quote="x = r(φ − sin φ), y = r(1 − cos φ), where φ is a real parameter, corresponding to the angle through which the rolling "
    "circle has rotated. … In the brachistochrone problem, the motion of the body is given by the time evolution of the "
    "parameter: φ(t) = ωt, ω = √(g/r)",
)
_ENERGY = Source(
    cite="Wikipedia, “Brachistochrone curve”, §Indirect method",
    url=_BRACHISTOCHRONE,
    quote="By the conservation of energy, the instantaneous speed of a body v after falling a height y in a uniform "
    "gravitational field is given by: v = √(2gy). The speed of motion of the body along an arbitrary curve does not depend on "
    "the horizontal displacement.",
)
_SNELL = Source(
    cite="Wikipedia, “Brachistochrone curve”, §Indirect method",
    url=_BRACHISTOCHRONE,
    quote="Bernoulli noted that Snell's law of refraction gives a constant of the motion for a beam of light in a medium of "
    "variable density: sin θ/v = (1/v)(dx/ds) = 1/v_m, where v_m is the constant and θ represents the angle of the trajectory "
    "with respect to the vertical. … v_m = √(2gD).",
)
_HUYGENS = Source(
    cite="Wikipedia, “Tautochrone curve”, §The tautochrone problem",
    url="https://en.wikipedia.org/wiki/Tautochrone_curve",
    quote="Huygens also proved that the time of descent is equal to the time a body takes to fall vertically the same distance as "
    "diameter of the circle that generates the cycloid, multiplied by π/2. In modern terms, this means that the time of descent "
    "is π√(r/g)",
)
_GALILEO = Source(
    cite="Galileo Galilei, Dialogues Concerning Two New Sciences (1638), Third Day, scholium after Proposition XXXVI, "
    "transl. H. Crew, A. de Salvio",
    url="https://galileoandeinstein.phys.virginia.edu/tns_draft/tns_160to243.html",
    quote="From the preceding it is possible to infer that the path of quickest descent [lationem omnium velocissimam] from one "
    "point to another is not the shortest path, namely, a straight line, but the arc of a circle.",
)
_PENDULUM = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Arbitrary-amplitude period",
    url="https://en.wikipedia.org/wiki/Pendulum_(mechanics)",
    quote="For amplitudes beyond the small angle approximation, one can compute the exact period … T = 2T₀/π · K(k), where "
    "k = sin(θ₀/2)",
)
_ARCH = Source(
    cite="Wikipedia, “Cycloid”, §Arc length",
    url="https://en.wikipedia.org/wiki/Cycloid",
    quote="The arc length S of one arch is given by … 8r",
)
_MEAN = Source(
    cite="Wikipedia, “Equations of motion”, §Constant translational acceleration in a straight line",
    url="https://en.wikipedia.org/wiki/Equations_of_motion",
    quote="the average velocity multiplied by time is the distance traveled while increasing the velocity from v₀ to v",
)

#: The run on which the fastest track arrives level: half a turn of a wheel 1 m across.
_HALF_TURN = math.pi / 2


def _laid(run_m: float) -> engine.Slide:
    a, b, c, d, e = engine.best_depths(run_m)
    return engine.Slide(run_m, (a, b, c, d, e))


def _on_the_arc_s() -> float:
    a, b, c, d, e = engine.arc_depths(1.0)
    return engine.figures(engine.Slide(1.0, (a, b, c, d, e))).time_s


def _quarter_s() -> float:
    """A quarter of a 1 m pendulum's period let go level: K(sin 45°)·√(l/g), K by the arithmetic-geometric mean."""
    a, b = 1.0, math.cos(math.pi / 4)
    for _ in range(8):
        a, b = (a + b) / 2, math.sqrt(a * b)
    return math.pi / (2 * a) * math.sqrt(1 / G)


CASES: tuple[Case, ...] = (
    Case(
        key="level",
        unit="s",
        # The fall through 1 m, 0.4516 s, times π/2: 0.7094 s.
        expected=lambda: math.pi / 2 * math.sqrt(2 * 1.0 / G),
        measured=lambda: engine.figures(engine.Slide(run_m=_HALF_TURN)).best_s,
        # The wheel's turn found by halving: rounding only.
        tolerance=1e-9,
        sources=(_HUYGENS, _CYCLOID),
        setting={"run_m": _HALF_TURN, "shape": "best"},
    ),
    Case(
        key="midway",
        unit="m",
        # A quarter turn of a wheel of 0.5 m radius: 0.5·(π/2 − 1) = 0.2854 m along.
        expected=lambda: 0.5 * (math.pi / 2 - 1),
        measured=lambda: engine.best_place(_HALF_TURN, math.pi / 2 * math.sqrt(0.5 / G)).x_m,
        tolerance=1e-9,
        sources=(_CYCLOID,),
        setting={"run_m": _HALF_TURN, "shape": "best"},
    ),
    Case(
        key="way",
        unit="m",
        # Half an arch of a wheel of 0.5 m radius: 4·0.5 = 2 m.
        expected=lambda: 8 * 0.5 / 2,
        measured=lambda: engine.figures(engine.Slide(run_m=_HALF_TURN)).best_m,
        tolerance=1e-9,
        sources=(_ARCH, _CYCLOID),
        setting={"run_m": _HALF_TURN, "shape": "best"},
    ),
    Case(
        key="galileo",
        unit="s",
        # 1.8541·√(1 m/g) = 0.5921 s on the round quarter; 0.5927 s over five corners laid on it.
        expected=_quarter_s,
        measured=_on_the_arc_s,
        # Five corners are not a circle: a tenth of a percent slower, as Galileo expects of a polygon.
        tolerance=5e-3,
        sources=(_GALILEO, _PENDULUM),
        setting={"run_m": 1.0, "shape": "arc"},
    ),
    Case(
        key="straight",
        unit="s",
        # √10 m at a mean of 2.214 m/s: 1.4281 s.
        expected=lambda: math.sqrt(10) / (math.sqrt(2 * G * 1.0) / 2),
        measured=lambda: engine.figures(engine.Slide()).time_s,
        # Six pieces against one: rounding only.
        tolerance=1e-9,
        sources=(_ENERGY, _MEAN),
        derived=True,
        setting={"run_m": 3.0, "shape": "line"},
    ),
    Case(
        key="price",
        unit="ms/cm",
        # The fastest track goes 1.239 m deep, there it runs at 4.930 m/s: 10/4.930 = 2.028 ms for a centimetre.
        expected=lambda: 10 / math.sqrt(2 * G * engine.figures(engine.Slide()).best_deepest_m),
        measured=lambda: engine.figures(_laid(3.0)).prices[3],
        # A straight piece cuts the bend's corner: 0.6 % dearer than the bend itself.
        tolerance=0.02,
        sources=(_SNELL, _ENERGY),
        derived=True,
        setting={"run_m": 3.0, "shape": "best"},
    ),
)
