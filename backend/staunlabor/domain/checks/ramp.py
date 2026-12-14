"""Galileo's bells, checked: Galileo's quarter of the channel in half the time;
the distances in equal times as the odd numbers; a solid ball rolling on a
flat track at five sevenths of the slope's pull, and less in a groove (derived:
the radius it rolls on); the even beat's interval from the constant
acceleration's distance; and the ball pushed up from the foot, passing the top
bell on its way up.

The task's references were written from memory and held: Galileo's quarter
and his odd numbers are in the *Discorsi*'s third day (Crew and de Salvio's
translation, read on Wikisource); ``a = (5/7)·g·sin α`` is Wikipedia's
``a = g·sin θ/(1 + (r_g/r)²)`` with a solid ball's ``I = (2/5)·m·r²``. The
groove's ``r_c = √(r² − (w/2)²)`` is stated by no source read: the case is
``derived`` and says the step. Settle's re-enactment of 1961 (*Science* 133,
19–23) could not be read; Wikipedia says of it only that the results'
precision "was consistent with Galileo's report", which no number here rests on.

There is no time loop: the page draws the browser port (``simulate/ramp.ts``),
held to this engine by ``engine-cases.json``, and what is measured here is the
engine the port copies: :func:`rings`, :func:`place_m`,
:func:`acceleration_m_s2` and :func:`intervals_s`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import galileo_ramp as engine

_URL_DISCORSI = "https://en.wikisource.org/wiki/Dialogues_Concerning_Two_New_Sciences/Third_Day"
_CITE_DISCORSI = (
    "G. Galilei, Dialogues Concerning Two New Sciences (1638), transl. H. Crew and A. de Salvio (1914), "
    "Third Day, Naturally Accelerated Motion"
)
_URL_SUVAT = "https://en.wikipedia.org/wiki/Equations_of_motion"

_QUARTER = Source(
    cite=f"{_CITE_DISCORSI}, Salviati after Theorem II, Corollary I [212–213]",
    url=_URL_DISCORSI,
    quote="Having performed this operation and having assured ourselves of its reliability, we now rolled the ball "
    "only one-quarter the length of the channel; and having measured the time of its descent, we found it precisely "
    "one-half … in such experiments, repeated a full hundred times, we always found that the spaces traversed were "
    "to each other as the squares of the times, and this was true for all inclinations of the plane",
)
_SETTLE = Source(
    cite="Wikipedia, “Two New Sciences”, §Reactions by commentators, Koyré’s thoughts, citing T. B. Settle, Science 133 "
    "(1961) 19–23",
    url="https://en.wikipedia.org/wiki/Two_New_Sciences",
    quote="The experiments on falling bodies (actually rolling balls) were replicated using the methods described by "
    "Galileo, and the precision of the results was consistent with Galileo's report.",
)
_ODD_DISCORSI = Source(
    cite=f"{_CITE_DISCORSI}, Theorem II, Proposition II, Corollary I",
    url=_URL_DISCORSI,
    quote="Hence it is clear that if we take any equal intervals of time whatever, counting from the beginning of "
    "the motion, such as AD, DE, EF, FG, in which the spaces HL, LM, MN, NI are traversed, these spaces will bear "
    "to one another the same ratio as the series of odd numbers, 1, 3, 5, 7",
)
_ODD_WIKI = Source(
    cite="Wikipedia, “Galileo's law of odd numbers”, the lead",
    url="https://en.wikipedia.org/wiki/Galileo%27s_law_of_odd_numbers",
    quote="Galileo's law of odd numbers states that the distance covered by a falling object in successive equal "
    "time intervals is linearly proportional to the odd numbers. That is, if a body falling from rest covers a "
    "certain distance during an arbitrary time interval, it will cover 1, 3, 5, 7, etc. times that distance in the "
    "subsequent time intervals of the same length.",
)
_ROLLING = Source(
    cite="Wikipedia, “Rolling”, §Forces and acceleration",
    url="https://en.wikipedia.org/wiki/Rolling",
    quote="r_g = √(I/m) … In the specific case of an object rolling in an inclined plane which experiences only "
    "static friction, normal force and its own weight, (air drag is absent) the acceleration in the direction of "
    "rolling down the slope is: a = g sin(θ)/(1 + (r_g/r)²)",
)
_RADIUS = Source(
    cite="Wikipedia, “Rolling”, §Forces and acceleration",
    url="https://en.wikipedia.org/wiki/Rolling",
    quote="r_g/r is specific to the object shape and mass distribution, it does not depend on scale or density. "
    "However, it will vary if the object is made to roll with different radiuses; for instance, it varies between "
    "a train wheel set rolling normally (by its tire), and by its axle.",
)
_SOLID = Source(
    cite="Wikipedia, “List of moments of inertia”, solid sphere (citing Serway, Physics for Scientists and Engineers)",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid sphere (ball) of radius r and mass m. … I = 2/5 m r²",
)
_DISTANCE = Source(
    cite="Wikipedia, “Equations of motion”, §Constant translational acceleration in a straight line (SUVAT)",
    url=_URL_SUVAT,
    quote="s = displacement, u = initial velocity, v = final velocity, a = acceleration, t = time. … v = u + at [1] "
    "s = ut + ½at² [2] … v² = u² + 2as [4]",
)
_UPWARD = Source(
    cite=f"{_CITE_DISCORSI}, Scholium after Problem IX, Proposition XXIII [243]",
    url=_URL_DISCORSI,
    quote="for in the case of planes which slope downwards there is already present a cause of acceleration, while "
    "on planes sloping upward there is retardation",
)

#: The page's track: 2 m at 2°, a solid ball 4 cm across on a flat track.
_RAMP = engine.Ramp()

#: The track's numbers written out again from the page's words, not taken from
#: the engine: the slope, the length, the ball's radius.
_ALPHA_DEG = 2.0
_L_M = 2.0
_R_M = 0.02
#: A solid ball's I/(m·r²).
_SOLID_K = 2 / 5
#: The page's six bells; the third, spaced for an even beat, stands at a quarter.
_BELLS = 6
_QUARTER_BELL = 2
#: The groove the case sets: half the ball's diameter wide.
_GROOVE_M = 0.02


def _a_hand(groove_m: float = 0.0) -> float:
    """a = g·sin α/(1 + (r_g/r_c)²), r_g² = (2/5)·r², r_c = √(r² − (w/2)²)."""
    rc_squared = _R_M**2 - (groove_m / 2) ** 2
    return G * math.sin(math.radians(_ALPHA_DEG)) / (1 + _SOLID_K * _R_M**2 / rc_squared)


def _run_hand() -> float:
    """From s = ut + ½at² with u = 0: the whole length L after T = √(2L/a)."""
    return math.sqrt(2 * _L_M / _a_hand())


def _even() -> tuple[float, ...]:
    return engine.even_bells(_RAMP, _BELLS)


def _quarter_measured() -> float:
    """The third of six bells spaced for an even beat stands a quarter down the
    track: its ring, over the whole run's."""
    bell = engine.rings(_RAMP, _even())[_QUARTER_BELL]
    return bell.time_s / engine.run_s(_RAMP)


def _odd_measured() -> float:
    """The distance the ball covers in the fourth of six equal times, over the first."""
    step = engine.run_s(_RAMP) / _BELLS
    first = engine.place_m(_RAMP, step)
    fourth = engine.place_m(_RAMP, 4 * step) - engine.place_m(_RAMP, 3 * step)
    return fourth / first


def _push_hand() -> float:
    """Pushed at the foot with u = √(2aL), so that v² = u² − 2aL leaves nothing at
    the top; the top bell, L/36 below the top, is L − L/36 up from the foot:
    L − L/36 = ut − ½at², the earlier root."""
    a = _a_hand()
    u = math.sqrt(2 * a * _L_M)
    climb = _L_M - _L_M / _BELLS**2
    return (u - math.sqrt(u * u - 2 * a * climb)) / a


def _push_measured() -> float:
    """Pushed: the top bell's first ring, on the way up."""
    return next(r.time_s for r in engine.rings(_RAMP, _even(), pushed=True) if r.bell == 0)


def _setting(groove_m: float = 0.0, spacing: str = "even", run: str = "release") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's slope and track, the groove,
    six bells spaced for an even beat (or evenly) and the ball let go or pushed."""
    return {
        "angle_deg": _RAMP.angle_deg,
        "length_m": _RAMP.length_m,
        "groove_m": groove_m,
        "count": _BELLS,
        "spacing": spacing,
        "run": run,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="",
        # A quarter of the length in half the time: √(1/4) = 1/2.
        expected=lambda: 1 / 2,
        measured=_quarter_measured,
        # One square root over another: rounding only.
        tolerance=1e-12,
        sources=(_QUARTER, _SETTLE),
        setting=_setting(),
    ),
    Case(
        key="odd",
        unit="",
        # The fourth of equal times over the first: 7.
        expected=lambda: 7.0,
        measured=_odd_measured,
        # Differences of ½at²: rounding only.
        tolerance=1e-12,
        sources=(_ODD_DISCORSI, _ODD_WIKI),
        setting=_setting(),
    ),
    Case(
        key="rolling",
        unit="m/s²",
        # 9.80665 · sin 2° · 5/7 = 0.24446 m/s².
        expected=_a_hand,
        measured=lambda: engine.acceleration_m_s2(_RAMP),
        # The same sine and division: rounding only.
        tolerance=1e-12,
        sources=(_ROLLING, _SOLID),
        setting=_setting(spacing="equal"),
    ),
    Case(
        key="groove",
        unit="m/s²",
        # r_c² = r² − (w/2)² = ¾·r²: 9.80665 · sin 2° · 15/23 = 0.22320 m/s².
        expected=lambda: _a_hand(_GROOVE_M),
        measured=lambda: engine.acceleration_m_s2(engine.Ramp(groove_m=_GROOVE_M)),
        # As above.
        tolerance=1e-12,
        sources=(_RADIUS, _ROLLING, _SOLID),
        derived=True,
        setting=_setting(groove_m=_GROOVE_M, spacing="equal"),
    ),
    Case(
        key="beat",
        unit="s",
        # T = √(2·2 m/0.24446 m/s²) = 4.0451 s, a sixth of it 0.6742 s.
        expected=lambda: _run_hand() / _BELLS,
        measured=lambda: engine.intervals_s(_RAMP, _even())[3],
        # Two square roots and a difference: rounding only.
        tolerance=1e-12,
        sources=(_DISTANCE, _QUARTER, _ROLLING),
        setting=_setting(),
    ),
    Case(
        key="push",
        unit="s",
        # 5/6 of the climb's T: 3.3709 s.
        expected=_push_hand,
        measured=_push_measured,
        # u² − 2a(L − L/36) is a difference of two near numbers, 36 times
        # smaller than either: some 10⁻¹⁴ of rounding.
        tolerance=1e-12,
        sources=(_DISTANCE, _UPWARD),
        setting=_setting(run="push"),
    ),
)
