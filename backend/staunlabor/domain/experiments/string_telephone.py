"""A voice on a thread (the page ``cupphone``): two paper cups with a cotton thread stretched between them, how loud a
quiet voice arrives at the far one, and how loud it would arrive through the open air.

**The source.** Shiro Onizuka, "An experimental consideration on 'string telephone'" (in Japanese), 日本理科教育学会研究紀要
27 (1), 1986, pp. 69-74, doi 10.11639/formersjst.27.1_69: paper cups, cotton thread, a loudspeaker in one cup and microphones in
both. What the page says of the thread is what he measured there:

* the way there and back over 60.4 m took 37.4 ms, "3230 (m/s)", and by a second method 3320 m/s; pulling harder did not
  change it. So the voice runs *along* the thread, as pull and slackening (``√(E/ρ)``, Wikipedia's "Speed of sound"), and not
  as the wave of a plucked string, ``√(T/μ)``, for which he works out 175 m/s;
* from 100 to 1000 Hz the thread loses 0.1 dB a metre (:data:`LOSS_DB_M`); above 1000 Hz far more;
* how much of the sound in the speaker's cup arrives in the listener's depends on the pull and is best at the weight of
  some 60 to 100 g (his text says near 100 g): his figure 8, 7.5 m of thread, the average of 100 to 1000 Hz. The nine values
  (:data:`MEASURED`) are read off by us, to about a decibel, from the smooth curve he drew through his points, not from the
  points: the one at 100 g lies 2 dB below it. Below 40 g the wave was unsteady.

**The levels.** A voice is given by its level a metre away, ``S``. In the cup, :data:`MOUTH_M` from the mouth, it is
``S + 20·log₁₀(1 m/5 cm)``, 26 dB more, by the inverse distance law (Wikipedia's "Inverse-square law"); the 5 cm are chosen, and
that a mouth so near is a point is crude. The thread takes that to the far cup (:func:`carry_db`), straight lines between
the readings over the pull's logarithm. In the air the same law goes on: 6 dB less for every doubling of the way, as if the
person spoke without a cup at the mouth.

**The sag.** Pulled with ``T``, a thread of the weight ``w`` a metre hangs through by ``w·L²/(8T)`` in the middle (the parabola of
Wikipedia's "Catenary", good while the sag is small). The cups are held :data:`HEIGHT_M` up; a thread that would sag further
lies on the ground, and one that touches anything carries nothing here (German Wikipedia's "Schnurtelefon": it must not touch
anything anywhere). The same for a thread held fast by a hand and for one hanging slack.

**What it leaves out.** How the cups turn sound into motion and back: it is inside the measured readings, for these cups and this
thread only. The voice's pitches: every level here is for 100 to 1000 Hz. Above, the thread is poor, so of a whisper, a hiss
over several kilohertz, less arrives than the page reckons; the page starts with a quiet voice for that reason. Ground, walls, wind and the air's own damping. That a light
touch lets something through. Lengths over 60 m go beyond the measurement; the author still understood speech at 800 m.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Along the thread, by the echo over 60.4 m; sound in air of 20 °C, m/s.
THREAD_M_S = 3230.0
AIR_M_S = 343.0
#: What a metre of thread takes, dB, 100 to 1000 Hz.
LOSS_DB_M = 0.1
#: What the far cup has over the near one, dB, for a pull by the weight of so many grams; with 7.5 m of thread. Read off
#: the curve drawn in figure 8, not off its points.
MEASURED: tuple[tuple[float, float], ...] = (
    (10.0, -11.5),
    (20.0, -7.5),
    (40.0, -4.5),
    (70.0, -3.5),
    (100.0, -4.0),
    (200.0, -6.5),
    (400.0, -11.5),
    (600.0, -15.5),
    (1000.0, -22.0),
)
MEASURED_M = 7.5
#: Below this pull, g, the wave was unsteady.
STEADY_G = 40.0
#: The thread's mass, kg/m, and standard gravity.
THREAD_KG_M = 6.6e-5
G0 = 9.80665
#: From the mouth to the cup's bottom, and how high the cups are held, m; the quiet around us, dB. All chosen.
MOUTH_M = 0.05
HEIGHT_M = 1.2
QUIET_DB = 30.0

LEVEL_DB = (20.0, 70.0)
LENGTH_M = (5.0, 100.0)
PULL_N = (0.1, 9.8)
THREADS = ("free", "held", "slack")


@dataclass(frozen=True)
class Phone:
    #: S: the voice a metre from the mouth, dB. 30 is a whisper, 60 a conversation (NIOSH); the start is midway, chosen.
    level_db: float = 45.0
    #: L: between the cups.
    length_m: float = 30.0
    #: T: how hard the thread is pulled.
    pull_n: float = 1.0
    #: Free between the cups, held fast in the middle by a hand, or hanging slack.
    thread: str = "free"

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.level_db, LEVEL_DB, "the voice, dB,"),
            (self.length_m, LENGTH_M, "the thread, m,"),
            (self.pull_n, PULL_N, "the pull, N,"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{what} is {low:g} to {high:g}")
        if self.thread not in THREADS:
            raise ValueError(f"the thread is one of {', '.join(THREADS)}")


@dataclass(frozen=True)
class PhoneFigures:
    #: "heard" over the thread, "both" also through the air, "faint" below the quiet; or silent: "slack", "ground", "held".
    outcome: str
    #: When the voice arrives; None where the thread carries none.
    thread_ms: float | None
    air_ms: float
    #: When the thread's sideways wave would: a pluck.
    pluck_ms: float | None
    sag_m: float | None
    #: How long the thread may be at this pull before it lies on the ground.
    longest_m: float
    cup_db: float
    thread_db: float | None
    air_db: float
    #: Pulled so weakly that the measured wave was unsteady.
    unsteady: bool


def pluck_m_s(pull_n: float, kg_m: float = THREAD_KG_M) -> float:
    """``√(T/μ)``: the sideways wave of a stretched thread."""
    return math.sqrt(pull_n / kg_m)


def air_db(level_db: float, metres: float) -> float:
    """``S − 20·log₁₀(d/1 m)``: the voice through open air."""
    return level_db - 20 * math.log10(metres)


def carry_db(length_m: float, pull_n: float) -> float:
    """What the far cup has over the near one: the readings at 7.5 m, and 0.1 dB for every metre more."""
    grams = min(MEASURED[-1][0], max(MEASURED[0][0], 1000 * pull_n / G0))
    after = next(k for k in range(1, len(MEASURED)) if grams <= MEASURED[k][0])
    (g0, e0), (g1, e1) = MEASURED[after - 1], MEASURED[after]
    return e0 + (e1 - e0) * math.log(grams / g0) / math.log(g1 / g0) - LOSS_DB_M * (length_m - MEASURED_M)


def sag_m(length_m: float, pull_n: float) -> float:
    """``w·L²/(8T)``: how far the middle hangs below the cups."""
    return THREAD_KG_M * G0 * length_m**2 / (8 * pull_n)


def _outcome(phone: Phone, sag: float, thread_db: float, through_air: float) -> str:
    if phone.thread == "slack":
        return "slack"
    if sag >= HEIGHT_M:
        return "ground"
    if phone.thread == "held":
        return "held"
    if thread_db < QUIET_DB:
        return "faint"
    return "both" if through_air >= QUIET_DB else "heard"


def figures(phone: Phone) -> PhoneFigures:
    """The page's numbers: when and how loud the voice arrives over the thread and through the air."""
    length, pull = phone.length_m, phone.pull_n
    sag = sag_m(length, pull)
    cup = air_db(phone.level_db, MOUTH_M)
    thread_db = cup + carry_db(length, pull)
    through_air = air_db(phone.level_db, length)
    outcome = _outcome(phone, sag, thread_db, through_air)
    hangs = outcome not in ("slack", "ground")
    carries = hangs and outcome != "held"
    return PhoneFigures(
        outcome=outcome,
        thread_ms=1000 * length / THREAD_M_S if carries else None,
        air_ms=1000 * length / AIR_M_S,
        pluck_ms=1000 * length / pluck_m_s(pull) if carries else None,
        sag_m=sag if hangs else None,
        longest_m=math.sqrt(8 * pull * HEIGHT_M / (THREAD_KG_M * G0)),
        cup_db=cup,
        thread_db=thread_db if carries else None,
        air_db=through_air,
        unsteady=hangs and 1000 * pull / G0 < STEADY_G,
    )
