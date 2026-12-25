"""Where the air has gone, checked: the thermal loss formula against two rates published for gases on the Moon; a hydrogen
atom's speed at the top of the Earth's air against a textbook's; the Jeans parameter of Mars's hydrogen and of Titan's nitrogen
against published ones; and the share of fast nitrogen molecules on the Moon by the error function (derived).

No case holds the page's time to a measured one: on the real Moon helium lasts days, not the hours of a noon without end, and
the page says so. Nothing runs in time: the page draws the browser port (``simulate/airless.ts``), held to this engine by
``simulate/cases``.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import atmospheric_escape as engine

_TUCKER = (
    "O. J. Tucker et al., “Lifetime of a transient atmosphere produced by lunar volcanism”, Icarus 359 (2021) 114304"
)
_FLUX = Source(
    cite="G. Gronoff et al., “Atmospheric escape processes and planetary atmospheric evolution”, JGR Space Physics 125 (2020), §2.1.1, eq. (5)",
    url="https://arxiv.org/abs/2003.03231",
    quote="The Jeans parameter is the ratio of gravitational energy to thermal energy … Using this, the escape flux becomes: "
    "Φi(escape) = Ni ui/(2√π) (1 + λex) e^(−λex)",
)
_RATIO = Source(
    cite=_TUCKER + ", §3.1, on table 1",
    url="https://arxiv.org/abs/2011.14545",
    quote="Even for the highest temperature of 800 K considered in Vondrak (1974), the surface Jeans rate for CO is 75 times "
    "smaller than that for O",
)
_RATE = Source(
    cite=_TUCKER + ", table 2 (300 K: surface rate 0.39 kg/s)",
    url="https://arxiv.org/abs/2011.14545",
    quote="φJ0 is the surface Jeans rates of CO for comparison. The exobase values were derived using Eq. 1 with a surface "
    "density of ~3.9 × 10²¹ CO/m³.",
)
_CATLING = Source(
    cite="D. C. Catling, J. F. Kasting, “Atmospheric Evolution on Inhabited and Lifeless Worlds”, Cambridge University Press "
    "(2017), ch. 5, eq. (5.14)",
    url="https://doi.org/10.1017/9781139020558.006",
    quote="Taking a thermosphere temperature of ~1000 K, the root mean square speed is v = (3kT/m)^½ … 5 km s–1. This speed is "
    "lower than the escape speed of 10.8 km s–1 at the exobase.",
)
_MARS = Source(
    cite="G. Gronoff et al., “Atmospheric escape processes and planetary atmospheric evolution”, JGR Space Physics 125 (2020), table 2",
    url="https://arxiv.org/abs/2003.03231",
    quote="Mars: Jeans λex parameter 6.3-5.0, Te (K) 240-300",
)
_MARS_SPEED = Source(
    cite="NASA, “Mars Fact Sheet”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html",
    quote="Escape velocity (km/s) 5.03",
)
_TITAN = Source(
    cite="O. J. Tucker, R. E. Johnson, A. N. Volkov, “Molecular escape of H2 from Titan’s atmosphere”, EPSC Abstracts 6, "
    "EPSC-DPS2011-1294 (2011)",
    url="https://meetingorganizer.copernicus.org/EPSC-DPS2011/EPSC-DPS2011-1294.pdf",
    quote="At Titan the exobase distance derived from N2 is rx ~ 4075 km and the Jeans parameters are ~ 50, 30 and 4 for N2, "
    "CH4 and H2 respectively.",
)
_TITAN_KELVIN = Source(
    cite="J. Cui, R. V. Yelle, K. Volk, “Distribution and escape of molecular hydrogen in Titan’s thermosphere and exosphere”, "
    "JGR 113 (2008) E10004, abstract",
    url="https://doi.org/10.1029/2007JE003032",
    quote="corresponding to a temperature of 152.5 ± 1.7 K, derived from the background N2 distribution",
)
_MAXWELL = Source(
    cite="Wikipedia, “Maxwell–Boltzmann distribution”",
    url="https://en.wikipedia.org/wiki/Maxwell%E2%80%93Boltzmann_distribution",
    quote="The mean speed ⟨v⟩, most probable speed (mode) vp, and root-mean-square speed √⟨v²⟩ can be obtained from properties "
    "of the Maxwell distribution.",
)

_MOON = engine.Gas()
_OXYGEN = engine.Gas(kelvin=800.0, mass_u=15.999)
_MONOXIDE = engine.Gas(kelvin=300.0, mass_u=28.01)
_EARTH = engine.Gas(escape_km_s=10.8, radius_km=6871.0, kelvin=1000.0, mass_u=1.008)
_AT_MARS = engine.Gas(escape_km_s=5.03, radius_km=3396.2, kelvin=240.0, mass_u=1.008)
_AT_TITAN = engine.Gas(escape_km_s=2.1, radius_km=4075.0, kelvin=152.0, mass_u=28.014)


def _rate_kg_s(gas: engine.Gas, per_m3: float) -> float:
    """What leaves the whole sphere: ``n·m·(H/t)·4πr²``, the layer's thickness over its time being the pace ``w``."""
    found = engine.figures(gas)
    pace = 1000 * found.scale_km / (10**found.years_log10 * engine.YEAR_S)
    return per_m3 * gas.mass_u * engine.UNIT_KG * pace * 4 * math.pi * (1000 * gas.radius_km) ** 2


def _share_by_hand() -> float:
    """One in how many billions: ``λ = m·v_e²/(2kT)``, then the error function."""
    lam = 28.014 * 1.66053906660e-27 * 2380.0**2 / (2 * 1.380649e-23 * 390.0)
    return 1e-9 / (math.erfc(math.sqrt(lam)) + 2 * math.sqrt(lam / math.pi) * math.exp(-lam))


CASES: tuple[Case, ...] = (
    Case(
        key="ratio",
        unit="",
        expected=lambda: 75.0,
        measured=lambda: _rate_kg_s(_OXYGEN, 1e14) / _rate_kg_s(engine.Gas(kelvin=800.0, mass_u=28.01), 1e14),
        # Two digits in the source, whose escape speed is not rounded to the page's.
        tolerance=0.02,
        sources=(_RATIO, _FLUX),
        setting=asdict(_OXYGEN),
    ),
    Case(
        key="rate",
        unit="kg/s",
        expected=lambda: 0.39,
        measured=lambda: _rate_kg_s(_MONOXIDE, 3.9e21),
        # The source rounds: a third of a unit in the Jeans parameter, 31.8 here and 32 there, is a fifth of the rate.
        tolerance=0.1,
        sources=(_RATE, _FLUX),
        setting=asdict(_MONOXIDE),
    ),
    Case(
        key="hydrogen",
        unit="km/s",
        expected=lambda: 5.0,
        measured=lambda: math.sqrt(1.5) * engine.figures(_EARTH).probable_km_s,
        tolerance=0.01,
        sources=(_CATLING, _MAXWELL),
        setting=asdict(_EARTH),
    ),
    Case(
        key="mars",
        unit="",
        expected=lambda: 6.3,
        measured=lambda: engine.figures(_AT_MARS).jeans,
        # Two digits in the source.
        tolerance=0.02,
        sources=(_MARS, _MARS_SPEED),
        setting=asdict(_AT_MARS),
    ),
    Case(
        key="titan",
        unit="",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_AT_TITAN).jeans,
        # The source says "about 50" and names no temperature for it.
        tolerance=0.04,
        sources=(_TITAN, _TITAN_KELVIN),
        setting=asdict(_AT_TITAN),
    ),
    Case(
        key="share",
        unit="10⁹",
        expected=_share_by_hand,
        measured=lambda: 10 ** (-engine.figures(_MOON).share_log10 - 9),
        tolerance=1e-9,
        sources=(_MAXWELL, _FLUX),
        derived=True,
        setting=asdict(_MOON),
    ),
)
