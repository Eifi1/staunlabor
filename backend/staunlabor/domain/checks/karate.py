"""The hand through the board, checked: a wide-grained pine board pressed in its middle, against the one a study in Australia
broke; the work it takes, against the wood of Feld, McNair and Wilk; a thicker board, by the formula of the bending test
(derived); what the knock loses, by the loss in a perfectly inelastic collision, the board's moving mass summed up slice by
slice (derived); the slowest hand without a push, by the balance of energy (derived); and a push alone (derived).

The page's boards were read off that study's figure 3 by eye, 1.0 kN and 2.0 kN; its table gives the forces as numbers, so the
first case compares two readings of one study, not two studies. The figure's labels say "edge", but its wide board's curve fits
only the table's value for the centre, not the three at the edge (1.319 kN on average); so it is taken as the centre's. Feld, McNair and Wilk's article was not read, only what JSTOR
Daily says of it. What is measured is the engine's :func:`figures`, which the browser port (``simulate/karate.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import board_break as engine

_STUDY = "https://ojs.ub.uni-konstanz.de/cpa/article/view/106/69"
_ACKLAND = "T. Ackland, C. Paterson, “Destruction properties of grading materials used in the martial arts”, ISBS 2006"

_TABLE = Source(
    cite=f"{_ACKLAND}, table 1 (average destruction force in kN, range, trials)",
    url=_STUDY,
    quote="Loading at centre (wide grain) 0.977 --- 1",
)
_BOARDS = Source(
    cite=f"{_ACKLAND}, Methods",
    url=_STUDY,
    quote="‘Radiata’ pine boards (‘adult size’: 290 x 290 x 19 mm and ‘junior size’: 250 x 290 x 19 mm) … each specimen was "
    "supported 15 mm in from the edges.",
)
_LINEAR = Source(
    cite=f"{_ACKLAND}, Results",
    url=_STUDY,
    quote="The plot demonstrates that each tested board has a linear elastic region and no plastic region prior to the yield "
    "point.",
)
_FELD = Source(
    cite="J. Romeo, “The Physics of Karate”, JSTOR Daily, 26 February 2021 (on M. S. Feld, R. E. McNair, S. R. Wilk, “The "
    "Physics of Karate”, Scientific American 240 (4), 1979)",
    url="https://daily.jstor.org/the-physics-of-karate",
    quote="A wood plank can bend by about one centimeter before it breaks, which requires a force of 500 newtons.",
)
_FLEXURE = Source(
    cite="Wikipedia, “Flexural strength”, §Measuring flexural strength",
    url="https://en.wikipedia.org/wiki/Flexural_strength",
    quote="σ = 3FL/(2bd²): F is the load (force) at the fracture point (N), L is the length of the support span, b is width, d "
    "is thickness",
)
_INELASTIC = Source(
    cite="Wikipedia, “Inelastic collision”, §Perfectly inelastic collision",
    url="https://en.wikipedia.org/wiki/Inelastic_collision",
    quote="The change in kinetic energy is hence: ΔKE = ½ μ u²_rel = ½ (m_a m_b/(m_a + m_b)) |u_a − u_b|²",
)
_DEFLECTION = Source(
    cite="Wikipedia, “Deflection (engineering)”, §Center-loaded simple beam",
    url="https://en.wikipedia.org/wiki/Deflection_(engineering)",
    quote="The deflection at any point, x, along the span of a center loaded simply supported beam can be calculated using: "
    "δ_x = (F x/(48 E I)) (3L² − 4x²) for 0 ≤ x ≤ L/2",
)
_DENSITY = Source(
    cite="Forest Products Laboratory, “Wood Handbook”, FPL-GTR-190 (2010), chapter 2, “Pine, Radiata”",
    url="https://ww2.arb.ca.gov/sites/default/files/barcu/regact/2014/capandtradeprf14/usfswoodhandbook2010.pdf",
    quote="Plantation-grown radiata pine averages about 480 kg m–3 (30 lb ft–3) at 12% moisture content.",
)
_UNION = Source(
    cite="Union College, Physics 120, Lab 5, “Breaking a Karate Board”",
    url="https://minerva.union.edu/labrakes/hooke_karate_board.pdf",
    quote="Assuming that you can model the board as a spring, use conservation of mechanical energy to derive an equation for "
    "the minimum speed with which your fist must strike the board in order to break it.",
)

_PAGE = engine.Blow()

#: The study's board and the page's two readings of its figure 3, written out again by hand.
_WIDE_N, _WIDE_M = 1000.0, 0.0049
_NARROW_N = 2000.0
_HAND_KG = 0.58


def _moving_kg() -> float:
    """What of the board moves with its middle: each slice's mass by the square of its share ``3s − 4s³`` of the bend, over
    both halves of the 26 cm between the supports (Simpson's rule, exact but for rounding from a few hundred slices on)."""
    slices = 2000
    step = 0.5 / slices
    shares = [(3 * k * step - 4 * (k * step) ** 3) ** 2 for k in range(slices + 1)]
    half = step / 3 * (shares[0] + shares[-1] + 4 * sum(shares[1:-1:2]) + 2 * sum(shares[2:-1:2]))
    return 480.0 * 0.29 * 0.26 * 0.019 * 2 * half


def _least_m_s() -> float:
    """``½·m·v²·m/(m + M) = F·D/2`` solved for ``v``."""
    return math.sqrt(_WIDE_N * _WIDE_M * (_HAND_KG + _moving_kg())) / _HAND_KG


CASES: tuple[Case, ...] = (
    Case(
        key="centre",
        unit="N",
        # One board of the study: 977 N in its middle; the page's 1000 N, read off the figure, whose label says "edge".
        expected=lambda: 977.0,
        measured=lambda: engine.figures(_PAGE).force_n,
        tolerance=0.03,
        sources=(_TABLE, _BOARDS),
        setting=asdict(_PAGE),
    ),
    Case(
        key="work",
        unit="J",
        # Half of 500 N times 1 cm: 2.5 J; the page's board 2.45 J.
        expected=lambda: 500.0 * 0.01 / 2,
        measured=lambda: engine.figures(_PAGE).stored_j,
        tolerance=0.05,
        sources=(_FELD, _LINEAR),
        setting=asdict(_PAGE),
    ),
    Case(
        key="thick",
        unit="N",
        # 2000 N · (25/19)² = 3463 N.
        expected=lambda: _NARROW_N * (25 / 19) ** 2,
        measured=lambda: engine.figures(replace(_PAGE, grain="narrow", thick_mm=25.0)).force_n,
        tolerance=1e-9,
        sources=(_FLEXURE, _LINEAR),
        derived=True,
        setting=asdict(replace(_PAGE, grain="narrow", thick_mm=25.0)),
    ),
    Case(
        key="knock",
        unit="J",
        # ½ · 0.58 · 0.334/(0.58 + 0.334) kg · (6.1 m/s)² = 3.94 J of 10.79 J.
        expected=lambda: _HAND_KG * _moving_kg() / (_HAND_KG + _moving_kg()) * 6.1**2 / 2,
        measured=lambda: engine.figures(replace(_PAGE, speed_m_s=6.1)).lost_j,
        tolerance=1e-9,
        sources=(_INELASTIC, _DEFLECTION, _DENSITY),
        derived=True,
        setting=asdict(replace(_PAGE, speed_m_s=6.1)),
    ),
    Case(
        key="least",
        unit="m/s",
        # √(1000 N · 4.9 mm · 0.914 kg)/0.58 kg = 3.65 m/s.
        expected=_least_m_s,
        measured=lambda: engine.figures(_PAGE).least_m_s,
        tolerance=1e-9,
        sources=(_UNION, _INELASTIC),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="press",
        unit="N",
        # P·D = F·D/2: half of the 1000 N.
        expected=lambda: _WIDE_N / 2,
        measured=lambda: engine.figures(replace(_PAGE, speed_m_s=0.0, push_n=500.0)).least_push_n,
        tolerance=1e-9,
        sources=(_UNION, _LINEAR),
        derived=True,
        setting=asdict(replace(_PAGE, speed_m_s=0.0, push_n=500.0)),
    ),
)
