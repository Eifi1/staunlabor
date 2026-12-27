"""The wheel that steers itself, checked: the rolling radii's difference a bend of 300 m
asks for, against the table of a Delft thesis; a taper of 1 in 40, against the 24 m
German Wikipedia gives; the swings a second, against Klingel's formula as it prints it; a
pair set down 3 mm off the middle, 3 mm off on the other side half a wave later (The
Contact Patch); the offset in a bend, against Redtenbacher's relation; and the
tightest bend without a flange, from the same relation turned round (derived).

What is measured is the engine's :func:`figures` and, where a path is asked for, its
:func:`run`, the step the page draws. None of the cases holds the model against a
measured train.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import railway_wheelset as engine

_URL_DELFT = "https://repository.tudelft.nl/file/File_9d98f82b-3d19-4fa0-8827-5e5678855e7a"
_CITE_DELFT = "I. Y. Shevtsov, Wheel/Rail Interface Optimisation (thesis, TU Delft, 2008)"

_TABLE = Source(
    cite=f"{_CITE_DELFT}, §2.2.2, eq. 2.7 and Table 2.1, p. 17",
    url=_URL_DELFT,
    quote="Let us consider equation (2.7) assuming that flangeway clearance is sufficient, and that the distance "
    "between the contact points 2b is equal to track width 2b = s = 1.5 m. The required values of the RRD for passing "
    "curve with radius R without slippage are presented in Table 2.1 (wheel radius r is presented in brackets). … "
    "R, m: 300 … Δr, mm (r=0.460 m): 2.300",
)
_REDTENBACHER = Source(
    cite=f"{_CITE_DELFT}, §2.2.2, eq. 2.8, p. 16",
    url=_URL_DELFT,
    quote="Redtenbacher (see Iwnicki [2006]) provided the first theoretical analysis on this matter in 1855. … the "
    "relationship between lateral displacement y of the wheelset and curve radius R can be derived as follows: "
    "y = rb/(γR).",
)
_CLEARANCE = Source(
    cite=f"{_CITE_DELFT}, §2.2.2, p. 17",
    url=_URL_DELFT,
    quote="The application of Redtenbacher’s formula shows that a wheelset will be able to move outwards to achieve "
    "pure rolling only if either the radius of curvature or the flangeway clearance is sufficiently large.",
)
_SINUSLAUF = Source(
    cite="Wikipedia (de), “Sinuslauf”",
    url="https://de.wikipedia.org/wiki/Sinuslauf",
    quote="Bei einem Kegel des Radprofils von 1:40 (Wellenlänge ca. 24 m) hat der Sinuslauf eine Frequenz ca. 1-2 Hz "
    "je nach Fahrgeschwindigkeit.",
)
_KLINGEL = Source(
    cite="Wikipedia (de), “Äquivalente Konizität”, §Klingel’sche Formel",
    url="https://de.wikipedia.org/wiki/%C3%84quivalente_Konizit%C3%A4t",
    quote="Eine Formel für die Frequenz dieser wellenförmigen Bewegung des freien Radsatzes leitete Baurat Johannes "
    "Klingel aus Karlsruhe 1883 her: f = v/(2π)·√(2 tan γ/(s r₀)) … s … Stützweite (in der Regel bei Normalspur "
    "1500 mm)",
)
_ANTALI = Source(
    cite="M. Antali, G. Stepan, S. J. Hogan, “Kinematic oscillations of railway wheelsets” (2015), §5.1",
    url="https://www.mm.bme.hu/~antali/pub/J1_Antali_2015_arch.pdf",
    quote="Hence Klingel’s formula underestimates the accurate value of the natural angular frequency ω. … The "
    "relative error, approximated by rh/2d for small h, remains around 2-3% in practice, for commonly used geometries "
    "of wheelsets and rails",
)
_PATCH = Source(
    cite="The Contact Patch, R0418 “Hunting”, §Wavelength formula (archived 2022-08-18)",
    url="https://web.archive.org/web/20220818020718/https://the-contact-patch.com/book/rail/r0418-hunting",
    quote="Hence, the wheelset starts 3 mm to the left and as it rolls forward it returns to its reference position on "
    "the track centreline, crosses the centreline, and continues moving to the right until it reaches an extreme "
    "deviation of - 3 mm",
)
_PLAY = Source(
    cite="The Contact Patch, R0418 “Hunting” (archived 2022-08-18)",
    url="https://web.archive.org/web/20220818020718/https://the-contact-patch.com/book/rail/r0418-hunting",
    quote="Because of the limited flange clearance, the range of variation of y is usually no more than ± 8 mm.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_HALF_SPACING_M = 0.75
_WHEEL_M = 0.46
_ONE_IN_20 = 0.05


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "taper": _ONE_IN_20,
        "radius_m": _WHEEL_M,
        "play_m": 0.008,
        "track": "bend",
        "bend_m": 2000.0,
        "start_m": 0.0,
        "speed_kmh": 100.0,
    }
    out.update(values)
    return out


def _middle_of_the_swing() -> float:
    """Halfway between the furthest in and the furthest out the pair rolls in the page's bend."""
    offsets = engine.run(engine.Setup()).offsets
    return (max(offsets) + min(offsets)) / 2


CASES: tuple[Case, ...] = (
    Case(
        key="difference",
        unit="m",
        # The table's entry: 2.300 mm.
        expected=lambda: 2.300e-3,
        measured=lambda: engine.figures(engine.Setup(bend_m=300.0), 100.0).difference_m,
        # 1.5 · 0.46/300 is 2.3 mm to the last bits.
        tolerance=1e-9,
        sources=(_TABLE,),
        setting=_setting(bend_m=300.0),
    ),
    Case(
        key="forty",
        unit="m",
        expected=lambda: 24.0,
        # The source does not say how large its wheel is; one of 0.5 m gives 24.3 m.
        measured=lambda: (
            engine.figures(engine.Setup(taper=0.025, radius_m=0.5, track="straight", start_m=0.005), 100.0).wave_m
            or 0.0
        ),
        # "ca. 24 m", rounded to whole metres, for a wheel it does not name.
        tolerance=0.03,
        sources=(_SINUSLAUF,),
        setting=_setting(taper=0.025, radius_m=0.5, track="straight", start_m=0.005),
    ),
    Case(
        key="frequency",
        unit="Hz",
        # 200/3.6/(2π)·√(2·0.1/(1.5·0.46)) = 4.76 a second.
        expected=lambda: 200 / 3.6 / (2 * math.pi) * math.sqrt(2 * 0.1 / (1.5 * _WHEEL_M)),
        measured=lambda: (
            engine.figures(engine.Setup(taper=0.1, track="straight", start_m=0.005), 200.0).frequency_hz or 0.0
        ),
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_KLINGEL, _ANTALI),
        setting=_setting(taper=0.1, track="straight", start_m=0.005, speed_kmh=200.0),
    ),
    Case(
        key="mirrored",
        unit="m",
        expected=lambda: -0.003,
        measured=lambda: min(engine.run(engine.Setup(radius_m=0.5, track="straight", start_m=0.003)).offsets),
        # The path is looked at every 10 cm; the turning point may lie 5 cm beside.
        tolerance=2e-4,
        sources=(_PATCH,),
        setting=_setting(radius_m=0.5, track="straight", start_m=0.003),
    ),
    Case(
        key="balance",
        unit="m",
        # 0.46 · 0.75/(0.05 · 2000) = 3.45 mm.
        expected=lambda: _WHEEL_M * _HALF_SPACING_M / (_ONE_IN_20 * 2000),
        measured=_middle_of_the_swing,
        # As above: the path is looked at every 10 cm.
        tolerance=2e-4,
        sources=(_REDTENBACHER,),
        setting=_setting(),
    ),
    Case(
        key="tightest",
        unit="m",
        # y = rb/(γR) turned round for y = 8 mm: 0.46 · 0.75/(0.05 · 0.008) = 862.5 m.
        expected=lambda: _WHEEL_M * _HALF_SPACING_M / (_ONE_IN_20 * 0.008),
        measured=lambda: engine.figures(engine.Setup(bend_m=862.5), 100.0).tightest_m or 0.0,
        tolerance=1e-9,
        sources=(_REDTENBACHER, _CLEARANCE, _PLAY),
        derived=True,
        setting=_setting(bend_m=862.5),
    ),
)
