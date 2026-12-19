"""The corner reflector, checked: three mirrors at right angles reverse every
direction, against English Wikipedia's "Corner reflector"; a triangular prism
seen head-on returns light from two thirds of its opening, against a patent's
"one-third" of dead corners; angles between the faces 1′ off a right angle
split the light into six beams 3.27·n·δ off the way back, against Degnan's
slide and Yoder's bound; a fused-silica corner's total reflection fails 16.6°
off its axis, derived from the critical angle and Snell's law (Degnan: "> 17°");
its returned beam's middle is half as bright 13° off, against Degnan's 13°; and
light to the Moon and back takes 2.57 s at Murphy's mean distance.

The task's references were written from memory. Eckhardt's "Simple model of
corner reflector phenomena" (*Appl. Opt.* 10, 1559, 1971) was read in its
abstract only, which states no figure; the effective area's numbers come from
Degnan's slides for the SLR school (Stuttgart, 2019) instead, whose printed formula for
η lost a ``μ`` and a 2 (its figures, 9° and 13°, are the two-circle overlap's).

There is no time loop: the page draws the browser port (``simulate/catseye.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures` and the functions the page calls. The expected values
are the sources' statements worked by hand, never the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import corner_reflector as engine

_URL_CORNER = "https://en.wikipedia.org/wiki/Corner_reflector"
_URL_DEGNAN = (
    "https://ilrs.cddis.eosdis.nasa.gov/2019_Technical_Workshop/docs/2019/presentations/SLRschool/Session1/"
    "SLRschool_session1_Degnan_presentation.pdf"
)
_CITE_DEGNAN = (
    "J. J. Degnan, “An Introduction to Satellite Laser Ranging Technology and its Applications: Part 1: Technology”, "
    "SLR School, Stuttgart, 20 October 2019, slide"
)

_CORNER = Source(
    cite="Wikipedia, “Corner reflector”, §Principle",
    url=_URL_CORNER,
    quote="The incoming ray is reflected three times, once by each surface, which results in a reversal of direction. "
    "… When the ray reflects from the first side, say x, the ray's x component, a, is reversed to −a without changing "
    "the y and z components, resulting in a direction of [−a, b, c]. Similarly, when reflected from side y and finally "
    "from side z, the b and c components are reversed. Therefore, the ray direction goes from [a, b, c] to [−a, b, c] "
    "to [−a, −b, c] to [−a, −b, −c], and it leaves the corner reflector with all three components of direction "
    "exactly reversed.",
)
_RETRO = Source(
    cite="Wikipedia, “Retroreflector”, §Corner reflector",
    url="https://en.wikipedia.org/wiki/Retroreflector",
    quote="A set of three mutually perpendicular reflective surfaces, placed to form the internal corner of a cube, "
    "work as a retroreflector.",
)
_STRIPE = Source(
    cite="US patent 11,124,932 B1, “Retroreflective traffic stripe for both dry and wet weather conditions”, "
    "description of the dead areas 20",
    url="https://patents.google.com/patent/US11124932B1/en",
    quote="When illuminated by rays parallel to the optical axis 19, rays entering the darkened corners 20 do not "
    "achieve full retroreflectivity because these rays only undergo two reflections from two of the cube corner faces "
    "rather than three reflections from all three faces as needed for full retroreflection. These dead areas 20 "
    "together correspond to one-third of the triangular aperture and thus represent a 33% optical loss in "
    "retroreflectivity for the triangular aperture complete cube corner prism.",
)
_MICROCUBES = Source(
    cite="US patent 6,767,102 B1, “Retroreflective articles having microcubes”, background",
    url="https://patents.google.com/patent/US6767102B1/en",
    quote="the use of hexagonal or rectangular microcubes instead of triangular microcubes advantageously increases "
    "the active aperture of the article as projected parallel to the principal refracted ray from 66% or less to "
    "essentially 100%.",
)
_SPOILED = Source(
    cite=f"{_CITE_DEGNAN} 29, “Spoiled” Retroreflectors",
    url=_URL_DEGNAN,
    quote="If we offset one or more (N = 1 to 3) of the cube dihedral angles from 90° by an amount δ, the central lobe "
    "of the FFDP splits into 2N spots. • If n is the cube index of refraction, the mean angular distance of the lobe "
    "from the center of the original Airy pattern increases linearly with the dihedral angle offset, δ, according to "
    "γ = (4/3)√6 nδ = 3.27nδ",
)
_YODER = Source(
    cite="P. R. Yoder, “Study of Light Deviation Errors in Triple Mirrors and Tetrahedral Prisms”, "
    "J. Opt. Soc. Am. 48, 496 (1958), abstract",
    url="https://doi.org/10.1364/JOSA.48.000496",
    quote="It is shown that if the dihedral angles of a given reflector are in error by a tolerance amount ± θ, the "
    "resulting deviation errors of that reflector will not exceed 3.26 θ for a triple mirror or 3.26 Nθ for a "
    "tetrahedral prism of refractive index N.",
)
_PMMA = Source(
    cite="Wikipedia, “Poly(methyl methacrylate)”, infobox",
    url="https://en.wikipedia.org/wiki/Poly(methyl_methacrylate)",
    quote="Refractive index (nD) 1.4905 at 589.3 nm",
)
_LEAK = Source(
    cite=f"{_CITE_DEGNAN} 17, Three Types of Cube Corners",
    url=_URL_DEGNAN,
    quote="Uncoated Solid (TIR) … Apollo, LAGEOS, AJISAI, ETS-VIII … Fewer thermal problems but TIR “leaks” at "
    "incidence angles > 17°.",
)
_CRITICAL = Source(
    cite="Wikipedia, “Total internal reflection”, §Critical angle",
    url="https://en.wikipedia.org/wiki/Total_internal_reflection",
    quote="For light waves incident from an “internal” medium with a single refractive index n1, to an “external” "
    "medium with a single refractive index n2, the critical angle is given by θc = arcsin(n2/n1)",
)
_SNELL = Source(
    cite="Wikipedia, “Snell's law”",
    url="https://en.wikipedia.org/wiki/Snell%27s_law",
    quote="The law states that, for a given pair of media, the ratio of the sines of angle of incidence (θ1) and angle "
    "of refraction (θ2) is equal to the refractive index of the second medium with regard to the first (n2,1) which "
    "is equal to the ratio of the refractive indices (n2/n1) of the two media",
)
_HALF = Source(
    cite=f"{_CITE_DEGNAN} 20, Peak Cross-Section vs Incidence Angle",
    url=_URL_DEGNAN,
    quote="Thus, the peak optical cross-section in the center of the reflected lobe falls off as σeff(θinc) = "
    "η²(θinc)σcc … The 50% and 0% efficiency points for fused silica (n=1.455) are 13° and 45° respectively.",
)
_MURPHY = Source(
    cite="T. W. Murphy, “Lunar laser ranging: the millimeter challenge”, Rep. Prog. Phys. 76, 076901 (2013), §1.2",
    url="https://arxiv.org/abs/1309.6294",
    quote="While the semi-major axis of the lunar orbit is 384,402 km, the time-averaged distance between Earth and "
    "Moon centers is 385,000.6 km, corresponding to 2.56 s of round-trip light travel time.",
)
_LLR = Source(
    cite="Wikipedia, “Lunar Laser Ranging experiments”, §Principle",
    url="https://en.wikipedia.org/wiki/Lunar_Laser_Ranging_experiments",
    quote="To compute the lunar distance precisely, many factors must be considered in addition to the round-trip "
    "time of about 2.5 seconds.",
)
_C = Source(
    cite="Wikipedia, “Speed of light”, §Numerical value, notation, and units",
    url="https://en.wikipedia.org/wiki/Speed_of_light",
    quote="The constant c is defined in the International System of Units (SI) as exactly 299792458 m/s.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_SILICA = 1.455
_PMMA_N = 1.4905
_MOON_KM = 385_000.6
_C_M_S = 299_792_458.0


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's corner of mirrors, the lamp
    20° off its axis and 50 m away, the eye 0.85 m above it, and what the case
    changes."""
    out: dict[str, float | str] = {
        "kind": "mirrors",
        "tilt_deg": 20.0,
        "turn_deg": 0.0,
        "error_arcmin": 0.0,
        "distance_m": 50.0,
        "eye_m": 0.85,
    }
    out.update(values)
    return out


def _corner(**values: float | str) -> engine.Corner:
    return engine.Corner(**_setting(**values))  # type: ignore[arg-type]


def _reversed_by_hand() -> float:
    """The source's three steps on the light's direction from 37° off the axis,
    turned 23°: each reflection reverses one component; the angle, in degrees,
    between what leaves and the way back."""
    t, p = math.radians(37.0), math.radians(23.0)
    s = (
        math.cos(t) / math.sqrt(3) + math.sin(t) * 2 / math.sqrt(6) * math.cos(p),
        math.cos(t) / math.sqrt(3) + math.sin(t) * (-math.cos(p) / math.sqrt(6) + math.sin(p) / math.sqrt(2)),
        math.cos(t) / math.sqrt(3) + math.sin(t) * (-math.cos(p) / math.sqrt(6) - math.sin(p) / math.sqrt(2)),
    )
    a, b, c = (-x for x in s)
    out = (-a, -b, -c)
    cos_back = sum(o * w for o, w in zip(out, s, strict=True)) / math.sqrt(sum(o * o for o in out))
    return math.degrees(math.acos(min(1.0, cos_back)))


def _leak_by_hand(n: float) -> float:
    """Where total reflection fails, by hand: the face normal is arccos(1/√3) =
    54.74° from the axis; tilted towards it by 54.74° − arcsin(1/n) inside, the
    light meets that face at the critical angle; outside, Snell's law."""
    inside = math.acos(1 / math.sqrt(3)) - math.asin(1 / n)
    return math.degrees(math.asin(n * math.sin(inside)))


CASES: tuple[Case, ...] = (
    Case(
        key="reversal",
        unit="°",
        # [a, b, c] → [−a, −b, −c]: exactly the way back, 0°.
        expected=_reversed_by_hand,
        measured=lambda: max(
            math.degrees(b.deviation_rad) for b in engine.beams(_corner(tilt_deg=37.0, turn_deg=23.0))
        ),
        # Three exact reflections in floating point: only the last bits may differ.
        tolerance=1e-9,
        sources=(_CORNER, _RETRO),
        setting=_setting(tilt_deg=37.0, turn_deg=23.0),
    ),
    Case(
        key="triangle",
        unit="",
        # A third of the triangle is dead: 2/3 returns light.
        expected=lambda: 1 - 1 / 3,
        measured=lambda: engine.figures(_corner(kind="prism", tilt_deg=0.0)).efficiency,
        # The hexagon's area over the triangle's, by clipping: rounding only.
        tolerance=1e-9,
        sources=(_STRIPE, _MICROCUBES),
        setting=_setting(kind="prism", tilt_deg=0.0),
    ),
    Case(
        key="spoiled",
        unit="′",
        # (4/3)·√6 · 1.4905 · 1′ = 4.868′ off the way back.
        expected=lambda: 4 / 3 * math.sqrt(6) * _PMMA_N * 1.0,
        measured=lambda: engine.figures(_corner(kind="prism", tilt_deg=0.0, error_arcmin=1.0)).deviation_deg * 60,
        # The source's line is the small-angle limit: at 1′ the exact trace is 0.015 % less.
        tolerance=1e-3,
        sources=(_SPOILED, _YODER, _PMMA),
        setting=_setting(kind="prism", tilt_deg=0.0, error_arcmin=1.0),
    ),
    Case(
        key="tir_leak",
        unit="°",
        # 54.74° − arcsin(1/1.455) = 11.32° inside; arcsin(1.455 · sin 11.32°) = 16.59° outside.
        expected=lambda: _leak_by_hand(_SILICA),
        measured=lambda: engine.figures(_corner(kind="moon", tilt_deg=16.0)).tir_limit_deg or 0.0,
        # The same two steps by another hand.
        tolerance=1e-9,
        sources=(_LEAK, _CRITICAL, _SNELL),
        derived=True,
        setting=_setting(kind="moon", tilt_deg=16.0),
    ),
    Case(
        key="half_power",
        unit="",
        # The source's 50 % at 13°: η² = 0.5.
        expected=lambda: 0.5,
        measured=lambda: engine.figures(_corner(kind="moon", tilt_deg=13.0)).peak,
        # The slide gives whole degrees: from 12.5° to 13.5° the page's η² runs from 0.510 to 0.477, 2 % over to 5 % under.
        tolerance=0.05,
        sources=(_HALF, _SNELL),
        setting=_setting(kind="moon", tilt_deg=13.0),
    ),
    Case(
        key="moon_trip",
        unit="s",
        # 2 · 385,000.6 km / 299,792.458 km/s = 2.5684 s.
        expected=lambda: 2 * _MOON_KM * 1000 / _C_M_S,
        measured=lambda: engine.figures(_corner(kind="moon", tilt_deg=0.0)).round_trip_s,
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_MURPHY, _LLR, _C),
        setting=_setting(kind="moon", tilt_deg=0.0),
    ),
)
