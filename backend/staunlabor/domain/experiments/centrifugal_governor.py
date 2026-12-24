"""The balls that throttle the steam (the page ``governor``): a steam engine
that holds its own speed by two whirling balls, and the hunting that comes when
they are set too eager.

**The model** is Vyshnegradsky's, three first-order equations, as Pontryagin's
textbook has it and R. Ball and P. Holmes (arXiv:nlin/0702044, §3, Eq. 3) and
J. Sotomayor, L. F. Mello and D. de Carvalho Braga (arXiv:math/0604177, §2,
Eqs. 1 to 3) quote it. The balls hang on arms ``l`` from a spindle that turns
with the engine's shaft at ``ω``; ``φ`` is the arms' angle from the spindle:

    ``φ'' = ω²·sin φ·cos φ − (g/l)·sin φ − c·φ'``
    ``ω'  = (ω_n/S)·(u − L)``

``c`` is the friction of the swinging arms over the balls' mass (the sources'
``b/m``), ``L`` the load and ``u`` the steam, both as shares of the engine's
full turning force, ``S`` the time full steam takes to bring the flywheel from
rest to ``ω_n`` (their moment of inertia in another measure). The sources let
any falling function of the angle be the steam (Sotomayor and others) or take
``k·cos φ`` (Pontryagin). Here the arms and two links of the same length carry a
sleeve ``2l·cos φ`` under the pivot, and a lever closes the valve by ``k`` of its
way for every metre the sleeve rises: ``u = ½ − k·2l·(cos φ_n − cos φ)``, never
under naught or over one.

**At rest** ``cos φ = g/(l·ω²)`` and ``u = L``: the balls stand at one angle for
every speed, so another load asks for another speed (:func:`settled`). That
lasting offset is what the sources call the non-uniformity ``δ = |dω/dL|``.

**Whether it settles** (:func:`figures`): small disturbances follow
``λ³ + c·λ² + p·λ + q = 0`` with ``p = ω²·sin²φ``, ``q = 2ω·(ω_n/S)·2lk·
sin²φ·cos φ``, and die away only if ``c·p > q``, which is ``c·δ > ω_n/S``: enough
friction, a heavy enough flywheel and *enough offset*.

**The live run** (:func:`step`): Runge–Kutta, the valve shut or open at its
ends, the arms stopped dead at :data:`LEAST_DEG` and :data:`MOST_DEG`. Without
the governor the valve stays where it was and the speed runs away; the page
halts it at :data:`TOP_RPM`.

**Chosen, not sourced**: arms of half a metre, a spindle as fast as the shaft,
50 turns a minute at half load, the flywheel's seconds, the friction.

**What it leaves out**: the strokes of the piston and the steam that waits
between valve and cylinder; the sleeve's and the links' mass; dry friction in the
joints (Vyshnegradsky's own model had it, and the sources tell what it does); the
engine giving less turning force the faster it runs, which would steady it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The arms, m, and the speed the governor holds at half load, turns a minute.
ARM_M = 0.5
RATED_RPM = 50.0
RATED = RATED_RPM * 2 * math.pi / 60
#: The arms' stops, degrees from the spindle, and the speed the page halts a runaway at.
LEAST_DEG = 10.0
MOST_DEG = 75.0
TOP_RPM = 100.0
#: The bounds of a setup.
LEAST_LOAD = 0.1
MOST_LOAD = 0.9
LEAST_GAIN = 2.0
MOST_GAIN = 20.0
MOST_FRICTION = 6.0
LEAST_SPIN_UP_S = 2.0
MOST_SPIN_UP_S = 20.0
#: The longest step of the live run, seconds: some 300 a swing of the arms.
STEP_S = 0.005
MOST_RUN_S = 600.0
#: Halvings of an interval, more than a float's digits need.
HALVINGS = 80


@dataclass(frozen=True)
class Setup:
    #: L: the load, as a share of the engine's full turning force.
    load: float = 0.5
    #: k: how much of the valve's way a metre of the sleeve's lift closes, 1/m
    #: (as a number also the per cent a centimetre closes).
    gain: float = 3.0
    #: c: the friction of the swinging arms over the balls' mass, 1/s.
    friction: float = 2.0
    #: S: full steam without load brings the flywheel from rest to 50 turns a minute in this time, s.
    spin_up_s: float = 4.0
    #: Whether the governor works the valve, or the valve stays where it is.
    regulated: bool = True

    def __post_init__(self) -> None:
        if not LEAST_LOAD <= self.load <= MOST_LOAD:
            raise ValueError(f"the load is {LEAST_LOAD:g} to {MOST_LOAD:g} of the engine's full force")
        if not LEAST_GAIN <= self.gain <= MOST_GAIN:
            raise ValueError(f"a metre of lift closes {LEAST_GAIN:g} to {MOST_GAIN:g} times the valve's way")
        if not 0 <= self.friction <= MOST_FRICTION:
            raise ValueError(f"the friction is naught to {MOST_FRICTION:g} a second")
        if not LEAST_SPIN_UP_S <= self.spin_up_s <= MOST_SPIN_UP_S:
            raise ValueError(f"the flywheel takes {LEAST_SPIN_UP_S:g} to {MOST_SPIN_UP_S:g} s to its speed")


def rpm(omega: float) -> float:
    """rad/s as turns a minute."""
    return omega * 60 / (2 * math.pi)


def cos_at(omega: float) -> float:
    """``cos φ = g/(l·ω²)``: where the balls circle at ``ω``; one while they hang."""
    return 1.0 if omega * omega * ARM_M <= G else G / (ARM_M * omega * omega)


#: The slowest turning that lifts the balls, and the arms' angle at the rated speed.
LIFT_RPM = rpm(math.sqrt(G / ARM_M))
COS_RATED = cos_at(RATED)


def valve(gain: float, phi: float) -> float:
    """``u = ½ − k·2l·(cos φ_n − cos φ)``, between shut and open."""
    return min(1.0, max(0.0, 0.5 - gain * 2 * ARM_M * (COS_RATED - math.cos(phi))))


def settled(load: float, gain: float) -> tuple[float, float]:
    """The arms' angle and the shaft's speed at which the steam equals the load."""
    cos = COS_RATED + (load - 0.5) / (gain * 2 * ARM_M)
    return math.acos(cos), math.sqrt(G / (ARM_M * cos))


def offset(load: float, gain: float) -> float:
    """``δ = |dω/dL| = ω/(4·l·k·cos φ)``: the speed lost for all of the engine's
    force more, rad/s."""
    phi, omega = settled(load, gain)
    return omega / (4 * ARM_M * gain * math.cos(phi))


def friction_needed(s: Setup) -> float:
    """``ω_n/(S·δ)``: with less friction the engine hunts."""
    return RATED / (s.spin_up_s * offset(s.load, s.gain))


def gain_edge(s: Setup) -> float | None:
    """The gain at which hunting begins for this load, friction and flywheel;
    ``MOST_GAIN`` if none does, ``None`` if already the gentlest hunts."""

    def calm(gain: float) -> bool:
        return s.friction > RATED / (s.spin_up_s * offset(s.load, gain))

    low, high = LEAST_GAIN, MOST_GAIN
    if not calm(low):
        return None
    if calm(high):
        return MOST_GAIN
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if calm(middle):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def coefficients(s: Setup) -> tuple[float, float, float]:
    """``c, p, q`` of ``λ³ + c·λ² + p·λ + q``, the small disturbances' equation."""
    phi, omega = settled(s.load, s.gain)
    sin2 = math.sin(phi) ** 2
    feedback = 2 * omega * (RATED / s.spin_up_s) * 2 * ARM_M * s.gain * sin2 * math.cos(phi)
    return s.friction, omega * omega * sin2, feedback


def modes(s: Setup) -> tuple[float, float | None]:
    """The slowest disturbance's rate, 1/s (under naught: it dies away), and the
    time of one swing, s; ``None`` where nothing swings."""
    c, p, q = coefficients(s)
    # The real root lies under naught, above −c − ∛q: there the cubic changes its sign.
    low, high = -c - math.cbrt(q), 0.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if ((middle + c) * middle + p) * middle + q > 0:
            high = middle
        else:
            low = middle
    real = (low + high) / 2
    half = (-c - real) / 2
    square = half * half + q / real
    if square >= 0:
        return max(real, half + math.sqrt(square)), None
    return max(real, half), 2 * math.pi / math.sqrt(-square)


@dataclass(frozen=True)
class GovernorFigures:
    #: Where the engine settles, or would if it did not hunt: its speed, the arms' angle, how far
    #: the sleeve is lifted over its place at half load, cm.
    speed_rpm: float
    angle_deg: float
    lift_cm: float
    #: The speeds at a tenth and at nine tenths of the full load, and their drop as a share of the first.
    light_rpm: float
    heavy_rpm: float
    droop: float
    #: δ, turns a minute for all of the engine's force.
    offset_rpm: float
    #: The least friction that lets it settle, 1/s, and whether there is more than that.
    friction_needed: float
    settles: bool
    #: The gain where hunting begins (:func:`gain_edge`).
    gain_edge: float | None
    #: The time in which a small disturbance shrinks to a third (1/e); None where it grows.
    fade_s: float | None
    #: One swing of the disturbance, s; None where it does not swing.
    swing_s: float | None


def figures(s: Setup) -> GovernorFigures:
    """The page's numbers for a governor at work."""
    phi, omega = settled(s.load, s.gain)
    light, heavy = settled(LEAST_LOAD, s.gain)[1], settled(MOST_LOAD, s.gain)[1]
    needed = friction_needed(s)
    rate, swing = modes(s)
    settles = s.friction > needed
    return GovernorFigures(
        speed_rpm=rpm(omega),
        angle_deg=math.degrees(phi),
        lift_cm=100 * 2 * ARM_M * (COS_RATED - math.cos(phi)),
        light_rpm=rpm(light),
        heavy_rpm=rpm(heavy),
        droop=(light - heavy) / light,
        offset_rpm=rpm(offset(s.load, s.gain)),
        friction_needed=needed,
        settles=settles,
        gain_edge=gain_edge(s),
        fade_s=-1 / rate if settles and rate < 0 else None,
        swing_s=swing,
    )


#: The live run: the arms' angle, rad, its rate, rad/s, the shaft's speed, rad/s, the valve's
#: opening and the angle the shaft has turned by, rad.
State = tuple[float, ...]


def at_rest(s: Setup) -> State:
    """The engine settled at its load, the governor at work."""
    phi, omega = settled(s.load, s.gain)
    return phi, 0.0, omega, s.load, 0.0


def _rates(s: Setup, held: float, y: State) -> State:
    phi, turning, omega = y[0], y[1], y[2]
    steam = valve(s.gain, phi) if s.regulated else held
    swing = math.sin(phi) * (omega * omega * math.cos(phi) - G / ARM_M) - s.friction * turning
    return turning, swing, RATED / s.spin_up_s * (steam - s.load), 0.0, omega


def step(s: Setup, y: State, seconds: float) -> State:
    """``seconds`` on from ``y``, in even steps of at most ``STEP_S``."""
    if not 0 <= seconds <= MOST_RUN_S:
        raise ValueError(f"a run is naught to {MOST_RUN_S:g} s long")
    n = math.ceil(seconds / STEP_S)
    least, most, top = math.radians(LEAST_DEG), math.radians(MOST_DEG), TOP_RPM * 2 * math.pi / 60
    held = y[3]

    def rhs(_t: float, now: State) -> State:
        return _rates(s, held, now)

    for _ in range(n):
        phi, turning, omega, steam, turned = rk4(rhs, 0.0, y, seconds / n)
        # The arms' stops take all their swing; an engine does not run backwards under its load.
        if phi < least:
            phi, turning = least, max(0.0, turning)
        elif phi > most:
            phi, turning = most, min(0.0, turning)
        omega = min(top, max(0.0, omega))
        y = (phi, turning, omega, valve(s.gain, phi) if s.regulated else steam, turned)
    return y
