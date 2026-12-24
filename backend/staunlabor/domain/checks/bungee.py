"""The bungee jump, checked: MIT's example of a jump on military shock cord,
its lowest point against the energy with the TU Delft's potential of a rope
that only pulls; MIT's claim that a 150 lb jumper on three cords stops where a
200 lb jumper on four does; the rope's pull at the lowest point, MIT's part B;
Heck, Uylings and Kędzierska's acceleration at the rope's end with a rope as
heavy as the jumper (their eq. 1); and the time the page's jumper takes to the
rope's end against their eq. 10 summed by hand (derived: they give its limits,
not its value).

The task's references were written from memory. Heck et al.'s article was
read from the authors' copy; Kockelman and Hubbard (*Sports Engineering* 2004
and 2005), Menz (1993), Kagan and Kott (1996) and Strnad (1997) were not
reachable without a paywall and are not used. The rope's numbers come from
MIT's RELATE example instead (kL of 800–1500 N a cord, three to five cords) and
from *How Products Are Made* (14 lb per 100 ft a cord).

What is measured is the engine's stepped run, as the page runs it: Runge–Kutta
every millisecond, the rope's first moment straight and the turning points
placed by halving. The expected values are the sources' formulas worked by
hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import bungee as engine

_URL_MIT = "https://wikis.mit.edu/confluence/x/NIGcAQ"
_CITE_MIT = "A. Pawl, “Bungee Jump”, RELATE MechanicsWIKI, MIT Wiki Service"
_URL_HECK = "https://staff.fnwi.uva.nl/a.j.p.heck/Research/art/BungeeJumping.pdf"
_CITE_HECK = (
    "A. Heck, P. Uylings, E. Kędzierska, “Understanding the physics of bungee jumping”, Physics Education 45, "
    "63–72 (2010), doi:10.1088/0031-9120/45/1/007; the authors' copy"
)

_CORDS = Source(
    cite=f"{_CITE_MIT}, the problem",
    url=_URL_MIT,
    quote="Bungee cords designed to U.S. Military specifications (DoD standard MIL-C-5651D, …) are characterized by a "
    "force constant times unstretched length in the range kL ~ 800-1500 N. Jumpers using these cords intertwine three "
    "to five cords to make a thick rope that is strong enough to withstand the forces of the jump. … You have read that "
    "you should expect the cord to stretch (at peak extension) to about 210% of its natural length. … Suppose you "
    "decide to use cords of length 20 m, which would seem to offer a safety zone of about 8 m (or really about 6 m if "
    "the cord is attached at the ankles).",
)
_PART_A = Source(
    cite=f"{_CITE_MIT}, part A",
    url=_URL_MIT,
    quote="Find the expected maximum length of the cords for a 200 lb person jumping with 4 cords, so that kL = (4)(800 "
    "N) = 3200 N. Since you are evaluating the safety factor, ignore any losses due to air resistance or dissipation in "
    "the cord. Ignore the mass of the rope. … Bungee cords provide an elastic restoring force when stretched, but offer "
    'no resistance when "compressed", since they fold like an ordinary rope. Thus, the initial spring energy is zero in '
    "this case.",
)
_SAME = Source(
    cite=f"{_CITE_MIT}, part A",
    url=_URL_MIT,
    quote="Can you convince yourself by looking at the form of the symbolic answer that a 150 lb person attached to 3 "
    "cords and a 250 lb person attached to 5 cords would have the same xf as the 200 lb person on 4 cords?",
)
_PART_B = Source(
    cite=f"{_CITE_MIT}, part B",
    url=_URL_MIT,
    quote="Based on your analysis from Part A, what would be the peak force acting on a 200 lb person making the jump "
    "attached to 4 cords?",
)
_DELFT = Source(
    cite="TU Delft OpenCourseWare, Dynamics and Stability AE3-914, sample problem week 2, “Bungee jumping”, eqs. 2–4",
    url="https://ocw.tudelft.nl/wp-content/uploads/Bungee_jumper_01.pdf",
    quote="The bungee can be viewed as a spring with elastic constant k and natural length l when it is loaded in "
    "tension and it cannot carry any force in compression. … If the bungee is loose it is not providing any force to "
    "the mass and only gravity needs to be considered. Taking the platform as zero level of gravitational potential "
    "energy one has V = −mgr cos θ. (2) … When the bungee becomes taut a term involving the elastic potential energy is "
    "added to the expression (2) of V, V = −mgr cos θ + ½k(r − l)², (4)",
)
_EQ1 = Source(
    cite=f"{_CITE_HECK}, eq. (1)",
    url=_URL_HECK,
    quote="The graph of the acceleration at the moment that the block has fallen a distance equal to the rest length of "
    "the elastic as a function of the mass ratio of elastic and block is shown in Figure 2, together with the graph of "
    "the following theoretical result: a = g(1 + µ(4 + µ)/8), (1) where µ is the mass ratio of the elastic and the "
    "wooden block.",
)
_EQ7 = Source(
    cite=f"{_CITE_HECK}, eqs. (5)–(7)",
    url=_URL_HECK,
    quote="The free side of the bend falls with speed v, the fixed side of the bend hangs still, and the bend, where "
    "links of the chain in motion come to rest, moves at speed u = ½v. … Substitution of Eq. (5) and (6) into Eq. (3) "
    "gives: a = g + ½µv²/(µ(L − y) + 2L). (7)",
)
_EQ10 = Source(
    cite=f"{_CITE_HECK}, eqs. (9)–(10)",
    url=_URL_HECK,
    quote="Combining Eq. (7) and (8) we get the following linear, first-order ODE: dv²/dy + µv²/(µ(y − L) − 2L) = 2g. "
    "(9) … The solution of the differential equation is: v² = gy (4L + µ(2L − y))/(2L + µ(L − y)). (10)",
)
_EQ12 = Source(
    cite=f"{_CITE_HECK}, eq. (12)",
    url=_URL_HECK,
    quote="However, two interesting limiting cases for the falling time T are the free fall of an object over a "
    "distance L (µ ↓ 0) and the falling chain fixed on one side and free on the other side (µ → ∞): lim T = √(2L/g), "
    "lim T ≈ 0.847 √(2L/g). (12)",
)
_FEHREN = Source(
    cite="M. Fehren, F. Stallkamp, K. Nicol, “Loads on the lumbar spine during bungee jumping”, ISBS'98 – "
    "Proceedings II, 161–164, Results 2 and Discussion",
    url="https://ojs.ub.uni-konstanz.de/cpa/article/view/962/876",
    quote="The mean of the vertical acceleration (Figure) maxima for bungee jumping (2.7 g) is lower than the "
    "corresponding means for the trampoline … The maximum vertical accelerations during bungee jumping with a mean of "
    "2.7 g and maximum values of 3.0 g are lower than estimated by authors such as Simons and Krol (1995), who expected "
    "vertical accelerations of 10 g.",
)
_CORD_MASS = Source(
    cite="C. Cavette, “Bungee Cord”, How Products Are Made, vol. 2, §Quality Control",
    url="https://www.madehow.com/Volume-2/Bungee-Cord.html",
    quote="For example, a 0.62-inch (1.6 cm) diameter mil-spec cord must weigh 14 pounds per 100 feet (or 6 kg per 30 "
    "m), support 250-350 pounds (113-159 kg) at 100% elongation, have a minimum breaking strength of 500 pounds (227 "
    "kg), and be able to endure a minimum of 50,000 flex cycles.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_LB = 0.45359237
_FOOT = 0.3048
_KL = 800.0
_CORD_KG_M = 14 * _LB / (100 * _FOOT)
#: MIT's example: 20 m cords from a bridge 50.0 m up.
_ROPE = 20.0
_BRIDGE = 50.0
#: A rope as heavy as its jumper: four cords of 60 m and a jumper of 50 kg.
_HEAVY_KG = 50.0
_HEAVY_M = 60.0
#: How long a run the cases step: past the first lowest point, which every one reaches within 5 s.
_RUN_S = 8.0
#: The midpoint sum's steps for the time to the rope's end.
_STEPS = 20_000


def _lowest_by_energy(person_lb: float, cords: int) -> float:
    """MIT's energy for ``person_lb`` on ``cords`` cords of 20 m, with the TU
    Delft's potential: ``½·(kL/L)·x² = m·g·(L + x)``, the root with the plus."""
    w = person_lb * _LB * G
    k = cords * _KL / _ROPE
    return _ROPE + (w + math.sqrt(w * w + 2 * k * w * _ROPE)) / k


def _peak_by_energy() -> float:
    """``(kL/L)·x``: the rope's pull at the lowest point of MIT's part A."""
    return 4 * _KL / _ROPE * (_lowest_by_energy(200, 4) - _ROPE)


def _ratio(person_kg: float, cords: int, length_m: float) -> float:
    """``μ = n·L·λ/M``, the cords' 14 lb per 100 ft."""
    return cords * length_m * _CORD_KG_M / person_kg


def _time_by_sum(person_kg: float, cords: int, length_m: float) -> float:
    """``t = ∫dy/v`` from the bridge to the rope's length, ``v`` from Heck et
    al.'s eq. 10, by the midpoint rule after ``y = L·u²`` (``dy = 2L·u·du``)."""
    mu = _ratio(person_kg, cords, length_m)
    h = 1 / _STEPS
    total = 0.0
    for j in range(_STEPS):
        u = (j + 0.5) * h
        y = length_m * u * u
        v = math.sqrt(G * y * (4 * length_m + mu * (2 * length_m - y)) / (2 * length_m + mu * (length_m - y)))
        total += 2 * length_m * u / v * h
    return total


def _mit(person_lb: float, cords: int) -> engine.Jump:
    return engine.Jump(jumper_kg=person_lb * _LB, rope_m=_ROPE, cords=cords, rope_mass=False, height_m=_BRIDGE)


_PAGE = engine.Jump()
_HEAVY = engine.Jump(jumper_kg=_HEAVY_KG, rope_m=_HEAVY_M, cords=4, height_m=220.0)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's jump (75 kg, four cords of
    20 m, their mass counted, a bridge of 50 m) and what the case changes."""
    out: dict[str, float | str] = {
        "jumper_kg": 75.0,
        "rope_m": _ROPE,
        "cords": 4.0,
        "rope_mass": "on",
        "height_m": _BRIDGE,
    }
    out.update(values)
    return out


def _measured(jump: engine.Jump, field: str) -> float:
    value = getattr(engine.run(jump, _RUN_S), field)
    if value is None:
        raise ValueError(f"the run has no {field}")
    return float(value)


CASES: tuple[Case, ...] = (
    Case(
        key="mit",
        unit="m",
        # 200 lb on four cords of kL 800 N, 20 m: k = 160 N/m, x = 21.48 m, 41.48 m down, 207 % of the cords' length.
        expected=lambda: _lowest_by_energy(200, 4),
        measured=lambda: _measured(_mit(200, 4), "lowest_m"),
        # Runge–Kutta every millisecond, the turning point placed by halving: the last digits only.
        tolerance=1e-9,
        sources=(_CORDS, _PART_A, _DELFT),
        setting=_setting(jumper_kg=200 * _LB, rope_mass="off"),
    ),
    Case(
        key="same",
        unit="m",
        # 150 lb on three cords: kL/(m·g) as for 200 lb on four, so the same 41.48 m.
        expected=lambda: _lowest_by_energy(200, 4),
        measured=lambda: _measured(_mit(150, 3), "lowest_m"),
        tolerance=1e-9,
        sources=(_SAME, _PART_A, _DELFT),
        setting=_setting(jumper_kg=150 * _LB, cords=3.0, rope_mass="off"),
    ),
    Case(
        key="pull",
        unit="N",
        # 160 N/m · 21.48 m = 3436 N, 3.86 times the 200 lb person's weight.
        expected=_peak_by_energy,
        measured=lambda: _measured(_mit(200, 4), "peak_pull_n"),
        tolerance=1e-9,
        sources=(_PART_B, _PART_A, _DELFT, _FEHREN),
        setting=_setting(jumper_kg=200 * _LB, rope_mass="off"),
    ),
    Case(
        key="heavy",
        unit="g",
        # Four cords of 60 m weigh 50.0 kg, μ = 1.00005: a = g·(1 + 5/8) = 1.625 g at the rope's end.
        expected=lambda: 1 + _ratio(_HEAVY_KG, 4, _HEAVY_M) * (4 + _ratio(_HEAVY_KG, 4, _HEAVY_M)) / 8,
        measured=lambda: _measured(_HEAVY, "taut_g"),
        # The run's speed at the rope's end, placed by halving, in eq. 7: rounding only.
        tolerance=1e-9,
        sources=(_EQ1, _EQ7, _CORD_MASS),
        setting=_setting(jumper_kg=_HEAVY_KG, rope_m=_HEAVY_M, height_m=220.0),
    ),
    Case(
        key="earlier",
        unit="s",
        # The page's 16.7 kg rope, μ = 0.222: 2.0021 s to the rope's end, 17.5 ms before a stone's 2.0196 s.
        expected=lambda: _time_by_sum(75.0, 4, _ROPE),
        measured=lambda: _measured(_PAGE, "taut_s"),
        # The midpoint sum's error, some 10⁻¹⁰, against a step placed to 10⁻¹²: 10⁻⁹ allowed.
        tolerance=1e-9,
        sources=(_EQ10, _EQ12, _CORD_MASS),
        derived=True,
        setting=_setting(),
    ),
)
