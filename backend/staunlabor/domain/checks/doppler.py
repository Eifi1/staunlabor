"""Doppler and the sonic boom, checked: the pitch from a car coming straight
at the listener and going straight away, the ratio of the two, the horn's own
pitch from the closest point, the cone the fronts touch above the speed of
sound, and when it reaches a listener beside the road.

What is measured is what the page computes through its port
(``simulate/doppler.ts``): the pitch the listener hears at a time, found from
the time of arrival (:func:`heard`), the figures it prints (:func:`figures`),
and the fronts it draws (:func:`fronts`). The expected values are the
sources' formulas applied by hand, never the engine's own closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import doppler as engine

_GENERAL = Source(
    cite="Wikipedia, “Doppler effect”, §General",
    url="https://en.wikipedia.org/wiki/Doppler_effect",
    quote="The relationship between observed frequency f and emitting frequency f₀ of a wave propagating through a "
    "medium is given by: f = ((vₘ ± vᵣ)/(vₘ ∓ vₛ)) f₀ … vₛ is the speed of the wave source relative to the "
    "medium. In the formula, vₛ is subtracted from vₘ if the source is moving towards the receiver, and added if "
    "moving away.",
)
_SEVEN_TENTHS = Source(
    cite="Wikipedia, “Doppler effect”, §General, the gallery's second animation",
    url="https://en.wikipedia.org/wiki/Doppler_effect",
    quote="However, now the sound source is moving with a speed υₛ = 0.7 c. … An observer in front of the source "
    "will hear a higher frequency f = (c + 0)/(c – 0.7c) f₀ = 3.33 f₀ and an observer behind the source will hear "
    "a lower frequency f = (c − 0)/(c + 0.7c) f₀ = 0.59 f₀.",
)
_DOBSON = Source(
    cite="Wikipedia, “Doppler effect”, §Applications, Sirens",
    url="https://en.wikipedia.org/wiki/Doppler_effect",
    quote="In other words, if the siren approached the observer directly, the pitch would remain constant, at a "
    "higher than stationary pitch, until the vehicle hit them, and then immediately jump to a new lower pitch.",
)
_PERPENDICULAR = Source(
    cite="Wikipedia, “Doppler effect”, §General",
    url="https://en.wikipedia.org/wiki/Doppler_effect",
    quote="Thereafter, there is a monotonic decrease in the observed frequency as it gets closer to the observer, "
    "through equality when it is coming from a direction perpendicular to the relative motion (and was emitted at "
    "the point of closest approach; but when the wave is received, the source and observer will no longer be at "
    "their closest), and a continued monotonic decrease as it recedes from the observer.",
)
_SIREN = Source(
    cite="Wikipedia, “Doppler effect”, §Applications, Sirens",
    url="https://en.wikipedia.org/wiki/Doppler_effect",
    quote="Because the vehicle passes by the observer, the radial speed does not remain constant, but instead "
    "varies as a function of the angle between his line of sight and the siren's velocity: v_radial = vₛ cos(θ) "
    "where θ is the angle between the object's forward velocity and the line of sight from the object to the "
    "observer.",
)
_MACH_ANGLE = Source(
    cite="Wikipedia, “Mach wave”, §Mach angle",
    url="https://en.wikipedia.org/wiki/Mach_wave",
    quote="A Mach wave propagates across the flow at the Mach angle μ, which is the angle formed between the Mach "
    "wave wavefront and a vector that points opposite to the vector of motion. It is given by μ = arcsin(1/M), "
    "where M is the Mach number.",
)
_CONE = Source(
    cite="Wikipedia, “Sonic boom”, §Causes (the Mach cone)",
    url="https://en.wikipedia.org/wiki/Sonic_boom",
    quote="The half-angle α between the direction of flight and the shock wave is given by: sin α = v_sound/v_object, "
    "where v_sound/v_object is the inverse 1/Ma of the plane's Mach number Ma = v_object/v_sound. Thus the faster "
    "the plane travels, the finer and more pointed the cone is.",
)
_NOTHING_UNTIL = Source(
    cite="Wikipedia, “Sonic boom”, the lead's figure",
    url="https://en.wikipedia.org/wiki/Sonic_boom",
    quote="A sonic boom produced by an aircraft moving at M=2.92, calculated from the cone angle of 20 degrees. "
    "Observers hear nothing until the shock wave, on the edges of the cone, crosses their location.",
)

_C = engine.SOUND_M_S
_F = engine.HORN_HZ
#: The source's 0.7 c, the listener standing on the road ahead: what comes at
#: them comes straight at them, and what goes, straight away.
_HEAD_ON = engine.Pass(speed_m_s=0.7 * _C, distance_m=0.0)
#: Half a second before the car reaches the listener and after: 120 m away.
_BEFORE_S = -0.5
_AFTER_S = 0.5
#: The page's car: 100 km/h, the listener 20 m from the road.
_EXHIBIT = engine.Pass()
#: Half again the speed of sound, the listener 20 m from the road.
_FAST = engine.Pass(speed_m_s=1.5 * _C)
#: When the cone is read off the fronts: the car 129 m on, still on the page's
#: road, its fronts out to 343 m.
_CONE_AT_S = 0.25
_CONE_REACH_M = 343.0


def _general(v_source: float, towards: bool) -> float:
    """The source's formula with the receiver at rest (vᵣ = 0): vₛ subtracted
    from vₘ if the source moves towards the receiver, added if away."""
    return (_C + 0.0) / (_C - v_source if towards else _C + v_source) * _F


def _head_on(t_s: float) -> float:
    """What the page's listener on the road hears at ``t_s``: one bit, its pitch."""
    (bit,) = engine.heard(_HEAD_ON, t_s)
    return bit.hz


def _cone_off_the_fronts() -> float:
    """The cone's half-angle as the page's fronts draw it: each front's radius
    over its centre's distance behind the car is the sine of the angle at which
    the line from the car's tip touches it. The oldest front drawn."""
    car = engine.position_m(_FAST, _CONE_AT_S)
    centre, radius = engine.fronts(_FAST, _CONE_AT_S, _CONE_REACH_M)[-1]
    return math.degrees(math.asin(radius / (car - centre)))


def _first_heard_s() -> float:
    """When the page's listener first hears anything: the earliest time with a
    bit arriving, by bisection between the car passing them and a second on."""
    return bisect(lambda t: not engine.emitted_s(_FAST, t), 0.0, 1.0, 200)


def _boom_by_cone_s() -> float:
    """The cone's edge leaves the car's tip at α behind it, sin α = c/v: it
    reaches a listener at d from the road when the car is d/tan α beyond them."""
    alpha = math.asin(_C / _FAST.speed_m_s)
    return _FAST.distance_m / math.tan(alpha) / _FAST.speed_m_s


def _setting(p: engine.Pass, at_s: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the car's speed, the horn, where the
    listener stands, and the moment the clock stops at, if any."""
    out: dict[str, float | str] = {"speed_m_s": p.speed_m_s, "tone_hz": p.tone_hz, "distance_m": p.distance_m}
    if at_s is not None:
        out["at_s"] = at_s
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="approach",
        unit="Hz",
        expected=lambda: _general(0.7 * _C, towards=True),
        measured=lambda: _head_on(_BEFORE_S),
        # One square root and a quotient: the last bits.
        tolerance=1e-12,
        sources=(_GENERAL, _SEVEN_TENTHS, _DOBSON),
        setting=_setting(_HEAD_ON, _BEFORE_S),
    ),
    Case(
        key="recede",
        unit="Hz",
        expected=lambda: _general(0.7 * _C, towards=False),
        measured=lambda: _head_on(_AFTER_S),
        # As above.
        tolerance=1e-12,
        sources=(_GENERAL, _SEVEN_TENTHS, _DOBSON),
        setting=_setting(_HEAD_ON, _AFTER_S),
    ),
    Case(
        key="ratio",
        unit="",
        expected=lambda: _general(_EXHIBIT.speed_m_s, towards=True) / _general(_EXHIBIT.speed_m_s, towards=False),
        measured=lambda: (lambda shown: shown.ratio)(engine.figures(_EXHIBIT)),
        tolerance=1e-12,
        sources=(_GENERAL,),
        derived=True,
        setting=_setting(_EXHIBIT),
    ),
    Case(
        key="perpendicular",
        unit="Hz",
        expected=lambda: _F,
        measured=lambda: engine.heard(_EXHIBIT, _EXHIBIT.distance_m / _C)[0].hz,
        # At d/c the bit heard left the horn at the closest point, but for the
        # rounding of c²t² − d².
        tolerance=1e-12,
        sources=(_PERPENDICULAR, _SIREN),
        derived=True,
        setting=_setting(_EXHIBIT, _EXHIBIT.distance_m / _C),
    ),
    Case(
        key="cone",
        unit="°",
        expected=lambda: math.degrees(math.asin(1 / 1.5)),
        measured=_cone_off_the_fronts,
        # The fronts' centres and radii are products of whole steps of 0.04 s:
        # a few last bits.
        tolerance=1e-12,
        sources=(_MACH_ANGLE, _CONE),
        setting=_setting(_FAST, _CONE_AT_S),
    ),
    Case(
        key="boom",
        unit="s",
        expected=_boom_by_cone_s,
        measured=_first_heard_s,
        # Bisection to the last bit; where the arrival's quadratic first has a
        # root, its discriminant is known to a few last bits of c²v²t².
        tolerance=1e-12,
        sources=(_CONE, _NOTHING_UNTIL),
        derived=True,
        setting=_setting(_FAST, 0.0435),
    ),
)
