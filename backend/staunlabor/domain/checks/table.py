"""The table that stops wobbling, checked: the page's square table on its
terrace against Baritompa, Löwen, Polster and Ross's end position (the start
pushed down by its hover, about a quarter turn on); the first turn at which
all four stand against the intermediate value theorem; the tiles of their
figure 1, on which it never stands (the hover the step, derived); a tilted
plane, on which it stands at every turn (derived from their horizontal one);
a hump right under the middle, on which it stands level at every turn, as
their "Balance Everywhere" says; and the page's steepest ground against their
arctan(1/√2), Martin's 35.26° and the cube's tripod.

The task's references were written from memory: Baritompa et al. is
*Math. Intelligencer* 29(2), 49 (2007), read as the arXiv preprint of 2005;
Martin's paper is in *Physics Letters A* 360, 495 (2007), not the
Intelligencer, read as the arXiv version of 2006. Gardner's columns of 1973
and Fenn's paper (1970) were not read; Devlin's column of 2007, which tells
Gardner's argument, was read from the Internet Archive.

There is no time loop: the page draws the browser port
(``simulate/table.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`hover`, :func:`stance` and
:func:`next_standing_deg`, the numbers the page shows. The expected values are
the sources' statements worked by hand, never the engine's construction.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wobbly_table as engine

_URL_BARITOMPA = "https://arxiv.org/abs/math/0511490"
_CITE_BARITOMPA = (
    "B. Baritompa, R. Löwen, B. Polster, M. Ross, “Mathematical Table Turning Revisited”, arXiv:math/0511490 "
)
_CITE_BARITOMPA += "(2005; Math. Intelligencer 29(2), 49, 2007)"
_URL_MARTIN = "https://arxiv.org/abs/math-ph/0510065"
_CITE_MARTIN = "A. Martin, “On the stability of four-legged tables”, arXiv:math-ph/0510065v6 (2006; Phys. Lett. A 360, "
_CITE_MARTIN += "495, 2007)"
_URL_DEVLIN = "https://web.archive.org/web/20140228044921/http://www.maa.org/external_archive/devlin/devlin_02_07.html"
_CITE_DEVLIN = "K. Devlin, “How to stabilize a wobbly table”, Devlin's Angle, MAA, February 2007"
_URL_IVT = "https://en.wikipedia.org/wiki/Intermediate_value_theorem"

_END_POSITION = Source(
    cite=f"{_CITE_BARITOMPA}, §3, “Balancing a Square Table by Turning”, p. 4",
    url=_URL_BARITOMPA,
    quote="Consider a wobbling square table. We wobble the table until two opposite vertices of the associated "
    "mathematical table are on the ground, and the other two vertices are the same vertical distance above the "
    "ground; see the left diagram in Figure 2. Let’s call this position of the table its initial position. By "
    "pushing down on the table, we can make the hovering vertices touch the ground and, in doing so, we have shoved "
    "the “touching” vertices that same vertical distance into the ground. We call this new position of the table "
    "its end position",
)
_QUARTER = Source(
    cite=f"{_CITE_BARITOMPA}, §3, pp. 4–5",
    url=_URL_BARITOMPA,
    quote="Note that an essential ingredient of the argument is the simple fact that a quarter-turn around its "
    "centre takes a square into itself—to move the table from the initial position to the end position takes "
    "roughly a quarter-turn around the z-axis.",
)
_TURNING = Source(
    cite=f"{_CITE_BARITOMPA}, §3, “Balancing a Square Table by Turning”, p. 4",
    url=_URL_BARITOMPA,
    quote="So, we started out with two vertices hovering above the ground, and we finished with the same vertices "
    "shoved below the ground. Furthermore, the vertical distance of the hovering vertices depends continuously on "
    "the rotation angle. Hence, by the Intermediate Value Theorem, somewhere during the rotation these vertices "
    "are also touching the ground: that is, the table has been balanced locally.",
)
_BOLZANO = Source(
    cite="Wikipedia, “Intermediate value theorem”, introduction",
    url=_URL_IVT,
    quote="The corollary Bolzano's theorem states that if a continuous function has values of opposite sign inside "
    "an interval, then it has a root in that interval. … The theorem also underpins the explanation of why rotating "
    "a wobbly table will bring it to stability (subject to certain easily met constraints).",
)
_CLIFF = Source(
    cite=f"{_CITE_BARITOMPA}, §2 and Figure 1, p. 2",
    url=_URL_BARITOMPA,
    quote="So, the ground consists of four quadrants, two at height 1 and two at height 2; see Figure 1. It is not "
    "hard to see that a square mathematical table cannot be balanced locally on such a clifflike piece of ground.",
)
_TILED = Source(
    cite=f"{_CITE_BARITOMPA}, §5, “Short Legs and Tiled Floors”, p. 15",
    url=_URL_BARITOMPA,
    quote="Considering our example of a discontinuous ground at the beginning of this article, it should be clear "
    "that a wobbling table on a tiled floor may also defy our table turning efforts.",
)
_STEPS = Source(
    cite=_CITE_DEVLIN,
    url=_URL_DEVLIN,
    quote="Also, the floor can be bumpy but has to be free of steps - if the table is on a staircase, as you often "
    "find in outdoor cafes in Tuscan hill towns like San Gimignano, the math doesn't work.",
)
_EVERYWHERE = Source(
    cite=f"{_CITE_BARITOMPA}, §4, “Balance Everywhere”, pp. 14–15",
    url=_URL_BARITOMPA,
    quote="Imagine a square table with diameter of length 2 suspended horizontally high above some ground, with its "
    "center on the z-axis. Rotate it a certain angle about the z-axis, release it, and let it drop to the ground. It "
    "is easy to identify continuous grounds such that all four leg of the table will hit the ground simultaneously, "
    "no matter what release angle you choose. Of course, any horizontal plane will do, and so will any ground that "
    "contains a vertical translate of the unit circle.",
)
_LIMIT = Source(
    cite=f"{_CITE_BARITOMPA}, abstract",
    url=_URL_BARITOMPA,
    quote="We prove that if the ground does not rise by more than arctan 1/√2 ≈ 35.26° between any two of its points, "
    "and if the legs of the table are at least half as long as its diagonals, then the table can be balanced "
    "anywhere on the ground, without any part of it digging into the ground, by turning the table on the spot.",
)
_TRIPOD = Source(
    cite=f"{_CITE_BARITOMPA}, §3, proof of Theorem 2, p. 8",
    url=_URL_BARITOMPA,
    quote="To do this, consider the tripod formed from three edges of a cube tilted to have vertical diagonal shown "
    "in the left diagram in Figure 3. These edges are mutually orthogonal, and one easily calculates that the slopes "
    "of all three edges are 1/√2.",
)
_MARTIN = Source(
    cite=f"{_CITE_MARTIN}, §3, eqs. (5)–(6)",
    url=_URL_MARTIN,
    quote="Or | tan ΘM | < 1/√2 (5) … Therefore 0 is inside the tetrahedron 1 2 3 3′ if ΘM < 35.26° (6)",
)
_DEVLIN_35 = Source(
    cite=_CITE_DEVLIN,
    url=_URL_DEVLIN,
    quote="The new proof works provided the ground never tilts more than 35 degrees.",
)

#: The page's terrace and its square table.
_GROUND = engine.Ground()
_SQUARE = engine.Table()
#: Turns over a half turn, off the tiles' joints.
_TURNS = tuple(0.25 + 0.5 * k for k in range(360))
_PLANE = engine.Ground(kind="slope", steepness_deg=20.0)
_TILES = engine.Ground(kind="tiles")
_CENTRED = engine.Ground(kind="hump", steepness_deg=10.0, offset_m=0.0)
_STEEPEST = engine.Ground(kind="hump", steepness_deg=engine.STEEPEST_DEG)


def _end_position_m() -> float:
    """Baritompa et al.'s end position by hand: the start's feet pushed down
    by its hover; legs 1 and 3, which stood, are then that far in the ground."""
    start = engine.hover(_GROUND, _SQUARE, 0.0)
    ground = engine.surface(_GROUND)
    a, _, c, _ = start.feet
    return 0.5 * (a[2] - start.hover_m - ground(a[0], a[1]) + c[2] - start.hover_m - ground(c[0], c[1]))


def _quarter_on_m() -> float:
    """The construction run afresh where leg 2 pointed at the start: the hover there."""
    return engine.hover(_GROUND, _SQUARE, engine.partner_deg(_GROUND, _SQUARE, 0.0)).hover_m


def _standing_gap_m() -> float:
    """The highest of the four feet above the ground at the first turn to the
    left from the start where the engine says all four stand."""
    turn = engine.next_standing_deg(_GROUND, _SQUARE, 0.0)
    if turn is None:
        raise ValueError("the page's table never stands")
    feet = engine.stance(_GROUND, _SQUARE, turn).feet
    ground = engine.surface(_GROUND)
    return max(abs(p[2] - ground(p[0], p[1])) for p in feet)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its terrace and square table at the
    start, and what the case changes."""
    out: dict[str, float | str] = {
        "kind": "terrace",
        "steepness_deg": engine.START_STEEPNESS_DEG,
        "seed": float(engine.START_SEED),
        "offset_m": engine.HUMP_OFFSET_M,
        "ratio": 1.0,
        "turn_deg": 0.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="quarter_turn",
        unit="mm",
        # Pushed down by 2.694 mm: legs 1 and 3 2.694 mm in the ground, the construction's own result at 89.9986°.
        expected=lambda: 1000 * _end_position_m(),
        measured=lambda: 1000 * _quarter_on_m(),
        # Two halvings of sixty steps each, from two turns: to the last bits.
        tolerance=1e-9,
        sources=(_END_POSITION, _QUARTER),
        setting=_setting(turn_deg=90.0),
    ),
    Case(
        key="standing",
        unit="mm",
        # Turned 30.68° to the left all four stand: the hover changed its sign, so it passed naught.
        expected=lambda: 0.0,
        measured=lambda: 1000 * _standing_gap_m(),
        # Absolute, mm: the turn halved forty times, 4·10⁻¹³°, and the feet sixty, 10⁻¹⁸ m.
        tolerance=1e-9,
        sources=(_TURNING, _BOLZANO),
        setting=_setting(turn_to="standing"),
    ),
    Case(
        key="tiles",
        unit="mm",
        # Legs 1 and 3 on two equal tiles, 2 and 4 on the other two: they hover by the step, 4 mm, at every turn.
        expected=lambda: 1000 * engine.TILE_STEP_M,
        measured=lambda: 1000 * min(abs(engine.hover(_TILES, _SQUARE, d).hover_m) for d in _TURNS),
        tolerance=1e-9,
        sources=(_CLIFF, _TILED, _STEPS),
        derived=True,
        setting=_setting(kind="tiles", turn_deg=30.0),
    ),
    Case(
        key="plane",
        unit="mm",
        # A rectangle's four corners lie in its plane: on a plane rising 20° all four stand at every turn.
        expected=lambda: 0.0,
        measured=lambda: 1000 * max(abs(engine.hover(_PLANE, _SQUARE, d).hover_m) for d in _TURNS),
        # Absolute, mm: rounding only.
        tolerance=1e-9,
        sources=(_EVERYWHERE,),
        derived=True,
        setting=_setting(kind="slope", steepness_deg=20.0, turn_deg=30.0),
    ),
    Case(
        key="centred",
        unit="°",
        # The hump right under the middle: the feet's circle lies level on it, the top stays level at every turn.
        expected=lambda: 0.0,
        measured=lambda: max(engine.stance(_CENTRED, _SQUARE, d).tilt_deg for d in _TURNS[::4]),
        # Absolute, °: rounding only.
        tolerance=1e-9,
        sources=(_EVERYWHERE,),
        setting=_setting(kind="hump", steepness_deg=10.0, offset_m=0.0, turn_deg=30.0),
    ),
    Case(
        key="steepest",
        unit="°",
        # A cube's edge with its diagonal upright rises at arcsin(1/√3) = 35.26°: the steepest ground the page offers.
        expected=lambda: math.degrees(math.asin(1 / math.sqrt(3))),
        measured=lambda: engine.steepest_deg(_STEEPEST),
        tolerance=1e-12,
        sources=(_LIMIT, _TRIPOD, _MARTIN, _DEVLIN_35),
        setting=_setting(kind="hump", steepness_deg=engine.STEEPEST_DEG, turn_deg=0.0),
    ),
)
