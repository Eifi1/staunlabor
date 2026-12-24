"""What carries a wing (the page ``wing``): the air above does not meet the air below again.

A wing is laid into a steady wind and tilted or bent, and rows of dust are let go ahead of it.
The page asks what holds an aeroplane up, and lets the usual story fail: that the air above
has the longer way, must be back beside the air below at the rear edge, and is faster for it.
NASA's Glenn Research Center lists that story as incorrect ("Equal Transit Theory
Interactive"): "The actual velocity over the top of an airfoil is much faster than that
predicted by the “Longer Path” theory and particles moving over the top arrive at the trailing
edge before particles moving under the airfoil."

**The flow** is Joukowsky's (English Wikipedia, "Joukowsky transform"): the known flow round a
circle through ``ζ = 1``, carried over by ``z = ζ + 1/ζ`` into the flow round a profile with a
sharp rear edge at ``z = 2``. The circle's middle ``μ = −e + im`` sets the shape: ``m`` bends
the profile (for a thin one the bend is ``m/2`` of the chord exactly), ``e`` makes it thick
(:func:`_shape`). The real axis is the chord: it runs from the rear edge to the point of the
nose at ``−(1 + 2e) − 1/(1 + 2e)``, and the angle is measured from it.

**Kutta's condition** picks the circulation: just so much that the air leaves the sharp rear
edge smoothly, ``Γ = 4πVR·sin(α + β)``, ``β = arcsin(m/R)``. Kutta and Joukowsky's theorem
makes the lift of it, ``ρVΓ`` for a metre of span, so ``c_l = 2Γ/(V·c) = 8π·(R/c)·sin(α + β)``,
``2π·sin α`` for a flat plate.

**The dust** is carried along ``dζ/dt = conj(W̃)/|dz/dζ|²`` in classical Runge–Kutta steps
(:func:`path`), and the lead (:func:`lead`) is how much later the air just under the wing
reaches the rear edge than the air just above it, let go side by side. For a thin wing at a
small angle it is ``Γ/V²`` to first order (derived: the speeds differ by the sheet's strength).
A strongly bent wing near its angle of no lift does not keep to it: bent by −8 % and 12 % thick,
it carries at 9° with the air below ahead.

**The story's lift** (:attr:`WingFigures.story_cl`) is what the longer way would give if it
were true: the ways from where the air parts to the rear edge, the side with the shorter at the
wind's speed, the other faster by the ratio, Bernoulli's pressure for the difference.

Left out: friction, and with it the drag and the stall, the wing's ends (it goes on for ever
sideways), and the air's being squeezed. :data:`MEASURED` is what a wind tunnel says instead.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The standard atmosphere's air at the ground, kg/m³ (Wikipedia, "Density of air").
AIR_KG_M3 = 1.225
#: The wing's depth from nose to rear edge, m: the page's choice.
CHORD_M = 1.0
#: The bounds: the angle in degrees, the bend and the thickness in per cent of the chord, the wind in m/s.
ANGLE_DEG = (-8.0, 18.0)
CAMBER_PCT = (-8.0, 8.0)
THICKNESS_PCT = (0.0, 18.0)
SPEED_M_S = (10.0, 100.0)
#: Where the dust is let go: chords ahead of the wing's middle.
RELEASE = -1.5
#: How far from the dividing line the lead is taken, as a share of the air through one chord.
NEAR = 0.001
#: The dust's sampling, in the time the wind takes for a chord; its furthest step in the circle's plane.
SAMPLE = 0.02
STEP = 0.02
#: Samples after which a grain is given up; sides of the outline's polygon.
MOST_SAMPLES = 600
SIDES = 720
#: From here on a real wing may well have lost its hold on the air: "between 10° and 15° for
#: typical airfoils" (Wikipedia, "Airfoil"), a lift coefficient "generally less than 1.5 for
#: single-element airfoils" (Wikipedia, "Lift (force)").
STALL_DEG = 10.0
MOST_CL = 1.5
#: NACA 0012 (no bend, 12 % thick) in the wind tunnel, the angle in degrees and the lift
#: coefficient: Ladson, NASA TM 4074 (1988), Re = 6 million, transition tripped with 80 grit.
MEASURED = (
    (-4.04, -0.4417),
    (-2.14, -0.2385),
    (-0.05, -0.0126),
    (2.05, 0.2125),
    (4.04, 0.4316),
    (6.09, 0.6546),
    (8.30, 0.8873),
    (10.12, 1.0707),
    (11.13, 1.1685),
    (12.12, 1.2605),
    (13.08, 1.3455),
    (14.22, 1.4365),
    (15.26, 1.5129),
    (16.30, 1.5739),
    (17.13, 1.6116),
    (18.02, 0.9967),
    (19.08, 1.1358),
)


@dataclass(frozen=True)
class Wing:
    """The wing and its wind: the angle against the wind, degrees; the bend upwards and the
    thickness, per cent of the chord; the wind, m/s."""

    angle_deg: float = 6.0
    camber_pct: float = 4.0
    thickness_pct: float = 12.0
    speed_m_s: float = 30.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the angle", self.angle_deg, ANGLE_DEG),
            ("the bend", self.camber_pct, CAMBER_PCT),
            ("the thickness", self.thickness_pct, THICKNESS_PCT),
            ("the wind", self.speed_m_s, SPEED_M_S),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class _Flow:
    """The circle behind a wing (its middle, its radius, the profile's chord) and the
    circulation about it, for a wind of 1; ``turn`` lays the wind along the picture's x."""

    middle: complex
    radius: float
    chord: float
    zero: float
    turn: complex
    gamma: float


@dataclass(frozen=True)
class WingFigures:
    """What the page shows: the lift coefficient, the circulation in m²/s, what a square metre
    of wing carries in kg, the lead of the air above in ms and as the wind's way in cm, the ways
    over and under in chords, the lift coefficient and the kg the longer-way story would give,
    the angle of no lift in degrees, how steeply the air goes down a chord behind the wing, and
    whether a real wing might already have stalled."""

    cl: float
    circulation: float
    carries_kg: float
    lead_ms: float
    lead_cm: float
    upper: float
    lower: float
    story_cl: float
    story_kg: float
    zero_deg: float
    down_deg: float
    strained: bool


def _shape(w: Wing) -> tuple[complex, float, float]:
    """The circle's middle and radius and the profile's chord. A symmetric Joukowsky profile is
    ``(3√3/4)·e/(1 + e)`` of its chord thick for a small ``e``; solved for ``e``, that meets the
    thickness asked to 0.6 % of itself."""
    full = 3 * math.sqrt(3) / 4
    share = w.thickness_pct / 100
    e = share / (full - share)
    middle = complex(-e, 2 * w.camber_pct / 100)
    nose = 1 + 2 * e
    return middle, abs(1 - middle), 2 + nose + 1 / nose


def _flow(w: Wing) -> _Flow:
    """Kutta's condition: ``Γ = 4πR·sin(α + β)`` for a wind of 1."""
    middle, radius, chord = _shape(w)
    angle = math.radians(w.angle_deg)
    zero = math.asin(middle.imag / radius)
    gamma = 4 * math.pi * radius * math.sin(angle + zero)
    return _Flow(middle, radius, chord, zero, cmath.exp(1j * angle), gamma)


def _circle_speed(f: _Flow, at: complex) -> complex:
    """The complex conjugate speed ``W̃`` in the circle's plane."""
    d = at - f.middle
    return 1 / f.turn + 1j * f.gamma / (2 * math.pi * d) - f.radius**2 * f.turn / d**2


def _stream(f: _Flow, at: complex) -> float:
    """The stream function there, naught on the wing: the air that passes between, a second."""
    d = at - f.middle
    round_ = f.radius**2 * f.turn / d
    return (d / f.turn + round_).imag + f.gamma / (2 * math.pi) * math.log(abs(d) / f.radius)


def _outside(f: _Flow, z: complex) -> complex:
    """The point of the circle's plane that ``z = ζ + 1/ζ`` came from, the one off the wing."""
    root = cmath.sqrt(z * z - 4)
    one, other = (z + root) / 2, (z - root) / 2
    return one if abs(one - f.middle) >= abs(other - f.middle) else other


def _picture(f: _Flow, at: complex) -> tuple[float, float]:
    """A point of the circle's plane in the page's picture: the wind along x, chords from the
    chord's middle."""
    z = (at + 1 / at - (2 - f.chord / 2)) / f.turn / f.chord
    return z.real, z.imag


def _plane(f: _Flow, x: float, y: float) -> complex:
    return _outside(f, complex(x, y) * f.turn * f.chord + (2 - f.chord / 2))


def outline(w: Wing) -> list[tuple[float, float]]:
    """The wing in the picture, :data:`SIDES` corners round from the rear edge over the top."""
    f = _flow(w)
    return [_picture(f, f.middle + cmath.rect(f.radius, 2 * math.pi * k / SIDES - f.zero)) for k in range(SIDES)]


def _start(f: _Flow, offset: float) -> complex:
    """Where on the row's line the air passes ``offset`` chords' worth above the dividing line,
    by halving: the stream function grows upwards."""
    low, high = -4.0, 4.0
    for _ in range(50):
        y = (low + high) / 2
        if _stream(f, _plane(f, RELEASE, y)) < offset * f.chord:
            low = y
        else:
            high = y
    return _plane(f, RELEASE, (low + high) / 2)


def _carry(f: _Flow, at: complex) -> complex:
    """A grain's way in one :data:`SAMPLE`, in steps short against the circle, and shorter
    where the picture is squeezed (at a thin nose, at the rear edge)."""

    def rate(_t: float, y: tuple[float, ...]) -> tuple[float, float]:
        here = complex(y[0], y[1])
        v = _circle_speed(f, here).conjugate() * f.chord / abs(1 - 1 / here**2) ** 2
        return v.real, v.imag

    left = SAMPLE
    point = (at.real, at.imag)
    while left > 0:
        here = complex(*point)
        squeezed = min(1.0, 2 * abs(1 - 1 / here**2))
        h = min(left, STEP * squeezed / math.hypot(*rate(0.0, point)))
        point = rk4(rate, 0.0, point, h)  # type: ignore[assignment]
        left -= h
    return complex(*point)


def path(w: Wing, offset: float, until: float) -> list[tuple[float, float]]:
    """A grain let go ``offset`` above the dividing line (in chords of undisturbed wind), where
    it is every :data:`SAMPLE` until it is ``until`` chords behind the wing's middle."""
    if not (math.isfinite(offset) and NEAR <= abs(offset) <= 2):
        raise ValueError(f"a grain passes {NEAR:g} to 2 chords off the dividing line")
    if not 0.5 <= until <= 4:
        raise ValueError("a grain is followed to 0.5 to 4 chords behind the middle")
    f = _flow(w)
    at = _start(f, offset)
    out = [_picture(f, at)]
    while out[-1][0] < until and len(out) < MOST_SAMPLES:
        at = _carry(f, at)
        out.append(_picture(f, at))
    return out


def arrival(points: list[tuple[float, float]], x: float) -> float:
    """When a grain passes ``x``, in the wind's times for a chord, straight between two samples."""
    for k in range(1, len(points)):
        before, after = points[k - 1][0], points[k][0]
        if after >= x:
            return SAMPLE * (k - 1 + (x - before) / (after - before))
    raise ValueError("the grain does not come that far")


def lead(w: Wing) -> float:
    """How much later the air just below the wing is at the rear edge than the air just above,
    let go side by side ahead of it; in the wind's times for a chord."""
    rear = math.cos(math.radians(w.angle_deg)) / 2
    above, below = (arrival(path(w, side * NEAR, 0.6), rear) for side in (1, -1))
    return below - above


def ways(w: Wing) -> tuple[float, float]:
    """The ways over and under the wing, from where the air parts to the rear edge, in chords."""
    f = _flow(w)
    angle = cmath.phase(f.turn)
    rear = -f.zero
    parts = math.pi + 2 * angle + f.zero

    def way(start: float, end: float) -> float:
        corners = [
            _picture(f, f.middle + cmath.rect(f.radius, start + (end - start) * k / SIDES)) for k in range(SIDES + 1)
        ]
        return sum(math.dist(corners[k], corners[k + 1]) for k in range(SIDES))

    return way(rear, parts), way(parts, rear + 2 * math.pi)


def story_cl(upper: float, lower: float) -> float:
    """The lift coefficient of the story of the longer way: the longer side faster by the ratio
    of the ways, the shorter at the wind's speed, and Bernoulli's pressure of the two."""
    return (upper / lower) ** 2 - 1 if upper >= lower else 1 - (lower / upper) ** 2


def _down_deg(f: _Flow) -> float:
    """How steeply the air goes down a chord behind the rear edge, straight behind it."""
    at = _outside(f, 2 + f.turn * f.chord)
    speed = (_circle_speed(f, at) / (1 - 1 / at**2)).conjugate() / f.turn
    return -math.degrees(cmath.phase(speed))


def lift_cl(w: Wing) -> float:
    """``c_l = 2Γ/(V·c)``."""
    f = _flow(w)
    return 2 * f.gamma / f.chord


def figures(w: Wing) -> WingFigures:
    f = _flow(w)
    cl = lift_cl(w)
    kg = AIR_KG_M3 * w.speed_m_s**2 / 2 / G
    ahead = lead(w) * CHORD_M
    upper, lower = ways(w)
    story = story_cl(upper, lower)
    return WingFigures(
        cl=cl,
        circulation=f.gamma / f.chord * w.speed_m_s * CHORD_M,
        carries_kg=cl * kg,
        lead_ms=1000 * ahead / w.speed_m_s,
        lead_cm=100 * ahead,
        upper=upper,
        lower=lower,
        story_cl=story,
        story_kg=story * kg,
        zero_deg=-math.degrees(f.zero),
        down_deg=_down_deg(f),
        strained=abs(w.angle_deg) >= STALL_DEG or abs(cl) > MOST_CL,
    )
