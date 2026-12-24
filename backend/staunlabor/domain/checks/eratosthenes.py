"""How big is the earth? checked: Cleomedes' own sum, a fiftieth of the circle
and 5000 stadia; the shadow a metre's stick did throw in Syene in 240 BC, from
the axis's tilt then (derived); the ground from Lugano to Hamburg, against
Wikipedia's series for the WGS 84 ellipsoid; the way from Syene to Alexandria as
the crow flies, against the great circle's formula; the near sun over a flat
earth that throws the same two shadows (derived); and the whole meridian,
against Wikipedia's polar circumference.

The task's references were written from memory. Cleomedes is read in T. L.
Heath's translation (*Greek Astronomy*, 1932), which Roger Pearse quotes at
length. The row's stadion of 157.5 to 185 m is Wikipedia's "between 150 and 210
m", with 157 m for its shortest named one. No source fetched states the sun's
height over a disc as a formula: the case is derived from a right triangle and
says so. Carman and Evans's paper on Eratosthenes' two earths did not arrive as
a readable file and is not quoted.

There is no time loop: the page draws the browser port
(``simulate/eratosthenes.ts``), held to this engine by ``engine-cases.json``;
what is measured here is the engine's :func:`figures`. The expected values are
the sources' numbers worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eratosthenes as engine

_WIKI = "https://en.wikipedia.org/wiki/"
_HEATH = "Cleomedes, On the orbits of the heavenly bodies I 10, transl. T. L. Heath, Greek Astronomy (London 1932), "
_HEATH += "quoted in R. Pearse, “Cleomedes: how big is the earth?” (2017)"
_URL_HEATH = "https://roger-pearse.com/weblog/2017/04/15/cleomedes-how-big-is-the-earth/"

_PREMISES = Source(
    cite=_HEATH,
    url=_URL_HEATH,
    quote="Let us suppose, in this case too, first, that Syene and Alexandria he [lie] under the same meridian circle, "
    "secondly, that the distance between the two cities is 5,000 stades; and thirdly, that the rays sent down from "
    "different parts of the sun on different parts of the earth are parallel; for this is the hypothesis on which "
    "geometers proceed",
)
_FIFTIETH = Source(
    cite=_HEATH,
    url=_URL_HEATH,
    quote="Whatever ratio, therefore, the arc in the bowl of the sundial has to its proper circle, the arc reaching "
    "from Syene to Alexandria has that ratio to its proper circle. But the arc in the bowl is found to be "
    "one-fiftieth of its proper circle. Therefore the distance from Syene to Alexandria must necessarily be "
    "one-fiftieth part of the great circle of the earth. And the said distance is 5,000 stades; therefore the "
    "complete great circle measures 250,000 stades. Such is Eratosthenes' method.",
)
_FIFTY_TIMES = Source(
    cite="Wikipedia, “Earth's circumference”, §Eratosthenes",
    url=_WIKI + "Earth%27s_circumference",
    quote="This angle was about 7°, or 1/50th the circumference of a circle; assuming the Earth to be perfectly "
    "spherical, he concluded that its circumference was 50 times the known distance from Alexandria to Syene (5,000 "
    "stadia, a figure that was checked yearly), i.e. 250,000 stadia.",
)
_NOON = Source(
    cite="Wikipedia, “Solar zenith angle”, §Formula",
    url=_WIKI + "Solar_zenith_angle",
    quote="Therefore at solar noon, θs=Φ−δ",
)
_TILT = Source(
    cite="Wikipedia, “Axial tilt”, §Earth",
    url=_WIKI + "Axial_tilt",
    quote="Earth currently has an axial tilt of about 23.44°. This value remains about the same relative to a "
    "stationary orbital plane throughout the cycles of axial precession. But the ecliptic (i.e., Earth's orbit) moves "
    "due to planetary perturbations, and the obliquity of the ecliptic is not a fixed quantity. At present, it is "
    "decreasing at a rate of about 46.8″ per century.",
)
_SYENE = Source(
    cite="Wikipedia, “Aswan”, the coordinates",
    url=_WIKI + "Aswan",
    quote="24°05′20″N 32°53′59″E",
)
_ALEXANDRIA = Source(
    cite="Wikipedia, “Alexandria”, the coordinates",
    url=_WIKI + "Alexandria",
    quote="31°11′51″N 29°53′33″E",
)
_SERIES = Source(
    cite="Wikipedia, “Meridian arc”, §Numerical expressions",
    url=_WIKI + "Meridian_arc",
    quote="Substituting the values for the semi-major axis and eccentricity of the WGS 84 ellipsoid gives "
    "m(φ)=(111132.95255φ(∘)−16038.509sin2φ+16.833sin4φ−0.022sin6φ+0.00003sin8φ) metres",
)
_LUGANO = Source(
    cite="Wikipedia, “Lugano”, the coordinates",
    url=_WIKI + "Lugano",
    quote="46°00′18″N 08°57′09″E",
)
_HAMBURG = Source(
    cite="Wikipedia, “Hamburg”, the coordinates",
    url=_WIKI + "Hamburg",
    quote="53°33′N 10°00′E",
)
_CIRCLE = Source(
    cite="Wikipedia, “Great-circle distance”, §Formulae",
    url=_WIKI + "Great-circle_distance",
    quote="Then Δσ, the central angle between them, is given by the spherical law of cosines if one of the poles is "
    "used as an auxiliary third point on the sphere: Δσ=arccos(sinϕ1sinϕ2+cosϕ1cosϕ2cosΔλ). … the actual arc length d "
    "on a sphere of radius r can be trivially computed as d=rΔσ.",
)
_RECTIFYING = Source(
    cite="Wikipedia, “Meridian arc”, §Full meridian (polar perimeter)",
    url=_WIKI + "Meridian_arc",
    quote="Therefore, the rectifying Earth radius is: Mr=0.5(a+b)/c0. It can be evaluated as 6367449.146 m.",
)
_NEAR_SUN = Source(
    cite="European Commission, eTwinning, “Eratosthenes 2024”, the historical experiment",
    url="https://school-education.ec.europa.eu/en/etwinning/projects/eratosthenes-2024/twinspace/pages/"
    "historical-experiment",
    quote="The Earth is flat, but in this case the Sun would be sufficiently close for there to be a significant "
    "divergence in its rays reaching distant objects: since objects of identical length have shadows of different "
    "length and no shadow at all when vertically underneath the Sun (zero angle).",
)
_HUAINANZI = Source(
    cite="Wikipedia, “Flat Earth”, §Ancient China",
    url=_WIKI + "Flat_Earth",
    quote="As noted in the book Huainanzi, in the 2nd century BC, Chinese astronomers effectively inverted "
    "Eratosthenes' calculation of the curvature of the Earth to calculate the height of the Sun above the Earth.",
)
_POLAR = Source(
    cite="Wikipedia, “Earth's circumference”, the introduction",
    url=_WIKI + "Earth%27s_circumference",
    quote="The polar circumference equals 40,007.863 km (24,859.734 mi) and corresponds to the perimeter of an "
    "ellipse, a complicated formula involving Earth's polar radius and Earth's flattening.",
)

#: The sources' numbers, written out again by hand.
_SYENE_DEG = 24 + 5 / 60 + 20 / 3600
_LUGANO_DEG = 46 + 0 / 60 + 18 / 3600
_HAMBURG_DEG = 53.55
#: The page's trials: Syene and Alexandria in 240 BC, Cleomedes' round numbers, Lugano and Hamburg at an equinox.
_PAGE = engine.Trial()
_CLEOMEDES = engine.Trial(south_deg=24.0, north_deg=31.2, east_deg=0.0, sun_deg=24.0, measure="stadia")
_SWISS = engine.Trial(south_deg=46.005, north_deg=53.55, east_deg=1.0475, third_deg=24.0889, sun_deg=0.0)
_CROW = engine.Trial(measure="direct")


def _series_m(lat_deg: float) -> float:
    """The source's ``m(φ)`` on the WGS 84 ellipsoid, m from the equator."""
    r = math.radians(lat_deg)
    waves = (-16038.509, 16.833, -0.022, 0.00003)
    return 111132.95255 * lat_deg + sum(c * math.sin(2 * (k + 1) * r) for k, c in enumerate(waves))


def _syene_shadow_m() -> float:
    """The tilt 22.39 centuries before 2000 (240 BC is the year −239), and a
    metre's shadow at Syene's coordinates."""
    tilt = 23.44 + 46.8 / 3600 * 22.39
    return math.tan(math.radians(_SYENE_DEG - tilt))


def _crow_m() -> float:
    """The source's law of cosines from Syene to Alexandria, 3.0° of longitude apart."""
    a, b, east = (math.radians(x) for x in (_SYENE_DEG, 31 + 11 / 60 + 51 / 3600, 3.0))
    return 6_367_449.146 * math.acos(math.sin(a) * math.sin(b) + math.cos(a) * math.cos(b) * math.cos(east))


def _setting(trial: engine.Trial, world: str = "ball") -> dict[str, float | str]:
    """What the page's "Set it up" sets: a trial's places, sun, reading and ground, and the world drawn."""
    return {
        "south_deg": trial.south_deg,
        "north_deg": trial.north_deg,
        "east_deg": trial.east_deg,
        "third_deg": trial.third_deg,
        "sun_deg": trial.sun_deg,
        "error_mm": trial.error_mm,
        "stadion_m": trial.stadion_m,
        "measure": trial.measure,
        "world": world,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="cleomedes",
        unit="",
        # Fifty times 5000 stadia.
        expected=lambda: 50 * 5000.0,
        measured=lambda: engine.figures(_CLEOMEDES).girth_m / _CLEOMEDES.stadion_m,
        # 7.2° read back from its shadow: rounding only.
        tolerance=1e-9,
        sources=(_PREMISES, _FIFTIETH, _FIFTY_TIMES),
        setting=_setting(_CLEOMEDES),
    ),
    Case(
        key="syene",
        unit="m",
        # 24.0889° − 23.7311° = 0.3578°: 6.2 mm.
        expected=_syene_shadow_m,
        measured=lambda: engine.figures(_PAGE).south_shadow_m,
        # The page's sun is rounded to 23.73°, a thousandth of a degree on 0.36°.
        tolerance=0.01,
        sources=(_NOON, _TILT, _SYENE),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="ground",
        unit="m",
        # The series' two arcs from the equator, 839,189 m apart.
        expected=lambda: _series_m(_HAMBURG_DEG) - _series_m(_LUGANO_DEG),
        measured=lambda: engine.figures(_SWISS).north_m,
        # The series is rounded to millimetres.
        tolerance=1e-8,
        sources=(_SERIES, _LUGANO, _HAMBURG),
        setting=_setting(_SWISS),
    ),
    Case(
        key="crow",
        unit="m",
        # 7.588° on a sphere of 6367.449 km: 843.3 km, 7 % more than the 787.7 km due north.
        expected=_crow_m,
        measured=lambda: engine.figures(_CROW).ground_m,
        # The coordinates' seconds against the page's four digits: 4 m.
        tolerance=2e-5,
        sources=(_CIRCLE, _RECTIFYING, _SYENE, _ALEXANDRIA),
        setting=_setting(_CROW),
    ),
    Case(
        key="disc",
        unit="m",
        # 797.86 km / tan 7.2° = 6316 km, the ground by the source's series.
        expected=lambda: (_series_m(31.2) - _series_m(24.0)) / math.tan(math.radians(7.2)),
        measured=lambda: engine.figures(_CLEOMEDES).disc_sun_m,
        # The series is rounded to millimetres.
        tolerance=1e-8,
        sources=(_NEAR_SUN, _HUAINANZI, _FIFTY_TIMES, _SERIES),
        derived=True,
        setting=_setting(_CLEOMEDES, "disc"),
    ),
    Case(
        key="meridian",
        unit="m",
        # The source's 40,007.863 km.
        expected=lambda: 40_007_863.0,
        measured=lambda: engine.figures(_PAGE).meridian_m,
        # The source is rounded to a metre.
        tolerance=2e-8,
        sources=(_POLAR, _RECTIFYING),
        setting=_setting(_PAGE),
    ),
)
