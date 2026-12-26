"""Two cars head on, checked against Leonard Evans' worked crashes (*Traffic Safety*, 2004, chapter 4, and his paper of 2001): two equal
cars at 40 km/h change by 40 each; a car of 1800 kg against a truck of 12 000 changes by 87.0 km/h, one of 900 kg by 93.0; against the
53 mph of the lighter of two cars, one twice as heavy as the other, at 40 mph each (MIT Technology Review); and, derived, the parked car
hit at 100 km/h, 50, and the energy in both fronts, 270 kJ.

The task named Wikipedia's "Head-on collision", which states the wall at 50 (mph) and the parked car at 100, "Inelastic collision", which
has the formulas, and "Delta-v (physics)", which speaks of rockets alone and is not used.

What is measured is the engine's :func:`figures`, which the page draws through its port (``simulate/headon.ts``).
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import head_on_crash as engine

_BOOK = "https://scienceservingsociety.com/ts/text/ch04.htm"

_FORTY = Source(
    cite="L. Evans, “Causal influence of car mass and size on driver fatality risk”, Am. J. Public Health 91, 1076 (2001), preprint",
    url="https://www.scienceservingsociety.com/p2/140.pdf",
    quote="Consider cars of equal mass crashing head-on into each other at, say, 40 km/h. Each will undergo a speed change of 40 km/h "
    "(using some simplifying assumptions).",
)
_TRUCK = Source(
    cite="L. Evans, “Traffic Safety” (2004), chapter 4, § Application to crashes between cars and large trucks",
    url=_BOOK,
    quote="Consider a large 1,800 kg car traveling at 50 km/h crashing head-on into a 12,000 kg truck traveling at 50 km/h in the "
    "opposite direction. … However, the truck does have a delta-v of 13.0 km/h, which poses little risk to its driver. The large car "
    "has a delta-v of 87.0 km/h.",
)
_SMALL = Source(
    cite="L. Evans, “Traffic Safety” (2004), chapter 4, § Application to crashes between cars and large trucks",
    url=_BOOK,
    quote="Now repeat this scenario with a small 900 kg car replacing the 1,800 kg car. The lighter car has a delta-v of 93.0 km/h",
)
_DOUBLE = Source(
    cite="MIT Technology Review, “Laws of Physics Persist in Crashes: Big Cars Win” (14 April 2009)",
    url="https://www.technologyreview.com/2009/04/14/214224/laws-of-physics-persist-in-crashes-big-cars-win/",
    quote="the heavy car pushes the light one backward at 13 miles per hour. The velocity change of the light car (53 mph) is twice "
    "that of the heavier car (27 mph).",
)
_PARKED = Source(
    cite="Wikipedia, “Head-on collision”",
    url="https://en.wikipedia.org/wiki/Head-on_collision",
    quote="a head-on crash between two vehicles traveling at 50 mph is equivalent to a moving vehicle running into a stationary one at "
    "100 mph",
)
_ENERGY = Source(
    cite="Wikipedia, “Inelastic collision”, § Perfectly inelastic collision",
    url="https://en.wikipedia.org/wiki/Inelastic_collision",
    quote=r"\Delta KE = {1\over 2}\mu u^2_{\rm rel} = \frac{1}{2}\frac{m_a m_b}{m_a + m_b}|u_a - u_b|^2",
)

#: A mile in kilometres.
_MILE = 1.609344


def _crash(own_kg: float, other_kg: float, own_kmh: float, other_kmh: float) -> engine.Setup:
    return engine.Setup(own_kg, other_kg, own_kmh, other_kmh)


def _setting(crash: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets: the two cars; the wall stays as the reader has it."""
    return {
        "own_kg": crash.own_kg,
        "other_kg": crash.other_kg,
        "own_kmh": crash.own_kmh,
        "other_kmh": crash.other_kmh,
    }


_EQUAL = _crash(1400, 1400, 40, 40)
_LARGE = _crash(1800, 12000, 50, 50)
_LITTLE = _crash(900, 12000, 50, 50)
_HALF = _crash(1000, 2000, 40 * _MILE, 40 * _MILE)
_STANDING = _crash(1400, 1400, 100, 0)
_PAGE = _crash(1400, 1400, 50, 50)


CASES: tuple[Case, ...] = (
    Case(
        key="forty",
        unit="km/h",
        expected=lambda: 40.0,
        measured=lambda: engine.figures(_EQUAL).own_change_kmh,
        tolerance=1e-6,
        sources=(_FORTY,),
        setting=_setting(_EQUAL),
    ),
    Case(
        key="truck",
        unit="km/h",
        expected=lambda: 87.0,
        # 12 000 · 100/13 800 = 86.96; the source gives one decimal.
        measured=lambda: engine.figures(_LARGE).own_change_kmh,
        tolerance=0.001,
        sources=(_TRUCK,),
        setting=_setting(_LARGE),
    ),
    Case(
        key="small",
        unit="km/h",
        expected=lambda: 93.0,
        # 12 000 · 100/12 900 = 93.02.
        measured=lambda: engine.figures(_LITTLE).own_change_kmh,
        tolerance=0.001,
        sources=(_SMALL,),
        setting=_setting(_LITTLE),
    ),
    Case(
        key="double",
        unit="mph",
        expected=lambda: 53.0,
        # 2/3 of 80 mph: 53.3; the source gives whole miles per hour.
        measured=lambda: engine.figures(_HALF).own_change_kmh / _MILE,
        tolerance=0.01,
        sources=(_DOUBLE,),
        setting=_setting(_HALF),
    ),
    Case(
        key="parked",
        unit="km/h",
        # Equal cars at 50 km/h each come to a stand, a change of 50; the source has the two crashes alike.
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_STANDING).own_change_kmh,
        tolerance=1e-6,
        sources=(_PARKED,),
        derived=True,
        setting=_setting(_STANDING),
    ),
    Case(
        key="energy",
        unit="kJ",
        # ½ · 700 kg · (100/3.6 m/s)² = 270.1 kJ.
        expected=lambda: 700 * (100 / 3.6) ** 2 / 2000,
        measured=lambda: engine.figures(_PAGE).own_kj + engine.figures(_PAGE).other_kj,
        tolerance=1e-6,
        sources=(_ENERGY,),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
