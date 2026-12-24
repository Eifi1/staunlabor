"""The pendulum with a free disc, checked: free on a rod without mass, the
pendulum swings as English Wikipedia's simple pendulum of the disc's distance
(and the University of Maryland's bicycle wheel); free at the end of a heavy
rod, as Wikipedia's heavy simple pendulum; clamped, as the compound pendulum
whose moment of inertia Wikipedia builds up from a thin rod and a thin disc by
the parallel axis theorem; a wheel tied down against free, as the University
of Maryland's ``mL² + mr²`` against ``mL²``; the clutch closed at the bottom
of the free swing, against the angular momentum kept (derived); and
Estupiñán, Pico and Ortiz's bar and disc, their ten swings timed with the
disc at 95 cm.

The task's references were written from memory. Wikipedia's "Pendulum
(mechanics)", "Moment of inertia", "List of moments of inertia", "Parallel
axis theorem", "Angular momentum" and "Inelastic collision" were read from
their wikitext; the lecture demonstration the task asked for was found as the
University of Maryland's Question of the Week 35 (a bicycle wheel, the
answer's words read from the page); a measurement was found in Estupiñán et
al. (arXiv:1812.04140, read in full). Kater's pendulum was read and is not
used: the exhibit has one pivot.

What is measured is the engine as the page runs it: :func:`advance` stepped
at 1 ms, the periods from its turning points, and a throw of the clutch made
where it waits for the bottom. The expected values are the sources' formulas
worked by hand, the complete elliptic integral by the checks' own midpoint sum.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, elliptic_k_by_sum
from staunlabor.domain.experiments import clutch_pendulum as engine

_URL_PM = "https://en.wikipedia.org/wiki/Pendulum_(mechanics)"
_URL_MI = "https://en.wikipedia.org/wiki/Moment_of_inertia"
_URL_LIST = "https://en.wikipedia.org/wiki/List_of_moments_of_inertia"
_URL_UMD = "https://lecdem.physics.umd.edu/question-of-the-week-archive/198-qotw-035-with-answer.html"
_CITE_UMD = (
    "R. E. Berg, University of Maryland, Department of Physics, Lecture-Demonstration Facility, "
    "Question of the Week 35 and its answer"
)

_SIMPLE = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Compound pendulum",
    url=_URL_PM,
    quote="The simple pendulum is the special case where all the mass is located at the bob swinging at a distance ℓ "
    "from the pivot. Thus, r⊕ = ℓ and I_O = mℓ², so the expression reduces to: ω0² = mgr⊕/I_O = mgℓ/(mℓ²) = g/ℓ . "
    "Notice ℓ^eq = ℓ, as expected (the definition of equivalent length).",
)
_LARGE = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Compound pendulum",
    url=_URL_PM,
    quote="If the initial angle is taken into consideration (for large amplitudes), then the expression for α "
    "becomes: α = θ̈ = −(mgr⊕/I_O) sin θ and gives a period of: T = 4 K(sin²(θ_max/2)) √(I_O/(mgr⊕)) where θ_max "
    "is the maximum angle of oscillation (with respect to the vertical) and K(k) is the complete elliptic integral "
    "of the first kind.",
)
_COMPOUND = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Compound pendulum",
    url=_URL_PM,
    quote="A compound pendulum (or physical pendulum) is one where the rod is not massless, and may have extended "
    "size; that is, an arbitrarily shaped rigid body swinging by a pivot O. In this case the pendulum's period "
    "depends on its moment of inertia I_O around the pivot point. … m is the total mass of the rigid body (rod and "
    "bob) … r⊕ is the distance from the pivot point to the system's centre-of-mass",
)
_HEAVY = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Compound pendulum",
    url=_URL_PM,
    quote="A heavy simple pendulum: combination of a homogeneous rod of mass m_rod and length ℓ swinging from its "
    "end, and a bob m_bob at the other end. … Where ℓ^eq = ℓ (1 + m_rod/(3m_bob))/(1 + m_rod/(2m_bob)).",
)
_DISC_ON_ROD = Source(
    cite="Wikipedia, “Moment of inertia”, §Examples",
    url=_URL_MI,
    quote="The moment of inertia of a compound pendulum constructed from a thin disc mounted at the end of a thin rod "
    "that oscillates around a pivot at the other end of the rod, begins with the calculation of the moment of "
    "inertia of the thin rod and thin disc about their respective centers of mass. … I_C,rod = … = ml²/12 … "
    "I_C,disc = … = ½mR² … I_P = I_C,rod + M_rod (L/2)² + I_C,disc + M_disc (L + R)², where L is the length of "
    "the pendulum. Notice that the parallel axis theorem is used to shift the moment of inertia from the center "
    "of mass to the pivot point of the pendulum.",
)
_LIST = Source(
    cite="Wikipedia, “List of moments of inertia”, §List of moments of inertia",
    url=_URL_LIST,
    quote="Thin rod of length L and mass m, perpendicular to the axis of rotation, rotating about one end. "
    "I_end = ⅓mL² … Thin circular loop of radius r and mass m. I_z = mr² … Thin, solid disk of radius r and mass m. "
    "I_z = ½mr²",
)
_STEINER = Source(
    cite="Wikipedia, “Parallel axis theorem”, §Mass moment of inertia",
    url="https://en.wikipedia.org/wiki/Parallel_axis_theorem",
    quote="The parallel axis theorem states that if the body is made to rotate instead about a new axis z′, which "
    "is parallel to the first axis and displaced from it by a distance d, then the moment of inertia I with respect "
    "to the new axis is related to I_cm by I = I_cm + md².",
)
_WHEEL = Source(
    cite=_CITE_UMD,
    url=_URL_UMD,
    quote="Suppose that the mass of the wheel m is much greater than that of the pendulum, the length of the "
    "pendulum is L and the bicycle wheel radius is r. When the wheel is tied down so that it cannot rotate, "
    "according to the parallel axis theorem its moment of inertia is equal to mL² + mr². When the wheel is free to "
    "rotate, its moment of inertia, is equal to mL². Because the wheel does not rotate, this pendulum is equivalent "
    "to a pendulum consisting of the mass of the wheel at the radius L. The moment of inertia is therefore mL².",
)
_FREE = Source(
    cite=_CITE_UMD,
    url=_URL_UMD,
    quote="When the wheel is free to rotate, its moment of inertia, is equal to mL². Because the wheel does not "
    "rotate, this pendulum is equivalent to a pendulum consisting of the mass of the wheel at the radius L.",
)
_MOMENTUM = Source(
    cite="Wikipedia, “Angular momentum”",
    url="https://en.wikipedia.org/wiki/Angular_momentum",
    quote="angular momentum is conserved if there is no external torque. … The net external torque on any system "
    "is always equal to the total torque on the system; the sum of all internal torques of any system is always 0 "
    "(this is the rotational analogue of Newton's third law of motion). … the spin angular momentum is the angular "
    "momentum about the object's center of mass, while the orbital angular momentum is the angular momentum about "
    "a chosen center of rotation. … The total angular momentum is the sum of the spin and orbital angular momenta.",
)
_STICK = Source(
    cite="Wikipedia, “Inelastic collision”, §Perfectly inelastic collision",
    url="https://en.wikipedia.org/wiki/Inelastic_collision",
    quote="In a perfectly inelastic collision, i.e., a zero coefficient of restitution, the colliding particles "
    "stick together. In such a collision, kinetic energy is lost by bonding the two bodies together. … "
    "m_a u_a + m_b u_b = (m_a + m_b) v",
)
_BAR = Source(
    cite="A. Estupiñán, M. Pico, R. Ortiz, “Experimental and theoretical calculation of gravity and moment of "
    "inertia using a physical pendulum”, arXiv:1812.04140 (2018), abstract, eq. (5), §3, Tables 1 and 2",
    url="https://arxiv.org/abs/1812.04140",
    quote="This paper presents the implementation of a physical pendulum for the physics laboratory using mainly a "
    "bar and a disc mounted on it, which can be moved along this bar … I = ⅓ m_b L² + m_d (L_y)² + ½ m_d R² … "
    "with the chronometer we record three times the time of 10 oscillations for the physical pendulum varying the "
    "length at which the disc is placed L_y … Bar Long = 1 1.333 … Disk Radius= 0.05 1.611 … 0.95: 18.84, 18.76, "
    "18.80; Period T [s] 1.88",
)

#: The page's rig, written out by hand: a rod of 1 m and 0.5 kg, a disc of 3 kg
#: and 35 cm radius with its centre 50 cm below the pivot, let go at 20°.
_ROD_M = 1.0
_ROD_KG = 0.5
_DISC_KG = 3.0
_RADIUS_M = 0.35
_AT_M = 0.5
_START_DEG = 20.0
#: Estupiñán et al.'s bar and disc (their Table 1), the disc at 95 cm, their three timings of ten swings there.
_BAR_KG = 1.333
_BAR_DISC_KG = 1.611
_BAR_RADIUS_M = 0.05
_BAR_AT_M = 0.95
_BAR_TIMES_S = (18.84, 18.76, 18.80)
#: A swing small enough that their unstated amplitude does not matter: 5° adds 0.05 % to a period.
_BAR_START_DEG = 5.0
#: Seconds of a run that hold the turning points a case reads.
_RUN_S = 5.0


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's rig, the left disc free and
    the right one clamped, the clutch acting at once, and what the case changes."""
    out: dict[str, float | str] = {
        "rod_m": _ROD_M,
        "rod_kg": _ROD_KG,
        "disc_kg": _DISC_KG,
        "radius_m": _RADIUS_M,
        "at_m": _AT_M,
        "shape": "disc",
        "start_deg": _START_DEG,
        "left": "free",
        "right": "clamped",
        "wait": "now",
    }
    out.update(values)
    return out


def _rig(setting: dict[str, float | str]) -> engine.Rig:
    return engine.Rig(
        rod_m=float(setting["rod_m"]),
        rod_kg=float(setting["rod_kg"]),
        disc_kg=float(setting["disc_kg"]),
        radius_m=float(setting["radius_m"]),
        at_m=float(setting["at_m"]),
        shape=str(setting["shape"]),
        start_deg=float(setting["start_deg"]),
    )


_POINT = _setting(rod_kg=0.0)
_HEAVY_ROD = _setting(at_m=_ROD_M)
_PAGE = _setting()
_TIED = _setting(rod_kg=0.0, shape="ring")
_BOTTOM = _setting(wait="bottom", lever="left")
_LAB = _setting(
    rod_kg=_BAR_KG,
    disc_kg=_BAR_DISC_KG,
    radius_m=_BAR_RADIUS_M,
    at_m=_BAR_AT_M,
    start_deg=_BAR_START_DEG,
    left="clamped",
)


def _period(setting: dict[str, float | str], clamped: bool) -> float:
    """The first period the engine's turning points give, the pendulum let go as the page lets it go."""
    return engine.periods(engine.run(_rig(setting), clamped, _RUN_S).events)[0]


def _large(length_m: float, amplitude_deg: float) -> float:
    """Wikipedia's ``T = 4K(sin²(θ_max/2))·√(I_O/(m·g·r⊕))``, ``I_O/(m·r⊕)`` the equivalent length."""
    return 4 * elliptic_k_by_sum(math.sin(math.radians(amplitude_deg) / 2)) * math.sqrt(length_m / G)


def _clamped_by_hand() -> float:
    """The rod's ``ml²/12 + m(L/2)²`` and the disc's ``½MR² + M·d²`` about the
    pivot, over the masses times their distances, ``m·L/2 + M·d``."""
    inertia = _ROD_KG * _ROD_M**2 / 12 + _ROD_KG * (_ROD_M / 2) ** 2 + _DISC_KG * _RADIUS_M**2 / 2 + _DISC_KG * _AT_M**2
    return _large(inertia / (_ROD_KG * _ROD_M / 2 + _DISC_KG * _AT_M), _START_DEG)


def _bottom_by_hand() -> float:
    """``I_f·θ' = I_k·θ'′`` at the bottom: the swing keeps ``I_f/I_k`` of its
    ``1 − cos A``, the moments of inertia from the list and Steiner's ``M·d²``."""
    free = _ROD_KG * _ROD_M**2 / 3 + _DISC_KG * _AT_M**2
    clamped = free + _DISC_KG * _RADIUS_M**2 / 2
    return math.degrees(math.acos(1 - free / clamped * (1 - math.cos(math.radians(_START_DEG)))))


def _bottom_measured() -> float:
    """The page's free pendulum with the clutch set to close at the bottom as
    it is let go: the first turning point after it closed."""
    r = engine.run(_rig(_BOTTOM), False, _RUN_S, (0.0,), "bottom")
    closed = next(t for t, kind, _ in r.events if kind == "clamp")
    return next(abs(v) for t, kind, v in r.events if kind == "turn" and t > closed)


CASES: tuple[Case, ...] = (
    Case(
        key="point",
        unit="s",
        # The disc 50 cm down on a rod without mass, free: 4·K(sin 10°)·√(0.5 m/g) = 1.4296 s, as a simple pendulum.
        expected=lambda: _large(_AT_M, _START_DEG),
        measured=lambda: _period(_POINT, False),
        # Runge–Kutta at 1 ms against the sum: some 10⁻¹² apart.
        tolerance=1e-9,
        sources=(_SIMPLE, _LARGE, _FREE),
        setting=_POINT,
    ),
    Case(
        key="heavy",
        unit="s",
        # The free disc at the end of the 1 m rod: ℓ_eq = (1 + 0.5/9)/(1 + 0.5/6) m = 0.9744 m, 1.9957 s at 20°.
        expected=lambda: _large(
            _ROD_M * (1 + _ROD_KG / (3 * _DISC_KG)) / (1 + _ROD_KG / (2 * _DISC_KG)),
            _START_DEG,
        ),
        measured=lambda: _period(_HEAVY_ROD, False),
        tolerance=1e-9,
        sources=(_HEAVY, _LARGE, _FREE),
        setting=_HEAVY_ROD,
    ),
    Case(
        key="clamped",
        unit="s",
        # 1/24 + 1/8 + 0.18375 + 0.75 = 1.10042 kg·m² over 1.75 kg·m: 0.6288 m, 1.6032 s at 20°.
        expected=_clamped_by_hand,
        measured=lambda: _period(_PAGE, True),
        tolerance=1e-9,
        sources=(_DISC_ON_ROD, _COMPOUND, _LARGE),
        setting=_PAGE,
    ),
    Case(
        key="wheel",
        unit="",
        # A wheel of 35 cm radius 50 cm down, tied against free: √((0.25 + 0.1225)/0.25) = 1.2207.
        expected=lambda: math.sqrt((_DISC_KG * _AT_M**2 + _DISC_KG * _RADIUS_M**2) / (_DISC_KG * _AT_M**2)),
        measured=lambda: _period(_TIED, True) / _period(_TIED, False),
        # Both swing 20°, so the large swing's factor is the same in both and drops out.
        tolerance=1e-9,
        sources=(_WHEEL, _LIST, _LARGE),
        setting=_TIED,
    ),
    Case(
        key="bottom",
        unit="°",
        # 1 − cos 20° = 0.060307, times I_f/I_k = 0.91667/1.10042 = 0.83302: 0.050237, 18.238°.
        expected=_bottom_by_hand,
        measured=_bottom_measured,
        # The clutch's moment found by halving within a step, the steps' own error: 10⁻⁹ is far above both.
        tolerance=1e-9,
        sources=(_MOMENTUM, _STICK, _LIST, _STEINER),
        derived=True,
        setting=_BOTTOM,
    ),
    Case(
        key="bar",
        unit="s",
        # Their three timings of ten swings, 18.84, 18.76 and 18.80 s: 1.880 s a swing; the model 1.867 s, 0.7 % short.
        expected=lambda: sum(_BAR_TIMES_S) / (10 * len(_BAR_TIMES_S)),
        measured=lambda: _period(_LAB, True),
        # Their timings at one place spread by up to 3.4 % (at 32 cm), and their own fit puts g 2.85 % low, 1.4 %
        # on a period; 2 % is allowed.
        tolerance=0.02,
        sources=(_BAR, _DISC_ON_ROD, _COMPOUND),
        setting=_LAB,
    ),
)
