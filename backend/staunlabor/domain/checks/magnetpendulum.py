"""The magnetic pendulum, checked: against Motter, Gruiz, Károlyi and Tél (2013), whose equations
and numbers the page takes, how long a ball needs to come to rest from one start of their
Fig. 4(a) and which magnet it finds there, that there are three places to end and no
fourth, and how fast the last energy goes; and, derived from their equations, where the ball
rests and where it can balance between two magnets.

Fig. 4(a) is read off by eye: 94 units of time at y₀ = −4.0, in the middle of the broad band of
the magnet on the x axis (red in their Fig. 1(b), whose picture shows its white dot at the right).
The paper has no units; the page's unit of time, 0.226 s, follows from a pendulum of 2 m.

There is no time loop of the page's own: it draws the browser port (``simulate/magnetpendulum.ts``),
held to this engine by ``simulate/cases``. The two derived cases solve the paper's force along the
line through a magnet by Newton's method, written here again; the engine halves an interval and
then lets the ball run.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import magnet_pendulum as engine

_CITE = (
    "A. E. Motter, M. Gruiz, G. Károlyi, T. Tél, “Doubly Transient Chaos: The Generic Form of Chaos in Autonomous "
    "Dissipative Systems”, Physical Review Letters 111, 194101 (2013), arXiv:1310.4209"
)
_URL = "https://arxiv.org/abs/1310.4209"


def _paper(where: str, quote: str) -> Source:
    return Source(cite=f"{_CITE}, {where}", url=_URL, quote=quote)


_MODEL = _paper(
    "Eqs. (2)–(3)",
    "ẍ = −ω0² x − αẋ + Σ (x̃i − x)/Di(x̃i, ỹi)³, ÿ = −ω0² y − αẏ + Σ (ỹi − y)/Di(x̃i, ỹi)³ … Di(x̃i, ỹi) = "
    "√((x̃i − x)² + (ỹi − y)² + d²) and d are the distances from the pendulum bob to the ith magnet and to the magnets’ "
    "plane, respectively. The coordinates of the magnets are (x̃1, ỹ1) = (1/√3, 0), (x̃2, ỹ2) = (−1/(2√3), −1/2), and "
    "(x̃3, ỹ3) = (−1/(2√3), 1/2). In our simulations we set ω0 = 0.5, α = 0.2, and d = 0.3",
)
_THREE = _paper(
    "p. 2",
    "The magnetic pendulum then has three stable fixed points that serve as attractors for the long-time dynamics, as "
    "anticipated above and shown in Fig. 1(b) for the bob released from positions (x0, y0) with zero initial velocity.",
)
_DECAY = _paper(
    "p. 2",
    "This average dissipation rate is close to the damping coefficient α in Eqs. (2)-(3), and for long enough times we "
    "indeed find κE → α, as expected for 2D pendulum oscillations around a stable equilibrium.",
)
_SETTLING = _paper(
    "Fig. 4(a)",
    "Settling time as a function of the initial y coordinate for trajectories initiated with zero velocity on the line "
    "x = −1 to reach a phase-space distance 10⁻⁴ from any of the attractors. The top bar indicates the corresponding "
    "basins of attraction, as color-coded in Fig. 1.",
)
_UNSTABLE = _paper(
    "p. 2",
    "it has in fact only a handful of unstable periodic orbits and all of them are fixed points. These include the fixed "
    "point at the origin, three along the symmetry axis connecting the attractors to the origin",
)

#: The paper's numbers, written out again: ω₀, α, d and the magnets' places.
_OMEGA, _ALPHA, _D = 0.5, 0.2, 0.3
_A = 1 / math.sqrt(3)
#: The page's lengths: 10 cm between the magnets, 2 m of string, g; and so its unit of time, s.
_CM = 10.0
_TAU = _OMEGA * math.sqrt(2.0 / 9.81)
#: How many starts the three places are counted from.
_MANY = 60


def _force(x: float) -> float:
    """The paper's force along the x axis on a ball at rest there: B and C pull alike."""
    alone = (_A - x) / ((_A - x) ** 2 + _D**2) ** 1.5
    pair = 2 * (-_A / 2 - x) / ((_A / 2 + x) ** 2 + 0.25 + _D**2) ** 1.5
    return -(_OMEGA**2) * x + alone + pair


def _naught(x: float) -> float:
    """Newton's method from ``x``, the slope by differences."""
    for _ in range(30):
        slope = (_force(x + 1e-6) - _force(x - 1e-6)) / 2e-6
        x -= _force(x) / slope
    return x


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {"x_cm": 12.0, "y_cm": 5.6, "damping": 0.2, "height_cm": 3.0, "nudge_mm": 1.0}
    out.update(values)
    return out


def _shown(**values: float) -> engine.Figures:
    s = engine.Setup(**values)
    return engine.figures(s, engine.run(s))


def _places() -> float:
    """How many different ends the first starts of the page's square have; one between the magnets would be a fourth."""
    ends = set()
    for i in range(1, _MANY + 1):
        x, y = (4 * (i * step % 1) - 2 for step in engine.SPREAD)
        ends.add(engine.winner(x, y, _ALPHA, _D))
    return float(len(ends))


def _number(value: float | None) -> float:
    return math.nan if value is None else float(value)


_FAR = {"x_cm": -10.0, "y_cm": -40.0}

CASES: tuple[Case, ...] = (
    Case(
        key="settle",
        unit="s",
        # 94 units of 0.22576 s: 21.2 s.
        expected=lambda: 94 * _TAU,
        measured=lambda: _number(_shown(**_FAR).settled_s),
        # Read off a figure whose axis goes from 85 to 100: half a unit either way, and as much for the line's width.
        tolerance=0.01,
        sources=(_SETTLING, _MODEL),
        setting=_setting(**_FAR),
    ),
    Case(
        key="band",
        unit="",
        # The bar above Fig. 4(a) is red there: the paper's first magnet, on the x axis, the page's A.
        expected=lambda: 1.0,
        measured=lambda: _number(_shown(**_FAR).winner) + 1,
        # A count.
        tolerance=0.0,
        sources=(_SETTLING, _MODEL),
        setting=_setting(**_FAR),
    ),
    Case(
        key="three",
        unit="",
        expected=lambda: 3.0,
        measured=_places,
        # A count.
        tolerance=0.0,
        sources=(_THREE,),
        setting=_setting(),
    ),
    Case(
        key="half",
        unit="s",
        # E falls as e^(−αt): ln 2/0.2 = 3.466 units, 0.782 s.
        expected=lambda: math.log(2) / _ALPHA * _TAU,
        measured=lambda: _number(_shown().half_s),
        # The energy falls in small waves, as the speed comes and goes; over eleven seconds they shift this by under a thousandth.
        tolerance=0.001,
        sources=(_DECAY,),
        setting=_setting(),
    ),
    Case(
        key="rest",
        unit="cm",
        # The force along the axis is naught at 0.52824 of the magnets' distance: 5.282 cm, the magnet is at 5.774.
        expected=lambda: _CM * _naught(0.55),
        measured=lambda: _shown().rest_cm,
        # The run ends within a ten-thousandth of a unit, 0.001 cm, of the place: 1.9e-4 of 5.28 cm.
        tolerance=2e-4,
        sources=(_MODEL,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="balance",
        unit="cm",
        # The force is naught a second time at −0.0770: 0.770 cm from the middle, between B and C.
        expected=lambda: -_CM * _naught(-0.1),
        measured=lambda: _shown(x_cm=-10.0, y_cm=0.0).rest_cm,
        # The run ends when speed and pull are under a hundred-millionth.
        tolerance=1e-6,
        sources=(_MODEL, _UNSTABLE),
        derived=True,
        setting=_setting(x_cm=-10.0, y_cm=0.0),
    ),
)
