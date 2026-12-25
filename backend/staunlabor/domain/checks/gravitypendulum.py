"""The pendulum clock on a journey, checked: Richer's shorter pendulum in Cayenne, the fall of gravity up to Quito without
its plateau, a clock on the Wank by the gravity measured there, gravity at the pole, a warm rod; and one value worked out
by hand, what a clock from the equator gains at the pole.

Read on 2026-12-25: Richer's chapter X in the scan's text, the agency's sheet, the paper on the Zugspitze's gravity (its
tables 2 and 4), the two articles of the Britannica on Wikisource. The engine takes from them only the formulas of the
sheet and steel's stretch.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gravity_pendulum as engine

_NIMA = "National Imagery and Mapping Agency, “Gravity station data format & anomaly computations”, 30 July 1999"
_NIMA_URL = "https://pubs.usgs.gov/of/2006/1204/Gravity/computations.pdf"
_ALPS = (
    "L. Timmen, C. Gerlach, T. Rehm, C. Völksen, C. Voigt, “Geodetic-Gravimetric Monitoring of Mountain Uplift and "
    "Hydrological Variations at Zugspitze and Wank Mountains (Bavarian Alps, Germany)”, Remote Sensing 13, 918, 2021"
)
_ALPS_URL = "https://doi.org/10.3390/rs13050918"

_RICHER = Source(
    cite="J. Richer, “Observations astronomiques et physiques faites en l’isle de Caïenne”, Paris 1679, chapter X, "
    "article I (the spelling of the long s made modern)",
    url="https://archive.org/details/bub_gb_uey3wMEY918C",
    quote="leur difference a esté trouvée d’une ligne & un quart, dont celle de Caïenne est moindre que celle de Paris",
)
_LIGNE = Source(
    cite="Wikipedia, “Pendulum”, §Temperature compensation (a note)",
    url="https://en.wikipedia.org/wiki/Pendulum",
    quote="[1 ligne (line) = 2.2558 mm]",
)
_PLACES = Source(
    cite="Wikipedia, “Jean Richer”",
    url="https://en.wikipedia.org/wiki/Jean_Richer",
    quote="Paris is at latitude 49°, and Cayenne is at latitude 5°",
)
_QUITO = Source(
    cite="J. H. Poynting, “Gravitation”, Encyclopædia Britannica, 11th ed., vol. 12, 1911, §Bouguer’s Experiments",
    url="https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Gravitation",
    quote="Thus at Quito, which may be regarded as on a table-land 1466 toises (a toise is about 6·4 ft.) above "
    "sea-level, the seconds pendulum was less by 1/1331 than on the Isle of Inca at sea-level. But if there were no "
    "matter above the sea-level, the inverse square law would make the pendulum less by 1/1118 at the higher level.",
)
_STATIONS = Source(
    cite=f"{_ALPS}, table 2",
    url=_ALPS_URL,
    quote="Wank Berg 47.5072 1738.03 Station of the Wank cable car (summit); Wank Tal 47.5041 735.29 Station of the "
    "Wank cable car (foot)",
)
_MEASURED = Source(
    cite=f"{_ALPS}, table 4 (µm/s², 1.2 m above the floor)",
    url=_ALPS_URL,
    quote="Wank Berg 20.-22.09.2019 1.200 9803733.470 0.02 [μm/s²]; Wank Tal 23.-24.09.2019 1.200 9805844.271 0.02 [μm/s²]",
)
_NORMAL = Source(
    cite=f"{_NIMA}, equation (1) and §7",
    url=_NIMA_URL,
    quote="Normal Equatorial Gravity = 9.7803253359 m/sec²; Normal Gravity at Poles = 9.8321849378 m/sec²",
)
_PLATE = Source(
    cite=f"{_NIMA}, §6",
    url=_NIMA_URL,
    quote="These mass layers are approximated by flat plates of finite thickness, infinite extent, and uniform density. "
    "These plates are referred to as Bouguer plates.",
)
_STEEL = Source(
    cite="“Clock”, Encyclopædia Britannica, 11th ed., vol. 6, 1911",
    url="https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Clock",
    quote="But a steel rod expands on the average lineally by ·0000064 of its length for each degree F. by which its "
    "temperature rises; … will be caused by an increase of temperature of about 4° F., and that is sufficient to make "
    "the clock lose a second a day.",
)
_PERIOD = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Small-angle approximation",
    url="https://en.wikipedia.org/wiki/Pendulum_(mechanics)",
    quote="T₀ = 2π√(ℓ/g), θ₀ ≪ 1",
)

_CAYENNE = engine.Trip(home_deg=49.0, home_m=0.0, there_deg=5.0, there_m=0.0, rock_pct=0.0)
#: 1466 toises of 1.949 m, a sixth of a degree from the equator; the plateau left out.
_ANDES = engine.Trip(home_deg=0.0, home_m=0.0, there_deg=0.0, there_m=2857.0, rock_pct=0.0)
_WANK = engine.Trip(home_deg=47.5, home_m=735.0, there_deg=47.51, there_m=1738.0, rock_pct=100.0)
_POLE = engine.Trip(home_deg=0.0, home_m=0.0, there_deg=90.0, there_m=0.0, rock_pct=0.0)
_WARM = engine.Trip(home_deg=45.0, home_m=0.0, there_deg=45.0, there_m=0.0, rock_pct=0.0, warmer_c=4 / 1.8)


def _setting(trip: engine.Trip) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the whole trip."""
    return {
        "home_deg": trip.home_deg,
        "home_m": trip.home_m,
        "there_deg": trip.there_deg,
        "there_m": trip.there_m,
        "rock_pct": trip.rock_pct,
        "warmer_c": trip.warmer_c,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="cayenne",
        unit="mm",
        expected=lambda: 1.25 * 2.2558,
        measured=lambda: -engine.figures(_CAYENNE).screw_mm,
        # Richer gave a quarter of a line; an eighth of one, half his step, is a tenth of the whole.
        tolerance=0.1,
        sources=(_RICHER, _LIGNE, _PLACES),
        setting=_setting(_CAYENNE),
    ),
    Case(
        key="quito",
        unit="g",
        expected=lambda: 1000 / 1118,
        measured=lambda: 1000 - engine.figures(_ANDES).kilo_g,
        # The source reckons with a round earth, the engine with the ellipsoid at the equator.
        tolerance=0.02,
        sources=(_QUITO,),
        setting=_setting(_ANDES),
    ),
    Case(
        key="wank",
        unit="s",
        expected=lambda: 86400 * (1 - math.sqrt(9.803733470 / 9.805844271)),
        measured=lambda: -engine.figures(_WANK).gain_s,
        # A mountain is no endless plate: the measured loss is the greater by a fourteenth.
        tolerance=0.1,
        sources=(_MEASURED, _STATIONS, _PLATE),
        setting=_setting(_WANK),
    ),
    Case(
        key="pole",
        unit="m/s²",
        expected=lambda: 9.8321849378,
        measured=lambda: engine.figures(_POLE).there_g,
        tolerance=1e-9,
        sources=(_NORMAL,),
        setting=_setting(_POLE),
    ),
    Case(
        key="warm",
        unit="s",
        expected=lambda: 1.0,
        measured=lambda: -engine.figures(_WARM).gain_s,
        # The source rounds to a whole degree: "about 4° F."
        tolerance=0.125,
        sources=(_STEEL,),
        setting=_setting(_WARM),
    ),
    Case(
        key="gain",
        unit="s",
        # The clock's day times the root of the two gravities the sheet prints, less one.
        expected=lambda: 86400 * (math.sqrt(9.8321849378 / 9.7803253359) - 1),
        measured=lambda: engine.figures(_POLE).gain_s,
        tolerance=1e-7,
        sources=(_NORMAL, _PERIOD),
        derived=True,
        setting=_setting(_POLE),
    ),
)
