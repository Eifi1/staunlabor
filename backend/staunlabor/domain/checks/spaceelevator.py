"""The rope into space, checked: how much thicker a steel rope would have to be, the greatest stress in an even steel rope,
and the masses of a nanotube rope and its counterweight, against P. K. Aravind's paper; and two values worked out by hand,
the height from which an even rope of the page's material can hang, and what a cabin weighs 400 km up.

Read on 2026-12-25: Aravind's paper whole (the author's copy at the Worcester Polytechnic Institute), Pearson's of 1975
(its pages 785-789, archived). Aravind prints 1.5·10⁻⁷ m² for the foot of his rope "sufficient to support a 1000 kg
lifter", but his masses belong to 1.96·10⁻⁷ m², which is what 1000 kg ask for at his 50 GPa; the case takes the load. The
table in Wikipedia's "Space elevator" gives steel 2 GPa beside the ratio that Aravind reckoned with 5 GPa.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import space_elevator as engine

_URL = "https://users.wpi.edu/~paravind/Publications/PKASpace%20Elevators.pdf"
_CITE = "P. K. Aravind, “The physics of the space elevator”, American Journal of Physics 75(2), 2007, 125–130"

_TABLE = Source(
    cite=f"{_CITE}, Table II, p. 128",
    url=_URL,
    quote="Material, Density ρ (kg/m³), Max tensile stress T (GPa), Lc = T/ρg (km), Taper ratio: Steel 7900, 5.0, 65, "
    "1.6 × 10³³; Kevlar 1440, 3.6, 255, 2.5 × 10⁸; Carbon nanotubes 1300, 130, 10,200, 1.6",
)
_EVEN = Source(
    cite=f"{_CITE}, §II, p. 127",
    url=_URL,
    quote="If we take the tower to be made of steel for which ρ = 7900 kg/m³, we find that the maximum stress is 382 GPa "
    "(1 GPa = 10⁹ N/m²), which is over 60 times the tensile strength of steel, showing that a steel tower is impossible.",
)
_CABLE = Source(
    cite=f"{_CITE}, §IV, p. 128–129",
    url=_URL,
    quote="We take ρ = 1500 kg/m³, T = 100 GPa, As = 1.5 × 10⁻⁷ m² (sufficient to support a 1000 kg lifter), and Rg + h = "
    "100 000 km. Suppose we also incorporate a safety factor of 2 into the design, that is, we ensure that the stress in "
    "the cable is only T = 50 GPa everywhere, which is half the maximum stress that can be borne. We find from Eq. (8) "
    "that the taper ratio is 4.28, from Eq. (10) that the mass of the counterweight is 52.7 · 10³ kg, and from Eq. (11) "
    "that the mass of the elevator cable is 97.7 · 10³ kg.",
)
_PEARSON = Source(
    cite="J. Pearson, “The orbital tower: a spacecraft launcher using the Earth’s rotational energy”, Acta Astronautica 2, "
    "1975, 785–799, p. 786–787",
    url="https://web.archive.org/web/20060521041805/http://www.star-tech-inc.com/papers/tower/tower.pdf",
    quote="Integrating this equation from r0 to rs, gives the total weight of a uniform tower as 13.8% of its weight in a "
    "one-gravity field, assuming no deformation due to stress. Constructing this tower to synchronous altitude is "
    "therefore equivalent to building a tower 4900 km high in a uniform one-g field.",
)
_PULL = Source(
    cite="Wikipedia, “Space elevator”, §Apparent gravitational field",
    url="https://en.wikipedia.org/wiki/Space_elevator",
    quote="The net force for objects attached to the cable is called the apparent gravitational field. The apparent "
    "gravitational field for attached objects is the (downward) gravity minus the (upward) centrifugal force.",
)
_BUNDLE = Source(
    cite="Y. Bai et al., “Carbon nanotube bundles with tensile strength over 80 GPa”, Nature Nanotechnology 13, 2018, "
    "589–595, abstract",
    url="https://doi.org/10.1038/s41565-018-0141-z",
    quote="The fabricated CNTBs, consisting of a large number of components with parallel alignment, defect-free structures, "
    "continuous lengths and uniform initial strains, exhibit a tensile strength of 80 GPa (corresponding to an engineering "
    "tensile strength of 43 GPa), which is far higher than that of any other strong fibre.",
)

_PAGE = engine.Rope()
_STEEL = replace(_PAGE, strength_gpa=5.0, density=7900.0, margin=1.0)
#: Aravind's rope: its end 100 000 km from the middle of his Earth of 6370 km.
_ARAVIND = replace(_PAGE, strength_gpa=100.0, density=1500.0, top_km=93_630.0)


def _hanging_km() -> float:
    """The height from which an even rope of the page's material hangs, km, found kilometre by kilometre: the weight of each
    kilometre of rope is added until the stress reaches 21.5 GPa."""
    gm, radius, turn = 3.986004418e14, 6.378137e6, 2 * math.pi / 86_164.0905
    stress, height = 0.0, 0
    while True:
        r = radius + 1000 * height + 500
        more = 1300 * 1000 * (gm / r**2 - turn**2 * r)
        if stress + more > 21.5e9:
            return height + (21.5e9 - stress) / more
        stress += more
        height += 1


def _weight_at_400_km() -> float:
    """Gravity less the flinging, 400 km up over at the ground."""
    ground = 3.986004418e14 / 6_378_137**2 - 6_378_137 * (2 * math.pi / 86_164.0905) ** 2
    above = 3.986004418e14 / 6_778_137**2 - 6_778_137 * (2 * math.pi / 86_164.0905) ** 2
    return above / ground


CASES: tuple[Case, ...] = (
    Case(
        key="steel",
        unit="",
        expected=lambda: 1.6e33,
        measured=lambda: engine.figures(_STEEL).taper,
        # The source has two digits and a rounded Earth, and the ratio's exponent is 76.5: a thousandth more is a twelfth.
        tolerance=0.08,
        sources=(_TABLE,),
        setting=asdict(_STEEL),
    ),
    Case(
        key="even",
        unit="GPa",
        expected=lambda: 382.0,
        measured=lambda: engine.figures(_STEEL).even_gpa,
        # The source's Earth is rounded: 6370 km, and 42 300 km to the geostationary orbit.
        tolerance=0.003,
        sources=(_EVEN, _PEARSON),
        setting=asdict(_STEEL),
    ),
    Case(
        key="cable",
        unit="kg",
        expected=lambda: 97_700.0,
        measured=lambda: engine.figures(_ARAVIND).rope_kg,
        # The source's rounded Earth again.
        tolerance=0.01,
        sources=(_CABLE,),
        setting=asdict(_ARAVIND),
    ),
    Case(
        key="counter",
        unit="kg",
        expected=lambda: 52_700.0,
        measured=lambda: engine.figures(_ARAVIND).counter_kg,
        # As above, 1.6 %: the source's Earth radius, 6370 km, makes 0.5 % and its rounded turn, 7.27·10⁻⁵/s, the rest.
        tolerance=0.02,
        sources=(_CABLE,),
        setting=asdict(_ARAVIND),
    ),
    Case(
        key="hanging",
        unit="km",
        expected=_hanging_km,
        measured=lambda: engine.figures(_PAGE).even_km or 0.0,
        # The sum over kilometres takes each one's pull in its middle.
        tolerance=1e-6,
        sources=(_PEARSON, _BUNDLE),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="cabin",
        unit="",
        expected=_weight_at_400_km,
        measured=lambda: engine.figures(_PAGE).felt,
        tolerance=1e-12,
        sources=(_PULL,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
