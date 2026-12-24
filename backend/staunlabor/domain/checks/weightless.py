"""To float is to fall, checked: gravity 250 miles up against NASA's 88.8 %; a
scale in a lift against OpenStax's worked example, 825 N for a man of 735 N; how
far a cabin falls in a second against NASA's drop shaft, 132 m in 5.18 s
(derived: ``½·a·t²`` turned round); the aeroplane's arc against NASA's 20 to 25
seconds; the lap of a station against the ISS's 92.9 minutes; and the small rest
a metre from the station's middle against the Clohessy-Wiltshire equations with
the ISS's own lap (derived).

The task's references were written from memory; "Micro-g environment" is now a
redirect to "Weightlessness". That article's "0.384 μg/m" at 400 km (after a
textbook that was not read) lies 2 % under the page's 0.393: 3·GM/r³ with the
Earth's equatorial radius is 3.84 millionths of a **m/s²** a metre, so the digits
may have changed their unit on the way. The page therefore holds itself to the
equation and the station's measured lap, not to that figure.

The page draws the browser port (``simulate/weightless.ts``), held to this
engine by ``engine-cases.json``; the expected values are the sources' numbers
worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import free_fall_cabins as engine

_URL_WEIGHTLESS = "https://en.wikipedia.org/wiki/Weightlessness"
_URL_NASA = "https://www.nasa.gov/centers-and-facilities/glenn/what-is-microgravity/"

_FIELD = Source(
    cite="NASA Glenn Research Center, “What is Microgravity?” (13 February 2009)",
    url=_URL_NASA,
    quote="Many people mistakenly think that gravity does not exist in space. … Earth’s gravitational field at about "
    "250 miles above the surface is 88.8 percent of its strength at the surface.",
)
_LADDER = Source(
    cite="NASA, “What Is Microgravity? (Grades 5-8)”",
    url="https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-microgravity-grades-5-8/",
    quote="In other words, if a person who weighed 100 pounds on Earth’s surface could climb a ladder all the way to "
    "the space station, that person would weigh 90 pounds at the top of the ladder.",
)
_LIFT = Source(
    cite="W. Moebs, S. J. Ling, J. Sanny, University Physics Volume 1 (OpenStax, 2016), §6.1, example 6.3 "
    "“What Does the Bathroom Scale Read in an Elevator?”",
    url="https://openstax.org/books/university-physics-volume-1/pages/6-1-solving-problems-with-newtons-laws",
    quote="Fs = ma + mg. … Fs = (75.0 kg)(9.80 m/s²) + (75.0 kg)(1.20 m/s²) yielding Fs = 825 N. … Thus, the scale "
    "reading in the elevator is greater than his 735-N (165-lb.) weight. … If the elevator is in free fall and "
    "accelerating downward at g, then the scale reading is zero and the person appears to be weightless.",
)
_SHAFT = Source(
    cite="Wikipedia, “Weightlessness”, on NASA's Zero Gravity Research Facility",
    url=_URL_WEIGHTLESS,
    quote="is a 145 m vertical shaft, largely below the ground, with an integral vacuum drop chamber, in which an "
    "experiment vehicle can have a free fall for a duration of 5.18 seconds, falling a distance of 132 m.",
)
_ARC = Source(
    cite="NASA Glenn Research Center, “What is Microgravity?”, §Creating Microgravity",
    url=_URL_NASA,
    quote="The most famous way is by aircraft flying in parabolic arcs to create microgravity for tests and "
    "simulations that last 20-25 seconds.",
)
_SPEEDS = Source(
    cite="Wikipedia (fr), “Vol parabolique”, §Trajectoire formant des paraboles",
    url="https://fr.wikipedia.org/wiki/Vol_parabolique",
    quote="la vitesse linéaire (horizontale) au départ et à la fin de la parabole est de 825 km/h, puis décroit durant "
    "le cabrage de l'avion, n'étant plus que de 530 km/h à inclinaison maximale de 45°",
)
_ISS = Source(
    cite="Wikipedia, “International Space Station”, infobox (read 24 December 2026)",
    url="https://en.wikipedia.org/wiki/International_Space_Station",
    quote="Perigee altitude 413 km (256.6 mi) AMSL; Apogee altitude 423 km (262.8 mi) AMSL … Orbital period "
    "92.9 minutes",
)
_NEIGHBOUR = Source(
    cite="Wikipedia, “Clohessy–Wiltshire equations”",
    url="https://en.wikipedia.org/wiki/Clohessy%E2%80%93Wiltshire_equations",
    quote="Let x,y,z be the relative position of the chaser relative to the target with x radially outward from the "
    "target body … Then, the Clohessy–Wiltshire equations are ẍ = 3n²x + 2nẏ, ÿ = −2nẋ, z̈ = −n²z, where n = √(μ/a³) "
    "is the orbital rate (in units of radians/second) of the target body",
)

#: The sources' numbers, written out by hand.
_MILES_250_KM = 250 * 1.609344
_ISS_KM = (413 + 423) / 2
_ISS_LAP_S = 92.9 * 60
#: 530 km/h at 45°: 104 m/s upwards.
_CLIMB = 104.0


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "cabin": "station",
        "accel_m_s2": 0.0,
        "climb_m_s": _CLIMB,
        "second": 0.0,
        "height_km": 400.0,
        "speed_km_s": 0.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="ladder",
        unit="",
        expected=lambda: 0.888,
        measured=lambda: engine.figures(engine.Setup(height_km=_MILES_250_KM)).push,
        # "About 250 miles": 242 miles would give the 0.888; the page finds 0.885.
        tolerance=0.005,
        sources=(_FIELD, _LADDER),
        setting=_setting(height_km=_MILES_250_KM),
    ),
    Case(
        key="lift",
        unit="",
        # 825 N over 735 N.
        expected=lambda: 825 / 735,
        measured=lambda: engine.figures(engine.Setup(cabin="lift", accel_m_s2=-1.2)).push,
        # The source falls at 9.80 m/s², the page's sphere at 9.82.
        tolerance=0.001,
        sources=(_LIFT,),
        setting=_setting(cabin="lift", accel_m_s2=-1.2),
    ),
    Case(
        key="shaft",
        unit="m",
        # s = ½·a·t², so in the first second 132 m/5.18² = 4.919 m.
        expected=lambda: 132 / 5.18**2,
        measured=lambda: engine.figures(engine.Setup(cabin="lift", accel_m_s2=engine.gravity(0.0))).fall_m,
        # The depth is given to a metre and the time to a hundredth of a second: 0.6 % together.
        tolerance=0.006,
        sources=(_SHAFT,),
        derived=True,
        setting=_setting(cabin="lift", accel_m_s2=engine.gravity(0.0)),
    ),
    Case(
        key="arc",
        unit="s",
        # The middle of 20 to 25 seconds.
        expected=lambda: 22.5,
        measured=lambda: engine.figures(engine.Setup(cabin="plane", climb_m_s=_CLIMB)).arc_s,
        # The source's own span, 2.5 s either way.
        tolerance=2.5 / 22.5,
        sources=(_ARC, _SPEEDS),
        # A moment on the arc, near its top.
        setting=_setting(cabin="plane", second=24.0),
    ),
    Case(
        key="lap",
        unit="min",
        expected=lambda: 92.9,
        measured=lambda: engine.figures(engine.Setup(height_km=_ISS_KM, speed_km_s=7.66)).lap_min,
        # The heights are above a flattened Earth's sea, the page's above a sphere.
        tolerance=0.003,
        sources=(_ISS,),
        setting=_setting(height_km=_ISS_KM, speed_km_s=7.66),
    ),
    Case(
        key="rest",
        unit="10⁻⁶ g",
        # 3n²·1 m with n = 2π/(92.9 min): 3.81·10⁻⁶ m/s², 0.389 millionths of 9.80665.
        expected=lambda: 1e6 * 3 * (2 * math.pi / _ISS_LAP_S) ** 2 / 9.80665,
        measured=lambda: engine.figures(engine.Setup(height_km=_ISS_KM, speed_km_s=7.66)).tide_ug,
        # Twice the lap's own 0.3 %.
        tolerance=0.006,
        sources=(_NEIGHBOUR, _ISS),
        derived=True,
        setting=_setting(height_km=_ISS_KM, speed_km_s=7.66),
    ),
)
