"""Ebb and flow, checked: the moon's tidal acceleration along its line, against
English Wikipedia's ``2·Δr·G·M/R³`` with its own table's masses and distances;
the moon's bulge under it, against Hendershott's 35.8 cm; the sun's tide against
the moon's, against German Wikipedia's table of masses and distances; the range
at spring tide with the moon and the sun at their nearest, against English
Wikipedia's 93 cm; the time from high water to high water with the moon alone,
against the M₂ tide's period; and spring tide to spring tide, against the MSf
tide's.

The task's references were written from memory. "Tide", "Tidal force" and
"Theory of tides" hold; the equilibrium tide's height is in none of them as a
formula, so it is taken from Hendershott's lecture notes (WHOI's summer
programme in geophysical fluid dynamics), which give it and the potential it
comes from. German Wikipedia's "je ca. 45 cm in Mondrichtung" was not used (it
matches neither the bulge nor the range), nor its spring-to-neap extremes 1.72
and 4.52, which pair a spring tide of one sky with a neap tide of another.

There is no time loop: the page draws the browser port (``simulate/tides.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' figures, or their formulas worked by hand with their own numbers,
never the engine's closed forms.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tides as engine

_URL_TIDE = "https://en.wikipedia.org/wiki/Tide"
_URL_FORCE = "https://en.wikipedia.org/wiki/Tidal_force"
_URL_THEORY = "https://en.wikipedia.org/wiki/Theory_of_tides"
_URL_DE = "https://de.wikipedia.org/wiki/Gezeiten"
_URL_WHOI = "https://www.whoi.edu/cms/files/lecture01_21351.pdf"
_CITE_WHOI = "M. Hendershott, “Lecture 1: Introduction to ocean tides”, WHOI GFD Program"

_AXIAL = Source(
    cite="Wikipedia, “Tidal force”, §Formulation",
    url=_URL_FORCE,
    quote="a→t,axial ≈ ±r̂ 2Δr G M/R³ … In the plane perpendicular to that axis, the tidal acceleration is "
    "directed inwards (towards the center where ∆r is zero), and its magnitude is ½|a→t,axial| in linear "
    "approximation as in Figure 2.",
)
_TABLE = Source(
    cite="Wikipedia, “Tidal force”, §Size and distance, the table",
    url=_URL_FORCE,
    quote="Moon | 7.34×10²² kg | Earth | 6.37×10⁶ m | 3.84×10⁸ m | 1.1×10⁻⁶ m⋅s⁻² … G is the gravitational "
    "constant = 6.674×10⁻¹¹ m³⋅kg⁻¹⋅s⁻²",
)
_PULL = Source(
    cite="Wikipedia, “Tidal force”, §Formulation",
    url=_URL_FORCE,
    quote="For example, the lunar tidal acceleration at the Earth's surface along the Moon–Earth axis is about "
    "1.1×10−7 g, while the solar tidal acceleration at the Earth's surface along the Sun–Earth axis is about "
    "0.52×10−7 g, where g is the gravitational acceleration at the Earth's surface.",
)
_BULGE = Source(
    cite=f"{_CITE_WHOI}, §2, eq. (3)",
    url=_URL_WHOI,
    quote="where the first term on the right is lunar gravity, the second is the centrifugal force and the term on "
    "the right is the net gravitational force of the Earth. Isolating h we get: h = a⁴m/(r³M) = 35.8cm (3)",
)
_POTENTIAL = Source(
    cite=f"{_CITE_WHOI}, §5, eq. (6) and (7)",
    url=_URL_WHOI,
    quote="Hence the potential may be truncated at n = 2. … V(P) ≃ (GM/R)(ρ/R)² P₂(cos ξ). … The coefficient "
    "3GMρ²/4R₀³ is referred to as the Doodson constant, D. For the Moon, D_Moon/g = 26.75 cm and for the Sun, "
    "D_sun = 0.4605 D_Moon.",
)
_RANGES = Source(
    cite="Wikipedia, “Tide”, §Amplitude and cycle time",
    url=_URL_TIDE,
    quote="The theoretical amplitude of oceanic tides caused by the Moon is about 54 centimetres (21 in) at the "
    "highest point, … The Sun similarly causes tides, of which the theoretical amplitude is about 25 centimetres "
    "(9.8 in) (46% of that of the Moon) with a cycle time of 12 hours. At spring tide, the two effects add to each "
    "other to a theoretical level of 79 centimetres (31 in), while at neap tide the theoretical level is reduced "
    "to 29 centimetres (11 in).",
)
_CLOSEST = Source(
    cite="Wikipedia, “Tide”, §Amplitude and cycle time",
    url=_URL_TIDE,
    quote="This causes a variation in the tidal force and theoretical amplitude of about ±18% for the Moon and ±5% "
    "for the Sun. If both the Sun and Moon were at their closest positions and aligned at new moon, the theoretical "
    "amplitude would reach 93 centimetres (37 in).",
)
_NEAREST = Source(
    cite="Wikipedia, “Lunar distance”, §Variation (after Meeus, Mathematical Astronomy Morsels, ch. 2)",
    url="https://en.wikipedia.org/wiki/Lunar_distance",
    quote="Jean Meeus gives the following extreme values for 1500 BC to AD 8000: greatest distance: 406 719.97 km "
    "on January 7, AD 2266; smallest distance: 356 352.93 km on November 13, 1054 BC",
)
_PERIHELION = Source(
    cite="Wikipedia, “Earth's orbit”, the table of orbital characteristics",
    url="https://en.wikipedia.org/wiki/Earth%27s_orbit",
    quote="aphelion 152.10×10⁶ km … perihelion 147.10×10⁶ km",
)
_SHARE_DE = Source(
    cite="Wikipedia (de), “Gezeiten”, §Überlagerung der vom Mond und von der Sonne verursachten Gezeitenkräfte, "
    "Berechnungen",
    url=_URL_DE,
    quote="Massen und Abstände … Mond | m☾ = 7,346 · 10²² kg | s☾p = 363300 km | s☾ = 384400 km | s☾a = 405500 km … "
    "Sonne | m☉ = 1,9884 · 10³⁰ kg | s☉p = 147,100 · 10⁶ km | s☉ = 149,598 · 10⁶ km | s☉a = 152,096 · 10⁶ km … "
    "Die Gezeitenkräfte rechnen sich zu m/s³, normiert auf m☾/s☾³ betragen sie: … Sonne | n☉p = 0,483 | n☉ = 0,459 "
    "| n☉a = 0,437",
)
_SHARE_EN = Source(
    cite="Wikipedia, “Tide”, §Forces",
    url=_URL_TIDE,
    quote="Since the Sun and the Moon have practically the same diameter in the sky, the tidal force of the Sun is "
    "less than that of the Moon because its average density is much less, and it is only 46% as large as the lunar",
)
_M2 = Source(
    cite="Wikipedia, “Theory of tides”, §Tidal constituents, the semi-diurnal table",
    url=_URL_THEORY,
    quote="Principal lunar semidiurnal | M₂ | 12.4206012 | 28.9841042 | 2 | | | | 255.555",
)
_LUNAR_DAY = Source(
    cite="Wikipedia (de), “Gezeiten”, §Mittlere Periodendauer",
    url=_URL_DE,
    quote="Siderischer Tag: t1 = 23 Stunden 56 Minuten 4,0905 Sekunden = 23,9344696 Stunden; Siderischer Monat: "
    "t2 = 27,321661 Tage = 655,719864 Stunden; 1 / (1/t1 − 1/t2) = 24,8411997 Stunden = 24 Stunden 50 Minuten "
    "28,32 Sekunden",
)
_TWELVE = Source(
    cite="Wikipedia, “Tide”, §Tidal phase and amplitude",
    url=_URL_TIDE,
    quote="Because the Moon is moving in its orbit around the Earth and in the same sense as the Earth's rotation, a "
    "point on the Earth must rotate slightly further to catch up so that the time between semi-diurnal tides is "
    "not twelve but 12.4206 hours—a bit over twenty-five minutes extra.",
)
_MSF = Source(
    cite="Wikipedia, “Theory of tides”, §Tidal constituents, the long-period table",
    url=_URL_THEORY,
    quote="Lunisolar synodic fortnightly | MSf | 354.3670666 14.765294442 | 1.0158958 | 0 | 2 | −2 | | 73.555",
)
_SPRINGS = Source(
    cite="Wikipedia, “Tide”, §Range variation: springs and neaps",
    url=_URL_TIDE,
    quote="The semi-diurnal range (the difference in height between high and low waters over about half a day) "
    "varies in a two-week cycle. Approximately twice a month, around new moon and full moon when the Sun, Moon, "
    "and Earth form a line …, the tidal force due to the Sun reinforces that due to the Moon.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
#: The table of "Tidal force": the moon's mass, the earth's radius, the distance, G.
_TABLE_MOON_KG = 7.34e22
_TABLE_RADIUS_M = 6.37e6
_TABLE_DISTANCE_M = 3.84e8
_TABLE_G = 6.674e-11
_STANDARD_G = 9.80665
#: German Wikipedia's masses and mean distances, kg and km.
_DE_MOON = (7.346e22, 384_400.0)
_DE_SUN = (1.9884e30, 149.598e6)
#: The nearest moon (Meeus) and sun (perihelion), km.
_MOON_NEAREST_KM = 356_352.93
_SUN_NEAREST_KM = 147.10e6


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's sky at the place's noon,
    the moon 60° east of the sun, both at their mean distances and both
    pulling, and what the case changes."""
    out: dict[str, float | str] = {
        "phase_deg": 60.0,
        "moon_km": 384_399.0,
        "sun_km": 149_597_870.7,
        "bodies": "both",
        "t_h": 0.0,
    }
    out.update(values)
    return out


def _share_by_table() -> float:
    """German Wikipedia's ``n☉ = (m☉/s☉³)/(m☾/s☾³)`` with its own masses and distances."""
    (m_moon, s_moon), (m_sun, s_sun) = _DE_MOON, _DE_SUN
    return (m_sun / s_sun**3) / (m_moon / s_moon**3)


CASES: tuple[Case, ...] = (
    Case(
        key="moon_pull",
        unit="g",
        # 2 · 6.37e6 m · 6.674e-11 · 7.34e22 kg / (3.84e8 m)³ = 1.102e-6 m/s², 1.124e-7 g: the source's 1.1e-7 g.
        expected=lambda: 2 * _TABLE_RADIUS_M * _TABLE_G * _TABLE_MOON_KG / _TABLE_DISTANCE_M**3 / _STANDARD_G,
        measured=lambda: engine.figures(engine.Sky(), 0.0).moon_pull_g,
        # The table's numbers have three digits (its distance 3.84 for 3.84399 alone is 0.3 % in its cube).
        tolerance=0.01,
        sources=(_AXIAL, _TABLE, _PULL),
        setting=_setting(),
    ),
    Case(
        key="bulge",
        unit="m",
        # Hendershott's h = a⁴m/(r³M) = 35.8 cm under the moon.
        expected=lambda: 0.358,
        measured=lambda: engine.figures(engine.Sky(bodies="moon"), 0.0).moon_bulge_m,
        # Three digits, and the notes do not say which radius, distance and masses they took.
        tolerance=0.01,
        sources=(_BULGE, _POTENTIAL, _RANGES),
        setting=_setting(bodies="moon"),
    ),
    Case(
        key="sun_share",
        unit="",
        # (1.9884e30/149.598e6³)/(7.346e22/384400³) = 0.4592: the table's 0.459, English Wikipedia's 46 %.
        expected=_share_by_table,
        measured=lambda: engine.figures(engine.Sky(), 0.0).sun_share,
        # The table's masses have four and five digits.
        tolerance=1e-3,
        sources=(_SHARE_DE, _POTENTIAL, _SHARE_EN),
        setting=_setting(),
    ),
    Case(
        key="closest",
        unit="m",
        # Moon and sun at their nearest and in line at new moon: the source's 93 cm from low to high water.
        expected=lambda: 0.93,
        measured=lambda: (
            engine.figures(engine.Sky(phase_deg=0.0, moon_km=_MOON_NEAREST_KM, sun_km=_SUN_NEAREST_KM), 0.0).range_now_m
        ),
        # Whole centimetres: half a centimetre is 0.5 % of 93.
        tolerance=0.01,
        sources=(_CLOSEST, _RANGES, _NEAREST, _PERIHELION),
        setting=_setting(phase_deg=0.0, moon_km=_MOON_NEAREST_KM, sun_km=_SUN_NEAREST_KM),
    ),
    Case(
        key="period",
        unit="h",
        # The M₂ tide's period, half a lunar day: 12.4206012 h, 12 h 25 min 14 s.
        expected=lambda: 12.4206012,
        measured=lambda: engine.figures(engine.Sky(bodies="moon"), 0.0).between_h,
        # The table's nine digits: 5·10⁻⁸ h is 4·10⁻⁹ of the period.
        tolerance=1e-8,
        sources=(_M2, _TWELVE, _LUNAR_DAY),
        setting=_setting(bodies="moon"),
    ),
    Case(
        key="fortnight",
        unit="d",
        # The MSf tide's period, half a synodic month: 14.765294442 days from spring tide to spring tide.
        expected=lambda: 14.765294442,
        measured=lambda: engine.figures(engine.Sky(), 0.0).fortnight_d,
        # The table's eleven digits.
        tolerance=1e-8,
        sources=(_MSF, _SPRINGS),
        setting=_setting(),
    ),
)
