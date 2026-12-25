"""Voices across the lake, checked: where the shadow begins, against the closed form Pridmore-Brown and Ingard give for a
constant temperature gradient (NACA TN 3494, equation 4); the wind that bends sound as a lapse of 7.5 °C a kilometre
does, against Wikipedia's 4 m/s a kilometre; the two ways through even air, against Klug's direct and ground reflected
sound; the steepest ray that stays in the layer, against Snell's law with its speeds; how high the shadow reaches at the
far shore, against a circle and its tangent; and what staying in the layer gains (both derived).

The report was read from NASA's scan; its equations were read from the page's picture. Klug's paper (NASA N91-16696) and
that of McBride and others (N91-16703) were read in full. Reynolds's paper of 1876 was not read; what the page says of
him is quoted in Acoustics Today, spring 2006, which was read. Lamancusa's lecture notes, which Wikipedia cites for the
radius, are no longer there.

The expected values are worked out here from the sources' formulas, never with the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sound_refraction as engine

_NACA = "D. C. Pridmore-Brown, U. Ingard, “Sound Propagation into the Shadow Zone in a Temperature-Stratified "
_NACA += "Atmosphere above a Plane Boundary”, NACA Technical Note 3494 (1955)"
_NACA_URL = "https://ntrs.nasa.gov/citations/19930084354"

_SHADOW = Source(
    cite=f"{_NACA}, p. 6, eq. (4)",
    url=_NACA_URL,
    quote="If the receiver is located at a height z on the shadow boundary, then the horizontal distance from source to "
    "receiver is r₀ = r(h) + r(z) … For a constant temperature gradient β, c(z) = c₀[1 − (βz/T₀)]^1/2 and r(h) = "
    "(T₀/β)[sin⁻¹√(βh/T₀) + √((βh/T₀)(1 − βh/T₀))] ≈ 2√(T₀h/β)",
)
_GRAZE = Source(
    cite=f"{_NACA}, p. 5",
    url=_NACA_URL,
    quote="Those rays which just graze the earth, that is, which have zero slope at z = 0, then define a bounding "
    "surface (in three dimensions) separating the sound region from the shadow region.",
)
_SNELL = Source(
    cite=f"{_NACA}, p. 5",
    url=_NACA_URL,
    quote="A = c(z)/cos θ, which is Snell's law. … The integration of this equation yields circular paths for a constant "
    "velocity gradient",
)
_SHEAR = Source(
    cite="Wikipedia, “Speed of sound”, §Effects due to wind shear",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="Wind shear of 4 m/(s · km) can produce refraction equal to a typical temperature lapse rate of 7.5 °C/km.",
)
_AIR = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="c_air ≈ 331.32 m/s × √(1 + θ/273.15)",
)
_KLUG = Source(
    cite="H. Klug, “Meteorological Effects on Long-Range Outdoor Sound Propagation”, NASA N91-16696 (1990), §IV",
    url="https://ntrs.nasa.gov/citations/19910007383",
    quote="While for the ‘unstable’ measurement direct and ground reflected sound arrive almost at the same time, a lot of "
    "ground reflected pulses with enhanced pressure levels are observed for the ‘stable’ measurement yielding a signal of "
    "more than 10 ms length.",
)
_LOUDER = Source(
    cite="H. Klug, “Meteorological Effects on Long-Range Outdoor Sound Propagation”, NASA N91-16696 (1990), §IV",
    url="https://ntrs.nasa.gov/citations/19910007383",
    quote="A ray tracing simulation for the 825 m measurement under stable conditions (Fig. 6 d) is shown in Fig. 7. "
    "Multiple reflections at the ground and focussing effects … should result in larger sound pressure levels. Indeed, the "
    "sound pressure level is increased about 10 dB for the stronger sound speed gradient.",
)

#: The page's air at the water, K, its layer, m, and the caller's and the listener's head, m.
_T0 = 288.15
_LAYER = 10.0
_HEAD = 1.6
#: The air's speed of sound at the water and at the top of a layer one kelvin warmer or colder, m/s.
_C0 = 331.3 * math.sqrt(_T0 / 273.15)
_WARM = 331.3 * math.sqrt((_T0 + 1) / 273.15)
_COLD = 331.3 * math.sqrt((_T0 - 1) / 273.15)


def _reach(height: float) -> float:
    """The source's ``r(h)`` for a kelvin on ten metres."""
    beta = 1 / _LAYER
    part = beta * height / _T0
    return _T0 / beta * (math.asin(math.sqrt(part)) + math.sqrt(part * (1 - part)))


def _climb() -> float:
    """The grazing ray's circle, touching the water, up to the layer's top, and its tangent on from there."""
    radius = _C0 * _LAYER / (_C0 - _COLD)
    touch = math.sqrt(2 * radius * _HEAD - _HEAD**2)
    out = math.sqrt(2 * radius * _LAYER - _LAYER**2)
    return _LAYER + (800 - touch - out) * out / (radius - _LAYER)


def _flattest() -> float:
    """The slope at the mouth of the ray that turns at the layer's very top, by Snell's law."""
    at_mouth = _C0 + (_WARM - _C0) * _HEAD / _LAYER
    return math.acos(at_mouth / _WARM)


def _setting(**values: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {"warmer_k": 1.0, "wind_m_s": 0.0, "distance_m": 800.0, "ear_m": _HEAD}
    out.update(values)
    return out


def _figures(**values: float) -> engine.NightsoundFigures:
    return engine.figures(engine.Setup(**values))


CASES: tuple[Case, ...] = (
    Case(
        key="shadow",
        unit="m",
        # Twice r(1.6 m) with 1 K on 10 m: 271.6 m.
        expected=lambda: 2 * _reach(_HEAD),
        measured=lambda: _figures(warmer_k=-1.0, distance_m=500.0).shadow_m or 0.0,
        # The page lets the speed, not the temperature, change evenly: half a thousandth.
        tolerance=1e-3,
        sources=(_SHADOW, _GRAZE),
        setting=_setting(warmer_k=-1.0, distance_m=500.0),
    ),
    Case(
        key="shear",
        unit="m/s",
        # 4 m/s a kilometre of height against 7.5 °C a kilometre, here 0.075 °C on the layer's ten metres.
        expected=lambda: 4.0,
        measured=lambda: -1000 * _figures(warmer_k=-0.075).gradient,
        # The source's 4 is a whole number; the speed at 15 °C falls 4.43 m/s with 7.5 °C.
        tolerance=0.12,
        sources=(_SHEAR,),
        setting=_setting(warmer_k=-0.075),
    ),
    Case(
        key="even",
        unit="",
        # Direct and reflected by the water: two.
        expected=lambda: 2.0,
        measured=lambda: float(_figures(warmer_k=0.0).ways),
        # A count.
        tolerance=0.0,
        sources=(_KLUG,),
        setting=_setting(warmer_k=0.0),
    ),
    Case(
        key="limit",
        unit="°",
        # cos θ = c(1.6 m)/c(10 m) = 340.367/340.863: 3.09°.
        expected=lambda: math.degrees(_flattest()),
        measured=lambda: _figures().limit_deg or 0.0,
        # The same law by another hand; an arc cosine near 1 loses some last digits.
        tolerance=1e-9,
        sources=(_SNELL, _AIR),
        setting=_setting(),
    ),
    Case(
        key="climb",
        unit="m",
        # The circle of 5758 m touches the water 136 m out, is ten metres up 339 m further, then runs straight: 29.2 m.
        expected=_climb,
        measured=lambda: _figures(warmer_k=-1.0).climb_m or 0.0,
        # A circle and its tangent against the engine's chain of arcs.
        tolerance=1e-9,
        sources=(_SNELL, _GRAZE),
        derived=True,
        setting=_setting(warmer_k=-1.0),
    ),
    Case(
        key="gain",
        unit="dB",
        # 10·log(800 · sin 3.09° / 10) = 6.35 dB.
        expected=lambda: 10 * math.log10(800 * math.sin(_flattest()) / _LAYER),
        measured=lambda: _figures().gain_db or 0.0,
        tolerance=1e-9,
        sources=(_SNELL, _LOUDER),
        derived=True,
        setting=_setting(),
    ),
)
