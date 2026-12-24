"""The compass without a magnet, checked: the bare wheel's swing at the equator, run in the engine's time loop,
against the 11.4 s of the University of California's demonstration 28.66; the swing at 60 degrees against
Wikipedia's period; a ship's error at 20 knots against the 2.5 degrees Chalmers gives for the same latitude, in
his words and in the Anschütz table he quotes; German Wikipedia's 5 degrees at 150 km/h; the turning moment on
the 1910 wheel against Chalmers' 145 grains at an inch; and one damped swing against the closed form (derived).

There is no route: the page draws the browser port (``simulate/gyrocompass.ts``), held to this engine by
``engine-cases.json``. The expected values are worked from the sources' numbers, never by the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gyro_compass as engine

_URL_CHALMERS = "https://www.gutenberg.org/files/57200/57200-h/57200-h.htm"
_CITE_CHALMERS = "T. W. Chalmers, The Gyroscopic Compass: A Non-Mathematical Treatment (London 1920), Project Gutenberg"
_UCSB_URL = "https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/28.66.html"
_UCSB_CITE = "University of California, Santa Barbara, Physics Lecture Demonstrations, 28.66 Constrained gyroscope"

_UCSB = Source(
    cite=_UCSB_CITE,
    url=_UCSB_URL,
    quote="If we make the rotor a thin disc, I⊥/Is = 1/2. For a gyroscope whose flywheel is rotating at 20,000 rpm "
    "(2,094 rad/s), set at the equator, the period of oscillation is 11.4 s. As the latitude angle increases, so "
    "does the period of oscillation.",
)
_UCSB_MOTION = Source(
    cite=_UCSB_CITE,
    url=_UCSB_URL,
    quote="d2θ/dt2 + (ΩLs/I⊥) sin θ = 0. This is similar to the equation for a simple harmonic oscillator … "
    "Eventually, friction in the bearings that support the gyroscope on its horizontal axis damps the motion, and it "
    "stops parallel to Ω.",
)
_ELEVEN = Source(
    cite=_CITE_CHALMERS,
    url=_URL_CHALMERS,
    quote="no matter what may be the size of the wheel, so long as it is in the form of a circular disc, the period of "
    "vibration is determined solely by the speed of the wheel and the speed of rotation of the earth. For a wheel at "
    "the equator running at 20,000 revolutions per minute the period of vibration would be about eleven seconds.",
)
_PERIOD = Source(
    cite="Wikipedia, “Gyrocompass”, §The general and physically relevant case (δ: the co-latitude)",
    url="https://en.wikipedia.org/wiki/Gyrocompass",
    quote="I2α¨≈−I1|ψ˙|Ωsin⁡δα. Therefore we find small oscillations about the north-south line … which corresponds to "
    "a period for the oscillations given by T=2π|ψ˙|ΩI2I1sin⁡δ [the fraction under a root: "
    "T = 2π·√(I2/(I1·|ψ˙|·Ω·sin δ))].",
)
_EARTH = Source(
    cite="Wikipedia, “Earth's rotation”, §Angular speed",
    url="https://en.wikipedia.org/wiki/Earth%27s_rotation",
    quote="The angular speed of Earth's rotation in inertial space is (7.2921150 ± 0.0000001)×10^−5 radians per SI "
    "second.",
)
_SHIP = Source(
    cite=_CITE_CHALMERS,
    url=_URL_CHALMERS,
    quote="Thus in that latitude at the given speed the true north will lie 2.5 deg. eastward of that indicated by the "
    "compass. … In the tables issued in connection with the early Anschütz compass the deviation at 20 knots due "
    "north or south in latitude 60 deg. N. is given as 2.5 deg., while those issued by the Sperry Company give it, "
    "by interpolation, as 2.41 deg.",
)
_FAST = Source(
    cite="Wikipedia (de), “Kreiselkompass”, §Fahrtfehler",
    url="https://de.wikipedia.org/wiki/Kreiselkompass",
    quote="Der Fahrtfehler, d. h. der Winkel, den L→ und die Nordrichtung bei diesem Gleichgewicht einschließen, hängt "
    "ab von der geographischen Breite φ (genauer: cos φ) und der Geschwindigkeit, mit der der Kreisel entlang des "
    "Meridians bewegt wird. … Bei 150 km/h steigt er auf 5°.",
)
_WHEELS = Source(
    cite=_CITE_CHALMERS,
    url=_URL_CHALMERS,
    quote="[Table:] Compass, Wheel diam. in., Wheel weight lbs., Speed r.p.m.: Anschütz 6, 10, 20,000",
)
_FORCE = Source(
    cite=_CITE_CHALMERS,
    url=_URL_CHALMERS,
    quote="Directive Force at Equator. [Table:] Axle (or needle) E. and W., Force Grains, Leverage in.: "
    "Anschütz 145, 1",
)

_OMEGA = 7.292115e-5
_SPIN = 2 * math.pi * 20_000 / 60
#: A grain, kg: the avoirdupois pound's seven-thousandth.
_GRAIN = 0.45359237 / 7000
#: The damped swing: let go 5 degrees off, at the page's damping.
_SMALL_DEG = 5.0
_DAMPING = 0.2


def _swing_by_loop() -> float:
    """From letting go to the first time north is passed is a quarter of a swing; the loop in hundredths of a
    second, the moment of passing between the last two."""
    s = engine.Setup(latitude_deg=0.0, damping_per_s=0.0, start_deg=_SMALL_DEG)
    y, seconds = engine.begin(s), 0.0
    while True:
        after = engine.advance(s, y, 0.01)
        if after.heading_deg <= 0:
            return 4 * (seconds + 0.01 * y.heading_deg / (y.heading_deg - after.heading_deg))
        y, seconds = after, seconds + 0.01


def _latitude_by_hand() -> float:
    """Wikipedia's period with ``I2/I1 = 1/2`` at the co-latitude 30 degrees."""
    return 2 * math.pi * math.sqrt(0.5 / (_SPIN * _OMEGA * 0.5))


def _error(latitude_deg: float, speed_kmh: float) -> float:
    rest = engine.figures(engine.Setup(latitude_deg=latitude_deg, speed_kmh=speed_kmh)).rest_deg
    return math.nan if rest is None else -rest


def _damped_seconds() -> float:
    """One whole damped swing at the equator: ``2π/√(β² − c²/4)`` with ``β² = 2ωΩ``."""
    return 2 * math.pi / math.sqrt(2 * _SPIN * _OMEGA - _DAMPING**2 / 4)


def _damped_by_loop() -> float:
    s = engine.Setup(latitude_deg=0.0, start_deg=_SMALL_DEG)
    return engine.advance(s, engine.begin(s), _damped_seconds()).heading_deg


def _setting(**values: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "latitude_deg": 47.0,
        "spin_rpm": 20_000.0,
        "damping_per_s": _DAMPING,
        "start_deg": 90.0,
        "speed_kmh": 0.0,
        "course_deg": 0.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="equator",
        unit="s",
        # The source reckons with 2π a day, 0.3 % less than the earth's turning in space, and rounds; 5 degrees
        # lengthen the swing by 0.05 %.
        expected=lambda: 11.4,
        measured=_swing_by_loop,
        tolerance=0.01,
        sources=(_UCSB, _ELEVEN),
        setting=_setting(latitude_deg=0.0, damping_per_s=0.0, start_deg=_SMALL_DEG),
    ),
    Case(
        key="latitude",
        unit="s",
        # sin 30° = 1/2: 2π/√(2094.4 · 7.292115e-5) = 16.08 s, √2 times the equator's.
        expected=_latitude_by_hand,
        measured=lambda: engine.figures(engine.Setup(latitude_deg=60.0)).period_s or math.nan,
        tolerance=1e-9,
        sources=(_PERIOD, _EARTH),
        setting=_setting(latitude_deg=60.0),
    ),
    Case(
        key="ship",
        unit="°",
        # 20 knots are 37.04 km/h; the source's 2.5 is given to a tenth.
        expected=lambda: 2.5,
        measured=lambda: _error(60.0, 37.04),
        tolerance=0.02,
        sources=(_SHIP,),
        setting=_setting(latitude_deg=60.0, speed_kmh=37.04),
    ),
    Case(
        key="fast",
        unit="°",
        # The source gives whole degrees; 150/1672.5 is the tangent of 5.12.
        expected=lambda: 5.0,
        measured=lambda: _error(0.0, 150.0),
        tolerance=0.05,
        sources=(_FAST,),
        setting=_setting(latitude_deg=0.0, speed_kmh=150.0),
    ),
    Case(
        key="moment",
        unit="N·m",
        # 145 grains' weight at an inch, 2.34 mN·m; a plain disc gives 2.01, as the real wheel has more of its
        # weight near the rim.
        expected=lambda: 145 * _GRAIN * 9.80665 * 0.0254,
        measured=lambda: engine.figures(engine.Setup(latitude_deg=0.0)).moment_nm,
        tolerance=0.15,
        sources=(_FORCE, _WHEELS),
        setting=_setting(latitude_deg=0.0),
    ),
    Case(
        key="damped",
        unit="°",
        # After one whole swing of 11.56 s the swing has shrunk by exp(−0.1 · 11.56): 5 degrees to 1.57.
        expected=lambda: _SMALL_DEG * math.exp(-_DAMPING / 2 * _damped_seconds()),
        measured=_damped_by_loop,
        # 5 degrees are not quite a small swing: it takes 0.05 % longer.
        tolerance=0.001,
        sources=(_UCSB_MOTION,),
        derived=True,
        setting=_setting(latitude_deg=0.0, start_deg=_SMALL_DEG),
    ),
)
