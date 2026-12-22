"""The tensegrity prism, checked: Burkhardt's table model, 7 in sticks and
3 in end strings, against his side string of 6.2135 in; the twist the prism
turns back to when the hand lets go, against his and Wikipedia's 150°; the
sticks Pellegrino's optimisation and Motro's relaxation found for nine equal
strings, 1.468, against the side strings as long as the end strings; the
force densities at rest against the one self-stress Aloui et al. and
Wikipedia give, √3 in the side strings for 1 in the end strings; the
stiffness matrix's seventh eigenvalue, naught without prestress, against
Maxwell's rule as Calladine extended it (derived); and with the page's
prestress, against Guest's stress matrix along the mechanism (derived).

The task's references were written from memory. Kenner's *Geodesic Math and
How to Use It* (1976), on which Burkhardt's analysis rests, lends only after
a registration at the Internet Archive and was not read; Schek's force density
paper (1974) and Skelton and de Oliveira's *Tensegrity Systems* (2009) stand
behind paywalls and were not read either. In their place Burkhardt's guide,
Tibert and Pellegrino's review and Tibert's thesis (both read from the
authors' archived pages), Aloui et al. (arXiv) and Guest's preprint.

There is no time loop: the page draws the browser port
(``simulate/tensegrity.ts``), held to this engine by ``engine-cases.json``;
what is measured here is the engine's :func:`figures`, :func:`let_go` and
:func:`eigenvalues`, the numbers the page shows. The expected values are the
sources' formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tensegrity as engine

_URL_BURKHARDT = "https://web.archive.org/web/20041220180510/http://www.angelfire.com/ma4/bob_wb/tenseg.pdf"
_CITE_BURKHARDT = "R. W. Burkhardt, A Practical Guide to Tensegrity Design, 2nd ed., version 2.01 (2004)"
_URL_WIKI = "https://en.wikipedia.org/wiki/Tensegrity"
_URL_REVIEW = "https://web.archive.org/web/20031204111600/http://www-civ.eng.cam.ac.uk:80/dsl/tensegrity.pdf"
_CITE_REVIEW = "A. G. Tibert, S. Pellegrino, “Review of form-finding methods for tensegrity structures”, Int. J. Space "
_CITE_REVIEW += "Structures 18, 209 (2003), the authors' copy"
_URL_THESIS = "https://web.archive.org/web/20040830172623/http://www2.mech.kth.se:80/~gunnart/TibertDocThesis.pdf"
_CITE_THESIS = (
    "G. Tibert, Deployable Tensegrity Structures for Space Applications, doctoral thesis, KTH Stockholm (2002)"
)
_URL_GUEST = "https://web.archive.org/web/20050531075747/http://www2.eng.cam.ac.uk:80/~sdg/preprint/stress.pdf"
_CITE_GUEST = (
    "S. D. Guest, “The stiffness of prestressed frameworks: a unifying approach”, preprint of 14 October 2004 "
)
_CITE_GUEST += "(Int. J. Solids Struct. 43, 842, 2006)"

_MODEL = Source(
    cite=f"{_CITE_BURKHARDT}, §2.2.1, p. 31",
    url=_URL_BURKHARDT,
    quote="The dowel should be cut into three seven-inch (178 mm) lengths and an eye screwed into either end of each "
    "length. … the three dowels are tied together by connecting one end of each of them to one end of each of the "
    "others so that there is a three-inch (76 mm) length of line between each pair of dowels.",
)
_TRICK = Source(
    cite=f"{_CITE_BURKHARDT}, §2.2.1, p. 31",
    url=_URL_BURKHARDT,
    quote="If the side tendons are tied with a length of fishing line which corresponds to the minimum length reached "
    "at this point (which comes when the two ends are twisted 150° relative to each other), the structure is stable "
    "since it can’t move away from that configuration except by lengthening the distance between those two points, "
    "and that is prevented by the minimum-length tendon. This is the “trick” which underlies all the tensegrity "
    "design methods explored here.",
)
_SIDE = Source(
    cite=f"{_CITE_BURKHARDT}, §2.2.2, pp. 36–37",
    url=_URL_BURKHARDT,
    quote="minimize s² + 2r² cos θ − 2r² cos (2π/3 − θ) … which means a solution to the problem is θ = 5π/6 = 150°. … "
    "In the experiment above, the fixed strut length, s, was 7 and the fixed end tendon length, u, was 3. Hence: "
    "s² = 7² = 49, r² = (u/(2 sin(π/3)))² = (3/(2 sin(π/3)))² = 3 and therefore: t² = |AC′|² = 49 + 2 · 3(−√3/2 − √3/2) "
    "= 49 − 2 · 3√3 = 38.6077. So t = |AC′| = 6.2135 inches (158 mm).",
)
_WIKI_TWIST = Source(
    cite="Wikipedia, “Tensegrity”, §Tensegrity prisms",
    url=_URL_WIKI,
    quote="For such a structure, it is straightforward to prove that the triangle formed by the rod tops and that "
    "formed by the rod bottoms are rotated with respect to each other by an angle of 5π/6 radians (150 degrees).",
)
_UPRIGHT = Source(
    cite=f"{_CITE_REVIEW}, §2.1, eqs. (1)–(4) and Table 1",
    url=_URL_REVIEW,
    quote="In the starting configuration the lateral cable, 1 2, is vertical and the angle between the ends of the "
    "strut is 2πj/v where j is an integer smaller than v. … For a given cable length lc the length of the strut ls is "
    "maximised for θ = π(1/2 − j/v) … [Table 1, v = 3, j = 1:] 30°",
)
_PELLEGRINO = Source(
    cite=f"{_CITE_REVIEW}, §2.2",
    url=_URL_REVIEW,
    quote="The triangular tensegrity prism, Fig. 10, has nine cables of length lc = 1 and three struts. … The final "
    "length of the struts is 1.468, compared to the theoretical value of √(1 + 2/√3) ≈ 1.4679 obtained from Eqns. "
    "(3)–(4).",
)
_MOTRO = Source(
    cite=f"{_CITE_REVIEW}, §2.3",
    url=_URL_REVIEW,
    quote="Motro [17] applied the dynamic relaxation method to the form-finding of the triangular tensegrity prism. "
    "The lengths of the cables were held constant while the struts were gradually elongated, until a state of "
    "pre-stress was set up in the structure. This analysis converged to ls/lc = 1.468.",
)
_DENSITIES = Source(
    cite=f"{_CITE_REVIEW}, §4.2, eq. (42)",
    url=_URL_REVIEW,
    quote="Assuming that the top and bottom triangles lie in horizontal planes, vertical equilibrium gives qs = −ql … "
    "Any set of positive cable force densities that satisfies the condition ql² − 3qbqt = 0 (42) will do but "
    "Vassart [27] presents two interesting cases: (i) qt = qb and (ii) qt = ql.",
)
_ALOUI = Source(
    cite="O. Aloui, J. Flores, D. Orden, L. Rhode-Barbarigos, “Cellular morphogenesis of three-dimensional tensegrity "
    "structures”, arXiv:1902.09953 (Comput. Methods Appl. Mech. Engrg. 346, 85, 2019), §5.1, eq. (20)",
    url="https://arxiv.org/abs/1902.09953",
    quote="The Triplex has one self-stress state given by: w = w1[−√3, −√3, −√3, √3, √3, √3, 1, 1, 1, 1, 1, 1]T (20) "
    "where w1 is the self-stress in a base element (members are ordered such that the first three elements are "
    "struts, followed by the three lateral cables and the six horizontal cables).",
)
_WIKI_STRESS = Source(
    cite="Wikipedia, “Tensegrity”, §Tensegrity prisms",
    url=_URL_WIKI,
    quote="The formula for its unique self-stress state is given by ω = ω1[−√3, −√3, −√3, √3, √3, √3, 1, 1, 1, 1, 1, "
    "1]ᵀ. Here, the first three negative values correspond to the inner components in compression, while the rest "
    "correspond to the cables in tension.",
)
_MAXWELL = Source(
    cite=f"{_CITE_THESIS}, §1.3, eq. (1.2), p. 4",
    url=_URL_THESIS,
    quote="The key result from his study is the new version of Maxwell’s rule, which includes all possible special "
    "cases: 3j − b − c = m − s, (1.2) where m is the number of internal mechanisms and s the number of states of "
    "self-stress.",
)
_TWO_BAR = Source(
    cite=f"{_CITE_THESIS}, §1.3, eq. (1.3), pp. 4–5",
    url=_URL_THESIS,
    quote="P ≈ 4t0 δ/l + 8AE δ³/l³, (1.3) where t0 is the prestressing force and AE the axial stiffness. Thus, in the "
    "absence of prestress, the framework has zero vertical stiffness in the initial configuration. … However, if the "
    "framework is prestressed the stiffness is proportional to the level of prestress.",
)
_GUEST_K = Source(
    cite=f"{_CITE_GUEST}, §2, eqs. (13)–(14) and (34)",
    url=_URL_GUEST,
    quote="To simplify notation further, define a modified axial stiffness, ĝ = g − t̂ … which can be written as "
    "K = AĜAᵀ + S (34) where A is the equilibrium matrix for the entire structure",
)
_GUEST_MECHANISM = Source(
    cite=f"{_CITE_GUEST}, §3.2, eqs. (50)–(52)",
    url=_URL_GUEST,
    quote="For any mechanism, the material stiffness matrix gives zero stiffness. … The actual (linearized) force "
    "developed as any mechanism is actuated is given, using the complete tangent stiffness matrix (34), by "
    "f = Km = KDb = AĜAᵀDb + SDb = SDb … If Q is positive definite, there is positive stiffness for any mechanism of "
    "the structure.",
)

#: Burkhardt's model, written out again by hand: 7 in sticks, 3 in end strings.
_IN = 0.0254
_S_IN = 7.0
_U_IN = 3.0
_PAGE = engine.Prism()
#: The side strings tied exactly as long as they just fit: no prestress.
_FITS = engine.Prism(tighten_m=0.0)
#: The hand's turn the page lets go from in the twist case.
_FROM_DEG = 120.0
#: Pellegrino's and Motro's struts for nine strings of 1.
_NUMERICAL = 1.468


def _side_burkhardt_in() -> float:
    """Burkhardt's ``t² = s² + 2r²·cos(5π/6) − 2r²·cos(−π/6)``, ``r = u/(2·sin(π/3))``, in inches."""
    r2 = (_U_IN / (2 * math.sin(math.pi / 3))) ** 2
    return math.sqrt(_S_IN**2 + 2 * r2 * math.cos(5 * math.pi / 6) - 2 * r2 * math.cos(-math.pi / 6))


def _rayleigh() -> float:
    """The twist mode's stiffness by hand, Guest's ``mᵀSm/mᵀm`` along the
    mechanism ``m``: the top's corners turning ``r`` a radian about the axis,
    the height following the stick, ``dh/dθ = −r²·sin θ/h``, less the prism's
    turn and lift as a whole (half of each): ``|m|² = (3/2)·(r² + (dh/dθ)²)``.
    ``mᵀSm`` is the work of the strings' pull along it, ``Σ T·d²l/dθ²``: the
    side strings' ``d²(t²)/dθ² = 2√3·r²`` at 150°, so ``3·T·√3·r²/t``. The
    shape (``r``, ``h``, ``T``, ``t``) is the one the page settles at."""
    s = engine.shape(_PAGE, 150.0)
    r, h, t, pull = s.radius_m, s.height_m, s.side_m, s.side_n
    dh = -r * r * math.sin(5 * math.pi / 6) / h
    work = 3 * pull * math.sqrt(3) * r * r / t
    return work / (1.5 * (r * r + dh * dh))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Burkhardt's model tied a millimetre
    short, let go, and what the case changes."""
    out: dict[str, float | str] = {
        "strut_m": engine.STRUT_M,
        "end_m": engine.END_M,
        "tighten_m": engine.START_TIGHTEN_M,
        "twist_deg": 150.0,
        "hand": "free",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="burkhardt",
        unit="m",
        # √(49 − 6√3) = 6.2135 in = 157.82 mm: the side string that just fits.
        expected=lambda: _side_burkhardt_in() * _IN,
        measured=lambda: engine.figures(_PAGE).shortest_side_m,
        # The same lengths by another hand: only the last bits may differ.
        tolerance=1e-12,
        sources=(_MODEL, _SIDE, _TRICK),
        setting=_setting(tighten_m=0.0),
    ),
    Case(
        key="twist",
        unit="°",
        # 5π/6 = 150°: the page's prism let go at 120° turns back to it, by halving on the torque.
        expected=lambda: math.degrees(5 * math.pi / 6),
        measured=lambda: engine.let_go(_PAGE, _FROM_DEG),
        # A hundred halvings of 30°: to the last bits.
        tolerance=1e-12,
        sources=(_SIDE, _WIKI_TWIST, _UPRIGHT),
        setting=_setting(twist_deg=_FROM_DEG, hand="held"),
    ),
    Case(
        key="equal",
        unit="",
        # Sticks 1.468 times the end strings: the side strings come out 1.00016 times them, all nine as one.
        expected=lambda: 1.0,
        measured=lambda: (
            engine.figures(engine.Prism(strut_m=_NUMERICAL * engine.END_M, tighten_m=0.0)).shortest_side_m
            / engine.END_M
        ),
        # 1.468 is rounded to its last digit, ±0.0005: times dt/ds = s/t = 1.468, 7.3·10⁻⁴.
        tolerance=7.4e-4,
        sources=(_PELLEGRINO, _MOTRO),
        setting=_setting(strut_m=_NUMERICAL * engine.END_M, tighten_m=0.0),
    ),
    Case(
        key="self_stress",
        unit="",
        # q_side/q_end = √3 = 1.7321 at rest: Aloui's √3 against 1; q_side² = 3·q_bottom·q_top with equal triangles.
        expected=lambda: math.sqrt(3),
        measured=lambda: engine.figures(_PAGE).q_side / engine.figures(_PAGE).q_end,
        # The radius found by a hundred halvings: to the last bits.
        tolerance=1e-9,
        sources=(_ALOUI, _WIKI_STRESS, _DENSITIES),
        setting=_setting(),
    ),
    Case(
        key="no_prestress",
        unit="N/m",
        # 3·6 − 12 − 6 = 0 = m − s, one self-stress, so one mechanism: the seventh eigenvalue naught.
        expected=lambda: 0.0,
        measured=lambda: engine.eigenvalues(engine.stiffness_matrix(_FITS, engine.shape(_FITS, 150.0)))[6],
        # Absolute, N/m: rounding in an 18 by 18 matrix whose largest eigenvalue is 5.7 MN/m.
        tolerance=1e-6,
        sources=(_MAXWELL, _ALOUI, _TWO_BAR, _GUEST_MECHANISM),
        derived=True,
        setting=_setting(tighten_m=0.0),
    ),
    Case(
        key="prestress",
        unit="N/m",
        # 3·3.410 N·√3·(44.07 mm)²/157.75 mm = 0.2181 N·m over 2.971·10⁻³ m²: 73.42 N/m.
        expected=_rayleigh,
        measured=lambda: engine.figures(_PAGE).twist_mode,
        # The mechanism mixes a little with the strings' stretch: 1.7·10⁻⁵ at 1 mm.
        tolerance=1e-4,
        sources=(_GUEST_K, _GUEST_MECHANISM, _TWO_BAR),
        derived=True,
        setting=_setting(),
    ),
)
