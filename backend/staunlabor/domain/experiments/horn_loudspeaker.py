"""A funnel in front of a mouth (the page ``megaphone``).

**What is modelled**: sound of one pitch runs through a pipe of 4 cm, the mouth, to its open end, once into the free air and once
into a funnel, a straight cone or one that flares exponentially. Two things follow. At the bare end most of a low tone is thrown back
into the pipe, and the funnel lets more of it out; and the funnel's wide end bundles what comes out. H. F. Olson, *Elements of
Acoustical Engineering* (Van Nostrand, 1940), has the parts: the air's load on a piston in a wall (eqs. 5.10 to 5.12, resistance
``1 − J₁(2ka)/(ka)`` in units of ``ρc``), which he puts at a horn's mouth as "usually assumed" (section 5.19); the piston's beam
``2J₁(x)/x`` with ``x = ka·sin θ`` (2.28); the throat's impedance of both horns (5.50 and 5.53). B. Kolbrek ("Horn Theory: An
Introduction", part 1, *audioXpress*, 2008) names the same two effects, "loading of the driver" and "directivity control", gives
Webster's equation with its assumptions, and the exponential horn's cutoff ``f = m·c/(4π)``.

**How**: with ``r(x)`` the funnel's radius, ``Q = r·p`` obeys ``Q″ + β²·Q = 0`` in both shapes, ``β = k`` in the cone and
``β² = k² − m²/4`` in the flared one. One step from the wide end, where the piston's load is known, to the narrow one gives pressure
and flow there. Of a wave that meets the load ``R + jX`` the share ``4R/((1 + R)² + X²)`` gets out. Straight ahead and far off a piston
is as loud as its flow is large, so the gain is the ratio of the flows.

**Derived here**: that form of the solution, and the split of the gain into load (the ratio of the powers sent out) and aim (the rest);
that a funnel which lets everything out carries half the ratio of the openings, ``b/(2a)``, times as far where the wave is long
against the lips and short against the funnel's opening, and ``b/a`` times where it is short against both.

**Assumed**: the mouth's size, 4 cm across; that the sound comes to the lips once and what is thrown back is lost in the throat; that
mouth and funnel each sit in a wall, so nothing is said of what goes backwards; and that sound pressure falls off as one over the
distance, so "three times the pressure" is "three times as far".

**Left out**: the resonances of throat and mouth, which make the vowels and which a funnel shifts; the gap between face and funnel;
walls that give way; sound across the funnel, which counts where it is wide against the wave; wind, ground, noise, the air's own loss.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of sound at 20 °C, m/s, and the radius of the mouth, m.
SOUND_M_S = 343.0
MOUTH_M = 0.02
SHAPES = ("cone", "flared")
#: The settings' ends: Hz, the wide opening's diameter and the funnel's length, cm, and the angle off the axis, degrees.
PITCH_HZ = (100.0, 4000.0)
OPENING_CM = (6.0, 40.0)
LENGTH_CM = (20.0, 100.0)
ANGLE_DEG = (0.0, 90.0)
#: Where J₁ first is naught: the edge of the beam.
EDGE = 3.8317059702075125
#: Equal steps round half a turn for Bessel's integral, and over a quarter turn (Simpson) for Struve's.
TURN_STEPS = 64
QUARTER_STEPS = 200


@dataclass(frozen=True)
class Funnel:
    """The funnel's shape, its wide opening's diameter and its length, cm, the pitch, Hz, and where the listener stands, degrees
    off the axis."""

    shape: str = "cone"
    opening_cm: float = 24.0
    length_cm: float = 40.0
    pitch_hz: float = 1000.0
    angle_deg: float = 0.0

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError(f"shape must be one of {', '.join(SHAPES)}")
        bounds = {"opening_cm": OPENING_CM, "length_cm": LENGTH_CM, "pitch_hz": PITCH_HZ, "angle_deg": ANGLE_DEG}
        for name, (low, high) in bounds.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Gain:
    """What the funnel does straight ahead at one pitch: the shares of the sound at the lips that get out without it and with it;
    the gain by load, by aim and in all, dB."""

    out_bare: float
    out: float
    load_db: float
    aim_db: float
    axis_db: float


@dataclass(frozen=True)
class Figures:
    """What the page shows; distances in units of how far the voice alone carries straight ahead."""

    gain: Gain
    #: How far the funnel and the voice alone carry straight ahead (the latter is 1) and towards the listener.
    ahead: float
    far: float
    far_bare: float
    #: The ratio of the two openings: how far a funnel that lets everything out would carry a high tone; a low one half as far.
    ratio: float
    #: The flared funnel's cutoff; a cone has none. And the pitch whose wave is as long as the opening's rim.
    cutoff_hz: float | None
    rim_hz: float
    #: The wave's length, m.
    wave_m: float
    #: The angle at which the beam first falls silent, if it does.
    edge_deg: float | None


def _bessel_j1(x: float) -> float:
    """``J₁(x)``, Bessel's integral over half a turn by equal steps: beyond any rounding for ``x`` up to 40."""
    angles = [(i + 0.5) * math.pi / TURN_STEPS for i in range(TURN_STEPS)]
    return sum(math.cos(angle - x * math.sin(angle)) for angle in angles) / TURN_STEPS


def _struve_h1(x: float) -> float:
    """``H₁(x)``, Struve's integral over a quarter turn by Simpson's rule."""
    step = math.pi / 2 / QUARTER_STEPS
    total = 0.0
    for i in range(1, QUARTER_STEPS + 1):
        weight = 1 if i == QUARTER_STEPS else 4 if i % 2 else 2
        total += weight * math.sin(x * math.cos(i * step)) * math.sin(i * step) ** 2
    return 2 * x / math.pi * total * step / 3


def _resistance(ka: float) -> float:
    """``1 − J₁(2ka)/ka`` by Poisson's integral for ``J₁``, a sum of positive terms: the difference itself loses its digits where
    ``ka`` is small, and with them the small gain by aiming."""
    angles = [(i + 0.5) * math.pi / TURN_STEPS for i in range(TURN_STEPS)]
    return 4 * sum((math.sin(ka * math.cos(angle)) * math.sin(angle)) ** 2 for angle in angles) / TURN_STEPS


def _piston(ka: float) -> tuple[float, float]:
    """The air's load on a piston in a wall: resistance and reactance over ``ρc``."""
    return _resistance(ka), _struve_h1(2 * ka) / ka


def beam(radius_m: float, pitch_hz: float, angle_deg: float) -> float:
    """The pressure at an angle over that straight ahead; its sign turns from one side lobe to the next."""
    x = 2 * math.pi * pitch_hz / SOUND_M_S * radius_m * math.sin(math.radians(angle_deg))
    return 1.0 if x < 1e-9 else 2 * _bessel_j1(x) / x


def flare(opening_m: float, length_m: float, throat_m: float = MOUTH_M) -> float:
    """The constant ``m`` by which the flared funnel's area grows, ``S = S₀·e^(m·x)``, 1/m."""
    return 2 * math.log(opening_m / throat_m) / length_m


def _swing(square: float, length: float) -> tuple[float, float]:
    """``cos βL`` and ``sin βL/β`` for ``β²``, which is negative below the cutoff."""
    if abs(square) * length * length < 1e-12:
        return 1.0, length
    beta = math.sqrt(abs(square))
    if square > 0:
        return math.cos(beta * length), math.sin(beta * length) / beta
    return math.cosh(beta * length), math.sinh(beta * length) / beta


def throat(shape: str, a: float, b: float, length: float, pitch_hz: float) -> tuple[float, float, float]:
    """The funnel from its narrow end: resistance and reactance over ``ρc/S``, and the flow out of the wide end over that into the
    narrow one. ``a`` and ``b`` are the openings' radii, m."""
    k = 2 * math.pi * pitch_hz / SOUND_M_S
    m = flare(b, length, a)
    square, at_a, at_b = (k * k, (b - a) / length, (b - a) / length)
    if shape == "flared":
        square, at_a, at_b = k * k - m * m / 4, m * a / 2, m * b / 2
    # At the wide end, for a flow of S₂: the pressure is the piston's load, its slope −jk.
    resistance, reactance = _piston(k * b)
    q = (b * resistance, b * reactance)
    dq = (at_b * resistance, at_b * reactance - k * b)
    cosine, sine = _swing(square, length)
    p = [(q[i] * cosine - dq[i] * sine) / a for i in (0, 1)]
    dp = [(q[i] * square * sine + dq[i] * cosine - at_a * p[i]) / a for i in (0, 1)]
    size = dp[0] ** 2 + dp[1] ** 2
    into = a * a * math.sqrt(size) / k
    return k * (p[1] * dp[0] - p[0] * dp[1]) / size, -k * (p[0] * dp[0] + p[1] * dp[1]) / size, b * b / into


def _meets(resistance: float, reactance: float) -> tuple[float, float]:
    """What a wave of flow 1 does at this load: the share of its power that gets out, and the flow there."""
    size = (1 + resistance) ** 2 + reactance**2
    return 4 * resistance / size, 2 / math.sqrt(size)


def gain(shape: str, opening_cm: float, length_cm: float, pitch_hz: float) -> Gain:
    """The funnel's gain straight ahead at one pitch, and its two parts."""
    out_bare, flow_bare = _meets(*_piston(2 * math.pi * pitch_hz / SOUND_M_S * MOUTH_M))
    resistance, reactance, carried = throat(shape, MOUTH_M, opening_cm / 200, length_cm / 100, pitch_hz)
    out, flow = _meets(resistance, reactance)
    load_db, axis_db = 10 * math.log10(out / out_bare), 20 * math.log10(flow * carried / flow_bare)
    return Gain(out_bare=out_bare, out=out, load_db=load_db, aim_db=axis_db - load_db, axis_db=axis_db)


def figures(funnel: Funnel) -> Figures:
    """Everything the page shows of this funnel."""
    radius, pitch = funnel.opening_cm / 200, funnel.pitch_hz
    now = gain(funnel.shape, funnel.opening_cm, funnel.length_cm, pitch)
    ahead = 10 ** (now.axis_db / 20)
    m = flare(radius, funnel.length_cm / 100)
    edge = EDGE * SOUND_M_S / (2 * math.pi * pitch * radius)
    return Figures(
        gain=now,
        ahead=ahead,
        far=ahead * abs(beam(radius, pitch, funnel.angle_deg)),
        far_bare=abs(beam(MOUTH_M, pitch, funnel.angle_deg)),
        ratio=radius / MOUTH_M,
        cutoff_hz=m * SOUND_M_S / (4 * math.pi) if funnel.shape == "flared" else None,
        rim_hz=SOUND_M_S / (2 * math.pi * radius),
        wave_m=SOUND_M_S / pitch,
        edge_deg=math.degrees(math.asin(edge)) if edge <= 1 else None,
    )
