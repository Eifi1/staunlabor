"""Balls that order themselves, checked: the share covered by rows and by squares against
the plane's two shares; the six balls that miss a neighbour round one taken out; the closest
share in space against Kepler's; copper's density from its crystal's cube against NIST's
table; and a lone shaken ball's mean height against the shaking's strength, which is what
Metropolis' rule must give.

The task's figures were written from memory. Rows (90.69 %) and space (74.05 %) hold as
stated. The two lattice constants come from Wikipedia's info boxes, which give a density of
the same book beside them (8.935 g/cm³ for copper); that one follows from the same cube, so
the density compared here is NIST's. Metropolis' paper of 1953 was not read, only what
Wikipedia's article on it says.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sphere_packing as engine

_WIKI = "https://en.wikipedia.org/wiki/"

_CIRCLES = Source(
    cite="Wikipedia, “Circle packing”, §Densest packing",
    url=_WIKI + "Circle_packing",
    quote="the highest-density lattice packing of circles is the hexagonal packing arrangement, in which the centres "
    "of the circles are arranged in a hexagonal lattice (staggered rows, like a honeycomb), and each circle is "
    "surrounded by six other circles. … Finally, the packing density is: η = π/(2√3) ≈ 0.9069",
)
_VACANCY = Source(
    cite="Wikipedia, “Vacancy defect”",
    url=_WIKI + "Vacancy_defect",
    quote="In crystallography, a vacancy is a type of point defect in a crystal where an atom is missing from one of "
    "the lattice sites.",
)
_KEPLER = Source(
    cite="Wikipedia, “Kepler conjecture”",
    url=_WIKI + "Kepler_conjecture",
    quote="π/(3√2) = 0.740480489… The Kepler conjecture says that this is the best that can be done—no other "
    "arrangement of marbles has a higher average density",
)
_CUBE = Source(
    cite="Wikipedia, “Atomic packing factor”, §Face-centered cubic",
    url=_WIKI + "Atomic_packing_factor",
    quote="For a face-centered cubic unit cell, the number of atoms is four. A line can be drawn from the top corner "
    "of a cube diagonally to the bottom corner on the same side of the cube, which is equal to 4r.",
)
_COPPER = Source(
    cite="Wikipedia, “Copper”, info box (after J. W. Arblaster, Selected Values of the Crystallographic Properties "
    "of Elements, ASM International 2018)",
    url=_WIKI + "Copper",
    quote="crystal structure: face-centered cubic … lattice constant a = 361.50 pm (at 20 °C)",
)
_NIST = Source(
    cite="NIST, X-Ray Mass Attenuation Coefficients, Table 1",
    url="https://physics.nist.gov/PhysRefData/XrayMassCoef/tab1.html",
    quote="29 Cu Copper 0.45636 322.0 8.960E+00 … Some density values are only nominal",
)
_RULE = Source(
    cite="Wikipedia, “Equation of State Calculations by Fast Computing Machines”, §Algorithm",
    url=_WIKI + "Equation_of_State_Calculations_by_Fast_Computing_Machines",
    quote="if the new energy is lower, the move is always accepted; otherwise the move is accepted with a "
    "probability of exp(−ΔE/kT). … The main topic of the article was the numerical calculation of the equation of "
    "state for a system of rigid spheres in two dimensions.",
)

#: The lone ball's shaking, in ball widths, and how long it is watched, in rounds.
_STRENGTH = 0.5
_ROUNDS = 200_000


def _lone_height() -> float:
    """The mean of ``h`` weighed by ``exp(−h/A)`` from the floor to the lid, 13 ball widths up."""
    lid = 14 - 1
    return _STRENGTH - lid / (math.exp(lid / _STRENGTH) - 1)


def _short_of_six() -> float:
    """The balls that have six neighbours in full rows and not once ball 88, in their midst, is out."""
    full = engine.in_rows()
    before = engine.look(full).with_six - 1
    return float(before - engine.look(engine.without(full, 88)).with_six)


CASES: tuple[Case, ...] = (
    Case(
        key="rows",
        unit="",
        # π/(2·1.7320508) = 0.906900.
        expected=lambda: math.pi / (2 * math.sqrt(3)),
        measured=lambda: engine.look(engine.in_rows()).covered,
        # The window is 7 ball widths high, 8.08 rows: the piece of a row over is covered less well.
        tolerance=0.005,
        sources=(_CIRCLES,),
        setting={"laid": "rows"},
    ),
    Case(
        key="squares",
        unit="",
        # A disc of width 1 in a square of side 1: π/4 = 0.785398.
        expected=lambda: math.pi * 0.5**2,
        measured=lambda: engine.look(engine.in_squares()).covered,
        # Whole squares in the window; the lines are a fiftieth of a ball apart.
        tolerance=0.002,
        sources=(_CIRCLES,),
        derived=True,
        setting={"laid": "squares"},
    ),
    Case(
        key="gap",
        unit="",
        # Six balls lie round the place of the one taken out; each misses it.
        expected=lambda: 6.0,
        measured=_short_of_six,
        tolerance=1e-12,
        sources=(_CIRCLES, _VACANCY),
        derived=True,
        setting={"laid": "gap"},
    ),
    Case(
        key="space",
        unit="",
        # 3.14159265/(3·1.41421356) = 0.740480.
        expected=lambda: 0.740480489,
        measured=engine.closest_share,
        # The source's nine digits.
        tolerance=1e-8,
        sources=(_KEPLER, _CUBE),
        setting={},
    ),
    Case(
        key="copper",
        unit="g/cm³",
        expected=lambda: 8.96,
        measured=lambda: engine.density_g_cm3("copper"),
        # NIST calls some of its densities nominal; the two differ by 0.3 %.
        tolerance=0.005,
        sources=(_NIST, _COPPER, _CUBE),
        setting={},
    ),
    Case(
        key="alone",
        unit="",
        expected=_lone_height,
        measured=lambda: engine.mean_height(_STRENGTH, _ROUNDS, 1),
        # A mean of 200,000 rounds that follow each other closely: other seeds give up to 3 % either way.
        tolerance=0.05,
        sources=(_RULE,),
        derived=True,
        setting={},
    ),
)
