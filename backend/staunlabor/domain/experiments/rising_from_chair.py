"""Getting up from a chair (the page ``standup``): whether the body's centre of mass comes over the feet, and how the
load is shared between hip and knee.

A person of 66 kg seen from the side is four stiff pieces with hinges at ankle, knee and hip: both feet, both shanks,
both thighs, and the trunk with head and arms as one. Lengths, masses and centres of mass are those of a published model
of the sit-to-stand movement (Sultan and others, PLOS ONE 2021, doi:10.1371/journal.pone.0256049, Table 1); its masses
are Dempster's shares as Winter gives them. The hip joint lies 11 cm above the seat (Cacciatore and others, Journal of
Neurophysiology 2014, doi:10.1152/jn.00617.2013, appendix).

Slowly, the body stays up after leaving the seat only with its centre of mass over the feet, between heel and toes.
With a forward speed ``v`` it is the extrapolated centre ``x + v·√(l/g)`` that has to be there (Hof, Gazendam and Sinke,
Journal of Biomechanics 2005, doi:10.1016/j.jbiomech.2004.03.025); ``l`` is here the centre's height as the seat is left.

The moments at hip and knee are those of a body at rest that has just left the seat. Their sum does not contain the lean:
what the trunk's lean takes from the knee it gives to the hip.

Ours, not a source's: where a load sits, 10 kg at the start, on the back or in outstretched hands. Left out: that the
back bends and the knees move forwards while one leans, arms that swing or push off, the outstretched arms' own weight,
muscles that are too weak, how the speed comes about and the forces it needs, and everything after leaving the seat.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
BODY_KG = 66.0
FEET_KG = 1.91
SHANKS_KG = 6.14
THIGHS_KG = 13.2
TRUNK_KG = 44.75
#: Heel to ankle, heel to the feet's centre, heel to toes, and the ankle's height, m.
ANKLE_M = 0.05
FEET_CENTRE_M = 0.13
FOOT_M = 0.27
ANKLE_HEIGHT_M = 0.07
#: Ankle to knee, knee to hip, and each piece's centre from its lower joint; the trunk's from the hip, m.
SHANK_M = 0.433
THIGH_M = 0.431
SHANK_CENTRE_M = 0.246
THIGH_CENTRE_M = 0.246
TRUNK_CENTRE_M = 0.309
#: The hip joint above the seat, m.
HIP_OVER_SEAT_M = 0.11
#: Where a load sits: up the trunk from the hip, and ahead of the trunk's line, m (assumed).
LOAD_UP_M = {"back": 0.35, "hands": 0.49}
LOAD_AHEAD_M = {"back": -0.2, "hands": 0.6}
#: The sine of the most the trunk is drawn leaning on the way up, 80 degrees.
MOST_LEAN = math.sin(math.radians(80))

LEAN_DEG = (0.0, 60.0)
SHIN_DEG = (0.0, 35.0)
SEAT_CM = (30.0, 60.0)
SPEED_M_S = (0.0, 0.8)
LOAD_KG = (0.0, 20.0)


@dataclass(frozen=True)
class Setup:
    """The trunk's lean from upright, the shins' (the feet pulled back), the seat's height, the centre of mass's forward
    speed as the seat is left, and a load with its place."""

    lean_deg: float = 0.0
    shin_deg: float = 20.0
    seat_cm: float = 40.0
    speed_m_s: float = 0.0
    load_kg: float = 0.0
    load_at: str = "back"

    def __post_init__(self) -> None:
        if self.load_at not in LOAD_UP_M:
            raise ValueError("the load is on the back or in the hands")
        for value, (low, high), what in (
            (self.lean_deg, LEAN_DEG, "the trunk leans 0 to 60 degrees"),
            (self.shin_deg, SHIN_DEG, "the shins lean 0 to 35 degrees"),
            (self.seat_cm, SEAT_CM, "the seat is 30 to 60 cm high"),
            (self.speed_m_s, SPEED_M_S, "the speed is 0 to 0.8 m/s"),
            (self.load_kg, LOAD_KG, "the load is 0 to 20 kg"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class Posture:
    """The joints, the load and the centre of all the mass, metres ahead of the heels and above the floor; and the
    trunk's lean, degrees."""

    knee: tuple[float, float]
    hip: tuple[float, float]
    lean_deg: float
    load: tuple[float, float]
    centre: tuple[float, float]


@dataclass(frozen=True)
class Figures:
    """The centre ahead of the heels, the extrapolated one, the centre's height, m; what happens; the lean that is enough
    without speed (None if 60 degrees are not); the speed that is enough at this lean; the moments a leg, N·m."""

    ahead_m: float
    reach_m: float
    height_m: float
    verdict: str
    needed_deg: float | None
    needed_m_s: float
    hip_nm: float
    knee_nm: float
    sum_nm: float


def thigh_angle(s: Setup) -> float:
    """How far the thighs rise from knee to hip, radians: from the seat's height and the shins' lean."""
    knee = ANKLE_HEIGHT_M + SHANK_M * math.cos(math.radians(s.shin_deg))
    return math.asin((s.seat_cm / 100 + HIP_OVER_SEAT_M - knee) / THIGH_M)


def _turn(s: Setup) -> float:
    """How far the centre moves forwards as the trunk leans from upright to level, m: the ``b`` of ``x₀ + b·sin θ``."""
    return (TRUNK_KG * TRUNK_CENTRE_M + s.load_kg * LOAD_UP_M[s.load_at]) / (BODY_KG + s.load_kg)


def _joints(s: Setup, risen: float) -> tuple[float, float, float]:
    """The shins' lean and the thighs' rise, radians, and how far ahead the centre were with an upright trunk, m."""
    shin = math.radians(s.shin_deg) * (1 - risen * risen)
    sitting = thigh_angle(s)
    thigh = sitting + (math.pi / 2 - sitting) * risen
    knee = ANKLE_M + SHANK_M * math.sin(shin)
    hip = knee - THIGH_M * math.cos(thigh)
    moment = (
        FEET_KG * FEET_CENTRE_M
        + SHANKS_KG * (ANKLE_M + SHANK_CENTRE_M * math.sin(shin))
        + THIGHS_KG * (knee - THIGH_CENTRE_M * math.cos(thigh))
        + TRUNK_KG * hip
        + s.load_kg * (hip + LOAD_AHEAD_M[s.load_at])
    )
    return shin, thigh, moment / (BODY_KG + s.load_kg)


def posture(s: Setup, risen: float) -> Posture:
    """The body sitting (``risen`` 0), standing (1) or that share of the way, as the page draws it: the thighs turn evenly,
    the shins late, and the trunk leans so that the centre of mass moves evenly from where it was to where it is in
    standing, by no more than 80 degrees and never backwards."""
    if not (math.isfinite(risen) and 0 <= risen <= 1):
        raise ValueError("risen goes from 0 to 1")
    shin, thigh, upright = _joints(s, risen)
    start = _joints(s, 0)[2] + _turn(s) * math.sin(math.radians(s.lean_deg))
    wanted = start + (_joints(s, 1)[2] - start) * risen
    sine = min(MOST_LEAN, max(0.0, (wanted - upright) / _turn(s)))
    cosine = math.sqrt(1 - sine * sine)
    knee = (ANKLE_M + SHANK_M * math.sin(shin), ANKLE_HEIGHT_M + SHANK_M * math.cos(shin))
    hip = (knee[0] - THIGH_M * math.cos(thigh), knee[1] + THIGH_M * math.sin(thigh))
    up = LOAD_UP_M[s.load_at]
    load = (hip[0] + up * sine + LOAD_AHEAD_M[s.load_at], hip[1] + up * cosine)
    height = (
        FEET_KG * ANKLE_HEIGHT_M / 2
        + SHANKS_KG * (ANKLE_HEIGHT_M + SHANK_CENTRE_M * math.cos(shin))
        + THIGHS_KG * (knee[1] + THIGH_CENTRE_M * math.sin(thigh))
        + TRUNK_KG * (hip[1] + TRUNK_CENTRE_M * cosine)
        + s.load_kg * load[1]
    ) / (BODY_KG + s.load_kg)
    return Posture(knee, hip, math.degrees(math.asin(sine)), load, (upright + _turn(s) * sine, height))


def needed_lean(s: Setup) -> float | None:
    """The least lean, degrees, that brings the centre over the heels without any speed; None beyond 60 degrees.

    The centre is ``x₀ + b·sin θ``, with ``x₀`` where it lies under an upright trunk."""
    upright = _joints(s, 0)[2]
    if upright >= 0:
        return 0.0
    turn = _turn(s)
    if -upright > turn * math.sin(math.radians(LEAN_DEG[1])):
        return None
    return math.degrees(math.asin(-upright / turn))


def moments(s: Setup) -> tuple[float, float]:
    """The moments that hold hip and knee of one leg just off the seat, N·m; positive ones stretch the joint."""
    p = posture(s, 0)
    trunk = p.hip[0] + TRUNK_CENTRE_M * math.sin(math.radians(s.lean_deg))
    thighs = p.knee[0] - THIGH_CENTRE_M * math.cos(thigh_angle(s))
    hip = TRUNK_KG * (trunk - p.hip[0]) + s.load_kg * (p.load[0] - p.hip[0])
    knee = TRUNK_KG * (p.knee[0] - trunk) + THIGHS_KG * (p.knee[0] - thighs) + s.load_kg * (p.knee[0] - p.load[0])
    return hip * G0 / 2, knee * G0 / 2


def figures(s: Setup) -> Figures:
    """Everything the page says of getting up from this posture."""
    ahead, height = posture(s, 0).centre
    swing = math.sqrt(height / G0)
    reach = ahead + s.speed_m_s * swing
    # A lean set to exactly what is needed must count: rounding leaves a hair's breadth.
    verdict = "back" if reach < -1e-9 else "forward" if reach > FOOT_M else "up"
    hip, knee = moments(s)
    return Figures(
        ahead_m=ahead,
        reach_m=reach,
        height_m=height,
        verdict=verdict,
        needed_deg=needed_lean(s),
        needed_m_s=max(0.0, -ahead) / swing,
        hip_nm=hip,
        knee_nm=knee,
        sum_nm=hip + knee,
    )
