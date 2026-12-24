"""The moon shakes its head, checked: how far the ellipse alone swings the face
sideways, against German Wikipedia's 6.29°; how far with the sun, against the
7°54′ of the English article; how far the tilt nods it, against 6.688°; what is
seen in six years, against the 59 % every source has; and by hand, one look at a
moon that always shows the same face, and the ellipse alone, whose two extra
strips are spherical lunes.

The task's "±7.9° from the eccentricity" does not hold: at the mean eccentricity
the ellipse gives 6.29°, and the sun's disturbance the rest. The two sources differ
by themselves on the greatest swing: German Wikipedia adds the same three terms to
"about 7.72°", the English one has 7°54′, and the page's six years reach 7.96°.

There is no route: what is measured is the engine's :func:`figures`, which the
browser port (``simulate/libration.ts``) is held to.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import moon_libration as engine

_LIBRATION = "https://en.wikipedia.org/wiki/Libration"
_DE = "https://de.wikipedia.org/wiki/Libration"

_ELLIPSE = Source(
    cite="Wikipedia (deutsch), «Libration», §Berechnung",
    url=_DE,
    quote="Die Große Ungleichheit genügt dann näherungsweise für kleine Exzentrizitäten der Formel "
    "G=T-M=2ε sin(ω_m t) in Bogenmaß, wobei ε die numerische Exzentrizität der Mondbahn ist. In Grad ergibt sich "
    "numerisch G=6,29° sin(ω_m t).",
)
_LONGITUDE = Source(
    cite="Wikipedia, “Libration”, §Lunar libration",
    url=_LIBRATION,
    quote="Libration in longitude results from the eccentricity of the orbit of the Moon around the Earth; the Moon's "
    "rotation sometimes leads and sometimes lags its orbital position. … It can reach 7°54′ in amplitude.",
)
_EVECTION = Source(
    cite="Wikipedia, “Lunar theory”, §Largest or named lunar inequalities",
    url="https://en.wikipedia.org/wiki/Lunar_theory",
    quote="Its principal term is +4586″ sin(2D−l). … The Variation, discovered by Tycho Brahe, is a speeding-up of the "
    "Moon as it approaches new-moon and full-moon, and a slowing-down as it approaches first and last quarter. … Its "
    "principal term is +2370″ sin(2D).",
)
_TILT = Source(
    cite="Wikipedia (deutsch), «Libration», §Berechnung",
    url=_DE,
    quote="Es sei an dieser Stelle angemerkt, dass die Achsneigung des Mondes und die Bahnneigung die Knoten "
    "miteinander teilen, sodass immer η=5,145°+1,543°=6,688° … addieren sich zur Achsneigung (siehe Cassinische "
    "Gesetze). Daher ist B=-6,688° sin(γ).",
)
_SEEN = Source(
    cite="Wikipedia, “Libration”, §Lunar libration",
    url=_LIBRATION,
    quote="This simple picture is only approximately true since over time, slightly more than half (about 59% in "
    "total) of the Moon's surface is seen from Earth because of libration.",
)
_PEEK = Source(
    cite="D. P. Stern, “From Stargazers to Starships”, 4b. Libration of the Moon",
    url="https://pwg.gsfc.nasa.gov/stargaze/Smoon4.htm",
    quote="At any time, only half of the Moon's surface is visible from Earth, but librations allow us to “peek "
    "around the edges.” Over time, up to 59% can be observed, although near the edge, where the line of view is very "
    "slanted, not much detail can be made out.",
)
_CAP = Source(
    cite="Wikipedia, “Spherical cap”, §Volume and surface area",
    url="https://en.wikipedia.org/wiki/Spherical_cap",
    quote="A = 2πr²(1 − cos θ)",
)
_LUNE = Source(
    cite="Wikipedia, “Spherical lune”, §Surface area",
    url="https://en.wikipedia.org/wiki/Spherical_lune",
    quote="The surface area of a spherical lune is 2θR², where R is the radius of the sphere and θ is the dihedral "
    "angle in radians between the two half great circles.",
)

#: The sources' numbers, written out again, not taken from the engine.
_SWING_DEG = 6.29
_SIX_YEARS_D = 6 * 365.25
_HORIZON = (6378.14 - 1737.4) / 384_400


def _setting(eccentricity: float, tilt_deg: float, sun: int) -> dict[str, float | str]:
    """What "Set it up" sets: the path, the axis, the sun's pull (1 or 0), six years gone."""
    return {"eccentricity": eccentricity, "tilt_deg": tilt_deg, "sun": sun, "days": _SIX_YEARS_D}


def _after(eccentricity: float, tilt_deg: float, sun: bool) -> engine.LibrationFigures:
    return engine.figures(engine.Setup(eccentricity, tilt_deg, sun, _SIX_YEARS_D))


CASES: tuple[Case, ...] = (
    Case(
        key="still",
        unit="",
        # A cap reaching asin((R_e − R_m)/d) beyond the hemisphere: (1 + (R_e − R_m)/d)/2 = 0.50604.
        expected=lambda: (1 + _HORIZON) / 2,
        measured=lambda: _after(0.0, 0.0, False).share_earth,
        tolerance=1e-9,
        sources=(_CAP, _PEEK),
        setting=_setting(0.0, 0.0, 0),
        derived=True,
    ),
    Case(
        key="ellipse",
        unit="°",
        expected=lambda: _SWING_DEG,
        measured=lambda: _after(0.0549, 0.0, False).most_lon_deg,
        # The source's formula leaves out the ellipse's higher terms: 6.2933° here, half a unit in its last digit.
        tolerance=1e-3,
        sources=(_ELLIPSE,),
        setting=_setting(0.0549, 0.0, 0),
    ),
    Case(
        key="lunes",
        unit="",
        # Two lunes of 6.29° on top of the look above: 0.50604 + 2·2θR²/(4πR²) = 0.50604 + 2·6.29/360.
        expected=lambda: (1 + _HORIZON) / 2 + 2 * _SWING_DEG / 360,
        measured=lambda: _after(0.0549, 0.0, False).share_earth,
        # The horizon's 0.7° and the lunes add up only nearly, and 6.29° is rounded: a part in ten thousand.
        tolerance=2e-4,
        sources=(_LUNE, _ELLIPSE, _CAP),
        setting=_setting(0.0549, 0.0, 0),
        derived=True,
    ),
    Case(
        key="nod",
        unit="°",
        expected=lambda: 5.145 + 1.543,
        measured=lambda: _after(0.0549, 6.688, True).most_lat_deg,
        # Looked at every half day, the top of the nod is missed by a hair: 6.687991°.
        tolerance=2e-6,
        sources=(_TILT,),
        setting=_setting(0.0549, 6.688, 1),
    ),
    Case(
        key="shake",
        unit="°",
        expected=lambda: 7 + 54 / 60,
        measured=lambda: _after(0.0549, 6.688, True).most_lon_deg,
        # Two of the sun's terms of many: 7.96° here.
        tolerance=0.01,
        sources=(_LONGITUDE, _EVECTION),
        setting=_setting(0.0549, 6.688, 1),
    ),
    Case(
        key="seen",
        unit="",
        expected=lambda: 0.59,
        measured=lambda: _after(0.0549, 6.688, True).share_earth,
        # "About 59 %", a figure of two digits: half a unit in the last is 0.8 %; 58.6 % here.
        tolerance=0.0085,
        sources=(_SEEN, _PEEK),
        setting=_setting(0.0549, 6.688, 1),
    ),
)
