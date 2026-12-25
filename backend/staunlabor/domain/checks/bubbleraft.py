"""Soap bubbles as metal, checked: the slip by one bubble that ends every run (Bragg and Nye), the quarter of a width
at which a perfect row breaks loose (DoITPoMS), the width of the gap against the smooth limit's kink (derived from
Wikipedia's formula), and copper's three numbers: the perfect crystal's strength, the resistance 10¹⁴ dislocations a
square metre put up, and the bend that needs 10¹² of them.

The push at which the gap runs has no source with a number for this chain; the unit test finds it a second way, by
letting the row creep under pushes just below and just above. The expected values are the sources' formulas worked by
hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bubble_raft as engine

_URL_FK = "https://en.wikipedia.org/wiki/Frenkel%E2%80%93Kontorova_model"

_SLIP = Source(
    cite="W. L. Bragg, J. F. Nye, “A dynamical model of a crystal structure”, Proc. R. Soc. Lond. A 190 (1947), 477",
    url="https://web.mit.edu/mikejd/previously_online/aices_mit_2009/Bragg-bubble_raft.pdf",
    quote="This dislocation then runs along the slip line from one side of the crystal to the other, the final result "
    "being a slip by one 'inter-atomic' distance.",
)
_QUARTER = Source(
    cite="DoITPoMS, University of Cambridge, “Introduction To Dislocations”, §Slip via dislocation motion",
    url="https://www.doitpoms.ac.uk/tlplib/dislocations/slip_via_dislocation.php",
    quote="where τcrit is a constant that equals the shear stress that must be applied to move one close-packed plane "
    "continuously over the next, and hence corresponds to the maximum value of τ. This maximum occurs when u = b/4.",
)
_KINK = Source(
    cite="Wikipedia, “Frenkel–Kontorova model”, §Classical model",
    url=_URL_FK,
    quote="Kinks, or topological solitons, can be understood as the solution connecting two nearest identical minima "
    "of the periodic substrate potential, thus they are a result of the degeneracy of the ground state. These "
    "solutions are uk(x,t) = 4 tan⁻¹(exp[−σγ(v)(x−vt)])",
)
_IDEAL = Source(
    cite="Wikipedia, “Dislocation”, §History",
    url="https://en.wikipedia.org/wiki/Dislocation",
    quote="A simplistic attempt to calculate the shear stress at which neighbouring atomic planes slip over each other "
    "in a perfect crystal suggests that, for a material with shear modulus G, shear strength τm is given "
    "approximately by: τm = G/2π.",
)
_COPPER = Source(
    cite="H. Fan and others, “Strain rate dependency of dislocation plasticity”, arXiv 2003.09560 (2020), p. 7",
    url="https://arxiv.org/abs/2003.09560",
    quote="The material parameters used in all DDD simulations are those of FCC Cu: shear modulus, G = 54.6 GPa; "
    "Poisson ratio, ν = 0.324; magnitude of Burgers vector, b = 0.25 nm.",
)
_TAYLOR = Source(
    cite="H. Fan and others, “Strain rate dependency of dislocation plasticity”, arXiv 2003.09560 (2020)",
    url="https://arxiv.org/abs/2003.09560",
    quote="the curves for ρ > ρc for all simulated strain rates collapse onto a single line, which coincides with the "
    "classical Taylor forest hardening model (𝜏 = 𝛼𝐺𝑏√𝜌, with 𝛼 ≈ 0.3 for FCC metals)",
)
_BEND = Source(
    cite="Wikipedia, “Geometrically necessary dislocations”, §Single crystal",
    url="https://en.wikipedia.org/wiki/Geometrically_necessary_dislocations",
    quote="The density of geometrically necessary dislocations ρg is this difference divided by the crystal surface "
    "area ρg = (l+dl)/b − (l−dl)/b / lt = 2dl/ltb = 1/rb = strain gradient/b.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 54.6e9
_B = 0.25e-9
_ALPHA = 0.3
_PAGE = engine.Raft()


def _shift() -> float:
    """How far the page's row has come once the gap is out and nobody pushes any more, in bubble widths."""
    row = engine.at_rest(_PAGE)
    for _ in range(400):
        if engine.slipped(row):
            break
        row = engine.advance(_PAGE, row, 20)
    row = engine.advance(engine.Raft(push_percent=0.0), row, 400)
    return sum(row) / len(row)


def _kink_width(stiffness: float) -> float:
    """From a tenth of a width to nine tenths on the smooth limit's ``u = (2/π)·arctan(exp(x/ℓ))``."""
    length = math.sqrt(stiffness / (2 * math.pi))
    return length * (math.log(math.tan(0.45 * math.pi)) - math.log(math.tan(0.05 * math.pi)))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's raft and what the case changes."""
    out: dict[str, float | str] = {
        "row": "gap",
        "stiffness": 4.0,
        "push_percent": 6.0,
        "foreign_percent": 50.0,
        "per_m2": 1e12,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="slip",
        unit="",
        # One bubble width, for every bubble alike.
        expected=lambda: 1.0,
        measured=_shift,
        # The row creeps to its rest; what is left after 400 steps is rounding.
        tolerance=1e-9,
        sources=(_SLIP,),
        setting=_setting(),
    ),
    Case(
        key="quarter",
        unit="",
        # sin(2π·1/4) = 1: the valley's most.
        expected=lambda: 0.25,
        measured=lambda: engine.leaning(100.0),
        tolerance=1e-9,
        sources=(_QUARTER,),
        setting=_setting(row="perfect", push_percent=100.0),
    ),
    Case(
        key="spread",
        unit="",
        # √(4/2π)·2·ln cot 9° = 2.94 bubbles.
        expected=lambda: _kink_width(4.0),
        measured=lambda: engine.figures(_PAGE).spread,
        # The formula is for a smooth band, the row has single bubbles, read off straight from one to the next: 2.1 % less.
        tolerance=0.03,
        sources=(_KINK,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="ideal",
        unit="GPa",
        # 54.6 GPa / 2π = 8.69 GPa.
        expected=lambda: _G / (2 * math.pi) / 1e9,
        measured=lambda: engine.copper(1e12).ideal_pa / 1e9,
        tolerance=1e-9,
        sources=(_IDEAL, _COPPER),
        setting=_setting(row="perfect"),
    ),
    Case(
        key="hardened",
        unit="MPa",
        # 0.3 · 54.6 GPa · 0.25 nm · 10⁷/m = 41 MPa.
        expected=lambda: _ALPHA * _G * _B * 1e7 / 1e6,
        measured=lambda: engine.copper(1e14).strength_pa / 1e6,
        tolerance=1e-9,
        sources=(_TAYLOR, _COPPER),
        setting=_setting(row="foreign", push_percent=25.0, per_m2=1e14),
    ),
    Case(
        key="bend",
        unit="mm",
        # 1/(10¹²/m² · 0.25 nm) = 4 mm.
        expected=lambda: 1e3 / (1e12 * _B),
        measured=lambda: engine.copper(1e12).bend_m * 1e3,
        tolerance=1e-9,
        sources=(_BEND, _COPPER),
        setting=_setting(),
    ),
)
