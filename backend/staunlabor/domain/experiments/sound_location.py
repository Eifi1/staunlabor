"""Where does the sound come from? (the page ``locate``): a head between two
ears, a far sound, and what the ears are told by time, by loudness and by a turn
of the head.

A bird calls somewhere round a listener. The sound reaches the nearer ear first;
the page shows how much later the other ear hears it, which two places that
delay fits, and how a turn of the head leaves only one of them.

**The head** is a rigid ball of radius ``a`` with an ear at each end of one
diameter, the source so far off that its waves come in straight, and the air at
20 °C (343 m/s, as Carlini, Bordeau and Ambard 2024 take it). Directions are
degrees clockwise from the room's front, seen from above: 90 is right.

**A click** (:func:`click_us`). It reaches the far ear by a straight way as far
as it touches the ball and then round it: ``Δt = (a/c)·(θ + sin θ)``, ``θ`` the
angle off the middle (Woodworth; MIT's lecture on scattering and diffraction,
6.551J, fig. 4.13). With 8.75 cm that is 656 µs from the side.

**A steady tone** (:func:`tone`). The exact solution for a plane wave on a rigid
ball (Treeby, Paurobally and Pan 2006, eq. 3, for a rigid sphere): the pressure
where the surface's normal makes the angle ``γ`` with the source's direction is
``p/p₀ = (1/(ka)²)·Σ (−i)^(m−1)·(2m+1)·P_m(cos γ)/h'_m(ka)``. From both ears'
pressures come the delay (their phases) and the difference in loudness (their
sizes). For deep tones the delay tends to ``(3a/c)·sin θ``, for high ones to the
click's. The phase alone is known only up to whole swings; the whole number is
the one nearest to the click's delay, which is never half a swing off within the
bounds here (a test goes through them).

**Two places, one delay** (:func:`mirror_deg`). A source at ``θ`` and one at
``180° − θ`` are told apart by neither delay nor loudness of a ball. If the head
turns, the two places' delays change by different amounts; :func:`figures` says
what the mirrored place would give now, and whether that differs from what is
heard by at least the 10 µs a listener can tell at best.

**A pure tone may fit more places** (:func:`_reads`). Above 1450 Hz its delay is not heard, and
the loudness alone is the same at several angles; from half a swing on the other ear may as well
have been the first. There the engine names no two places and lets no turn tell them apart.

**What it leaves out.** Up and down (in space every place on a cone round the
ears' line fits); the outer ear, whose folds colour a sound by its direction and
which tells front from back, for sounds with high tones, without a turn; the
nose, the shoulders, the room's echoes; near sources; how the brain weighs one
sign against another. A real head is no ball: its ears sit a little behind the
middle, and a tone from exactly the side does not come together again behind it
as neatly as behind a ball.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

#: The speed of sound at 20 °C (Carlini et al. 2024).
SOUND_M_S = 343.0
#: The head's radius (Hartmann and Macaulay 2014: "the radius of the typical human head").
HEAD_CM = 8.75
#: The smallest delay between the ears a listener tells, at best (Akeroyd 2014: a tone of 1000 Hz).
JUST_US = 10.0
#: The smallest angle a listener tells, at best, straight ahead; and its worst for tones near 2000 Hz
#: (Akeroyd 2014, after Mills 1958).
JUST_DEG = 1.0
WORST_DEG = 3.0
WORST_HZ = 2000.0
#: Above this pitch no one tested heard the delay of a pure tone (Hartmann and Macaulay 2014).
TIME_LIMIT_HZ = 1450.0
#: The smallest difference in loudness between the ears that is heard (Akeroyd 2014: "of the order of 1 dB").
JUST_DB = 1.0
#: Turning the head by 4° mixed up front and back less often, 32° almost never (McAnally and Martin 2014).
HELPS_DEG = 4.0
SETTLES_DEG = 32.0

KINDS = ("click", "tone")
TURN_MOST = 60.0
HEAD_LEAST, HEAD_MOST = 6.0, 12.0
PITCH_LEAST, PITCH_MOST = 50.0, 8000.0
#: Terms after which the ball's sum is given up; within the bounds it takes about 50.
TERMS_MOST = 200
#: A term is left out once ``(2m+1)/|h'_m|`` is below this.
TERM_LEAST = 1e-14


@dataclass(frozen=True)
class Listening:
    #: Where the source is, degrees clockwise from the room's front.
    source_deg: float = 40.0
    #: Where the nose points now, and where it pointed when the sound was first heard.
    turn_deg: float = 0.0
    before_deg: float = 0.0
    #: a: the head's radius.
    radius_cm: float = HEAD_CM
    #: What sounds: one click or a steady tone.
    kind: str = "click"
    #: f: the tone's pitch.
    pitch_hz: float = 500.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.source_deg) and -180 <= self.source_deg <= 180):
            raise ValueError("the source is -180 to 180 degrees from the front")
        for turn in (self.turn_deg, self.before_deg):
            if not (math.isfinite(turn) and -TURN_MOST <= turn <= TURN_MOST):
                raise ValueError(f"the head turns up to {TURN_MOST:g} degrees either way")
        if not (math.isfinite(self.radius_cm) and HEAD_LEAST <= self.radius_cm <= HEAD_MOST):
            raise ValueError(f"the head's radius is {HEAD_LEAST:g} to {HEAD_MOST:g} cm")
        if self.kind not in KINDS:
            raise ValueError("the sound is a click or a tone")
        if not (math.isfinite(self.pitch_hz) and PITCH_LEAST <= self.pitch_hz <= PITCH_MOST):
            raise ValueError(f"the pitch is {PITCH_LEAST:g} to {PITCH_MOST:g} Hz")


def wrapped_deg(angle: float) -> float:
    """The same direction between -180 (left out) and 180 degrees."""
    turned = angle % 360
    return turned - 360 if turned > 180 else turned


def lateral_deg(relative: float) -> float:
    """How far off the middle a direction lies, -90 to 90: front and back folded together."""
    angle = wrapped_deg(relative)
    if angle > 90:
        return 180 - angle
    return -180 - angle if angle < -90 else angle


def mirror_deg(source_deg: float, turn_deg: float) -> float:
    """The other place the same delay fits: the source mirrored in the line through the ears."""
    return wrapped_deg(2 * turn_deg + 180 - source_deg)


def click_us(relative: float, radius_cm: float) -> float:
    """``(a/c)·(θ + sin θ)``: how much earlier the right ear hears a click; negative, the left."""
    theta = math.radians(lateral_deg(relative))
    return 1e6 * radius_cm / 100 / SOUND_M_S * (theta + math.sin(theta))


def surface(ka: float, cos_gamma: float) -> complex:
    """The pressure on the rigid ball against the free wave's, ``γ`` from the source's direction."""
    # h_m and h_(m+1), the spherical Hankel functions of the first kind, upwards from the first two.
    here = cmath.exp(1j * ka) / (1j * ka)
    after = -cmath.exp(1j * ka) * (1 / ka + 1j / ka**2)
    legendre_before, legendre = 0.0, 1.0
    total, factor = 0j, 1j
    for m in range(TERMS_MOST):
        slope = m / ka * here - after
        total += factor * (2 * m + 1) * legendre / slope
        # The bound without the Legendre polynomial, which is naught in every second term at γ = 90°.
        if m > ka and (2 * m + 1) / abs(slope) < TERM_LEAST:
            break
        here, after = after, (2 * m + 3) / ka * after - here
        legendre_before, legendre = legendre, ((2 * m + 1) * cos_gamma * legendre - m * legendre_before) / (m + 1)
        factor *= -1j
    return total / ka**2


@dataclass(frozen=True)
class Tone:
    #: How much earlier the right ear hears the tone's swing; negative, the left.
    late_us: float
    #: The same as an angle, 360 a whole swing.
    phase_deg: float
    #: How much louder it is at the right ear; negative, at the left.
    level_db: float
    #: The pressure at the right and at the left ear, against the wave without a head.
    right: float
    left: float


def tone(relative: float, radius_cm: float, pitch_hz: float) -> Tone:
    """What both ears hear of a steady tone from ``relative`` degrees off the nose."""
    ka = 2 * math.pi * pitch_hz * radius_cm / 100 / SOUND_M_S
    side = math.sin(math.radians(lateral_deg(relative)))
    right, left = surface(ka, side), surface(ka, -side)
    swings = cmath.phase(left / right) / (2 * math.pi)
    guess = click_us(relative, radius_cm) * 1e-6 * pitch_hz
    swings += math.floor(guess - swings + 0.5)
    return Tone(
        late_us=1e6 * swings / pitch_hz,
        phase_deg=360 * swings,
        level_db=20 * math.log10(abs(right) / abs(left)),
        right=abs(right),
        left=abs(left),
    )


@dataclass(frozen=True)
class LocateFigures:
    #: The source as the head has it: off the nose, and off the middle with front and back folded.
    relative_deg: float
    lateral_deg: float
    #: The click: the right ear's lead now and at the first hearing, the longer way, the most there is.
    click_us: float
    first_us: float
    extra_cm: float
    most_us: float
    #: The angle that shifts the click's delay by the 10 µs heard at best.
    step_deg: float
    #: The other place the first hearing fits, and the lead it would give now.
    mirror_deg: float
    mirror_us: float
    #: Whether what sounds leaves the two places and no more: a click always, a tone while its delay is read.
    clear: bool
    #: Whether the two places' delays, the click's or the tone's own, now differ by what can be heard.
    told: bool
    tone: Tone


def _reads(heard: Tone, pitch_hz: float) -> bool:
    """Whether a tone's delay tells its side: a pitch at which it is heard, and at most half a swing."""
    return pitch_hz <= TIME_LIMIT_HZ and abs(heard.phase_deg) <= 180


def _tones_apart_us(one: Tone, other: Tone, pitch_hz: float) -> float:
    """How far two tones' delays lie apart, whole swings left out, for no one hears those."""
    swing = 1e6 / pitch_hz
    apart = abs(one.late_us - other.late_us) % swing
    return min(apart, swing - apart)


def figures(listening: Listening) -> LocateFigures:
    """Everything the page writes for one sound, one head and one turn of it."""
    source, radius = listening.source_deg, listening.radius_cm
    relative = wrapped_deg(source - listening.turn_deg)
    lateral = lateral_deg(relative)
    now = click_us(relative, radius)
    mirror = mirror_deg(source, listening.before_deg)
    mirrored = click_us(mirror - listening.turn_deg, radius)
    pitch = listening.pitch_hz
    heard = tone(relative, radius, pitch)
    clear, apart = True, abs(mirrored - now)
    if listening.kind == "tone":
        # Both hearings must be readable, the first one too: the two places are what it left.
        clear = _reads(heard, pitch) and _reads(tone(source - listening.before_deg, radius, pitch), pitch)
        apart = _tones_apart_us(heard, tone(mirror - listening.turn_deg, radius, pitch), pitch)
    # From one side: 1e6·(a/c)·(1 + cos θ) microseconds a radian.
    per_degree = math.radians(1e6 * radius / 100 / SOUND_M_S * (1 + math.cos(math.radians(lateral))))
    return LocateFigures(
        relative_deg=relative,
        lateral_deg=lateral,
        click_us=now,
        first_us=click_us(source - listening.before_deg, radius),
        extra_cm=abs(now) * 1e-6 * SOUND_M_S * 100,
        most_us=click_us(90.0, radius),
        step_deg=JUST_US / per_degree,
        mirror_deg=mirror,
        mirror_us=mirrored,
        clear=clear,
        told=clear and apart >= JUST_US,
        tone=heard,
    )
