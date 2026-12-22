"""The Game of Life, checked: the glider's speed against Gardner's "a fourth
the speed of light"; the R-pentomino's 1103 generations against English
Wikipedia; pi's 173 moves and the pulsar's 32 against Gardner's column; the
gun's glider every 30th generation against English Wikipedia; the page's soup
on its torus against Cornu & Hilhorst's settled density of 0.02872.

The task's references were written from memory and held: Gardner's column
(*Scientific American* 223, October 1970, pp. 120–123) was read from the
transcription Stanford keeps, English Wikipedia's "Conway's Game of Life" from
its wikitext. LifeWiki (conwaylife.com) sits behind a bot challenge and was not
read; the patterns are drawn after Gardner's words and Wikipedia's drawings
instead (Wikimedia Commons). The soup's "near 3 %" was found in Cornu &
Hilhorst (arXiv:1809.03266, *J. Stat. Mech.* 2019, 013212), read from arXiv.

What is measured is the engine's :func:`~staunlabor.domain.experiments.game_of_life.fate`
and :func:`~staunlabor.domain.experiments.game_of_life.figures`, the verdicts and
figures the page shows; the expected values are the sources' numbers, the
glider's speed Gardner's words as a fraction.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import game_of_life as engine

_URL_GARDNER = "https://web.stanford.edu/class/sts145/Library/life.pdf"
_URL_WIKI = "https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life"
_URL_CORNU = "https://arxiv.org/abs/1809.03266"

_GLIDER = Source(
    cite="Gardner, “Mathematical Games: The fantastic combinations of John Conway's new solitaire game ‘life’”, "
    "Scientific American 223 (October 1970), pp. 120–123",
    url=_URL_GARDNER,
    quote="One of the most remarkable of Conway's discoveries is the five-counter glider shown in the top "
    "illustration on the opposite page. After two moves it has shifted slightly and been reflected in a diagonal "
    "line. … After two more moves the glider has righted itself and moved one cell diagonally down and to the right "
    "from its initial position. … Since the glider replicates itself in the same orientation after four moves, and "
    "has traveled one cell diagonally, one says that it glides across the field at a fourth the speed of light.",
)
_LIGHT = Source(
    cite="Gardner 1970, as above",
    url=_URL_GARDNER,
    quote="The speed a chess king moves in any direction is called by Conway (for reasons to be made clear later) "
    'the "speed of light."',
)
_PENTOMINO = Source(
    cite="Wikipedia, “Conway's Game of Life”, §Pattern taxonomy",
    url=_URL_WIKI,
    quote="During this early research, Conway discovered that the R-pentomino failed to stabilize in a small number "
    "of generations. In fact, it takes 1103 generations to stabilize, by which time it has a population of 116 and "
    "has generated six escaping gliders; these were the first spaceships ever discovered.",
)
_PENTOMINO_GARDNER = Source(
    cite="Gardner 1970, as above",
    url=_URL_GARDNER,
    quote="The only pentomino that does not end quickly (by vanishing, becoming stable or oscillating) is the R "
    "pentomino … Its fate is not yet known. Conway has tracked it for 460 moves. By then it has thrown off a number "
    "of gliders.",
)
_PI = Source(
    cite="Gardner 1970, as above",
    url=_URL_GARDNER,
    quote='If the center counter of the H is moved up one cell to make an arch (Conway calls it "pi"), the change '
    "is unexpectedly drastic. The H quickly ends but pi has a long history. Not until after 173 moves has it "
    "settled down to five blinkers, six blocks and two ponds.",
)
_PULSAR = Source(
    cite="Gardner 1970, as above",
    url=_URL_GARDNER,
    quote='The form c, called "pulsar CP 48-56-72," is an oscillator with a life cycle of period 3. The state shown '
    "here has 48 counters, state two has 56 and state 3 has 72, after which the pulsar returns to 48 again. It is "
    "generated in 32 moves by a heptomino consisting of a horizontal row of five counters with one counter directly "
    "below each end counter of the row.",
)
_GUN = Source(
    cite="Wikipedia, “Conway's Game of Life”, §Pattern taxonomy",
    url=_URL_WIKI,
    quote="The prize was won in November by a team from the Massachusetts Institute of Technology, led by Bill "
    'Gosper; the "Gosper glider gun" produces its first glider on the 15th generation, and another glider every 30th '
    "generation from then on.",
)
_SOUP = Source(
    cite="Cornu & Hilhorst, “Density decay and growth of correlations in the Game of Life”, J. Stat. Mech. (2019) "
    "013212, arXiv:1809.03266, abstract and §2.1",
    url=_URL_CORNU,
    quote="We study the Game of Life as a statistical system on an L×L square lattice with periodic boundary "
    "conditions. Starting from a random initial configuration of density ρ_in=0.3 … The last line of table 1 lists "
    "what we feel is the best possible estimate, ρ∗ = 0.02872 ± 0.00001, (2.1) which is compatible with, and "
    "slightly more accurate than, the best earlier determinations",
)
_SOUP_START = Source(
    cite="Cornu & Hilhorst 2019, as above, §5",
    url=_URL_CORNU,
    quote="It appears in simulations [21, 27, 24, 16] that there is an interval 0.15 ≲ ρ_in ≲ 0.75 for which the "
    "density ρ∗ of the final quiescent state is constant within the accuracy of the simulation.",
)

#: The glider's speed as Gardner gives it: a cell diagonally in four moves, of a light speed of a cell a move.
_QUARTER = 1 / 4
#: The R-pentomino's generations to settle, pi's moves, the pulsar's moves, the gun's period: the sources' numbers.
_PENTOMINO_SETTLES = 1103
_PI_SETTLES = 173
_PULSAR_FORMS = 32
_GUN_PERIOD = 30
#: How far one soup may lie from the settled density: twenty soups on the page's torus
#: spread by 17 % about their mean (`test_experiment_conway.py`); three times that, rounded up.
_SOUP_TOLERANCE = 0.5


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the R-pentomino on the open plane, the
    soup's seed 1970 and density 0.3, and what the case changes."""
    out: dict[str, float | str] = {
        "pattern": engine.START_PATTERN,
        "world": "plane",
        "seed": float(engine.SOUP_SEED),
        "density": engine.SOUP_DENSITY,
    }
    out.update(values)
    return out


def _verdict(pattern: str, torus: bool = False) -> engine.Verdict:
    setup = engine.Setup(pattern=pattern, torus=torus)
    seen = engine.fate(engine.start(setup), engine.World(torus=torus))
    if seen is None:
        raise AssertionError(f"{pattern} reaches no verdict")
    return seen


def _speed() -> float:
    """The glider's cells moved a period, as a share of a cell a generation."""
    v = _verdict("glider")
    return max(abs(v.dx), abs(v.dy)) / v.period


def _soup_density() -> float:
    """The page's soup on its torus, at the generation its verdict is reached."""
    setup = engine.Setup(pattern="soup", torus=True)
    shown = engine.figures(setup, _verdict("soup", torus=True).seen).density
    if shown is None:
        raise AssertionError("a torus has a density")
    return shown


CASES: tuple[Case, ...] = (
    Case(
        key="glider",
        unit="",
        # A cell diagonally in four generations: a quarter of a cell a generation.
        expected=lambda: _QUARTER,
        measured=_speed,
        # Whole cells and generations.
        tolerance=0.0,
        sources=(_GLIDER, _LIGHT),
        setting=_setting(pattern="glider"),
    ),
    Case(
        key="rpentomino",
        unit="",
        # Wikipedia's 1103 generations to stabilize, 116 cells then.
        expected=lambda: _PENTOMINO_SETTLES,
        measured=lambda: _verdict("rpentomino").start,
        tolerance=0.0,
        sources=(_PENTOMINO, _PENTOMINO_GARDNER),
        setting=_setting(),
    ),
    Case(
        key="pi",
        unit="",
        # Gardner's 173 moves to five blinkers, six blocks and two ponds.
        expected=lambda: _PI_SETTLES,
        measured=lambda: _verdict("pi").start,
        tolerance=0.0,
        sources=(_PI,),
        setting=_setting(pattern="pi"),
    ),
    Case(
        key="pulsar",
        unit="",
        # Gardner's heptomino becomes the pulsar of period 3 in 32 moves.
        expected=lambda: _PULSAR_FORMS,
        measured=lambda: _verdict("pulsar").start,
        tolerance=0.0,
        sources=(_PULSAR,),
        setting=_setting(pattern="pulsar"),
    ),
    Case(
        key="gun",
        unit="",
        # A glider, five cells more, every 30 generations.
        expected=lambda: _GUN_PERIOD,
        measured=lambda: _verdict("gun").period,
        tolerance=0.0,
        sources=(_GUN, _GLIDER),
        setting=_setting(pattern="gun"),
    ),
    Case(
        key="soup",
        unit="",
        # Cornu & Hilhorst's ρ* = 0.02872 against one soup of the page's torus.
        expected=lambda: engine.SETTLED_DENSITY,
        measured=_soup_density,
        tolerance=_SOUP_TOLERANCE,
        sources=(_SOUP, _SOUP_START),
        setting=_setting(pattern="soup", world="torus"),
    ),
)
