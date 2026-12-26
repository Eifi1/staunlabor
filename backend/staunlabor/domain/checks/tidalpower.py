"""The tidal power station, checked: the energy of a basin against Wikipedia's worked example and MacKay's tide-pool; a year of the
page's plant against La Rance; the share that running on the ebb alone brings home against a study of a bay in Australia; and the
height of water that the wait has given, worked back from the cosine (derived).

La Rance's 500 GWh lie nearer to the model than it deserves: the real plant also runs on the flood and pumps, its tides change
between spring and neap, and turbines stand still for repair. Those errors go both ways, and the page says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tidal_barrage as engine

_BARRAGE = Source(
    cite="Wikipedia, “Tidal barrage”, energy calculations",
    url="https://en.wikipedia.org/wiki/Tidal_barrage",
    quote="E = ½ A ρ g h² … Potential energy content of the water in the basin at high tide = ½ × area × density × gravitational "
    "acceleration × tidal range squared = ½ × 9 million m² × 1025 kg/m³ × 9.81 m/s² × (10 m)² = 4.5 trillion J (approx)",
)
_POOL = Source(
    cite="D. J. C. MacKay, Sustainable Energy – without the hot air, chapter G, page 311",
    url="https://www.withouthotair.com/cG/page_311.shtml",
    quote="Plugging in h = 2 m (i.e., range 4 m), we find the power per unit area of tide-pool is 3.6 W/m². … If a tide-pool produces "
    "electricity in one direction only, the power per unit area is halved.",
)
_RANCE = Source(
    cite="Wikipedia, “Rance Tidal Power Station”, characteristics",
    url="https://en.wikipedia.org/wiki/Rance_Tidal_Power_Station",
    quote="These reach total peak output at 240 MW, and produce an annual output of approximately 500 GWh (2023: 506 GWh; 491 GWh in "
    "2009, 523 GWh in 2010)",
)
_MEAN = Source(
    cite="D. J. C. MacKay, Sustainable Energy – without the hot air, chapter 14, page 84",
    url="https://www.withouthotair.com/c14/page_84.shtml",
    quote="The famous barrage at La Rance in France, where the tidal range is a whopping 8 metres on average, has produced an average "
    "power of 60 MW since 1966.",
)
_FLOW = Source(
    cite="Connaissance des Énergies, “Énergie marémotrice”",
    url="https://www.connaissancedesenergies.org/fiche-pedagogique/energie-maremotrice",
    quote="débit maximum turbiné : 6 600 m3/s",
)
_BASIN = Source(
    cite="Comité Français des Barrages et Réservoirs, “Barrage de l’usine marémotrice de la Rance”, technical data",
    url="https://www.barrages-cfbr.eu/IMG/pdf/monobar_rance.pdf",
    quote="Reservoir capacity at MWL 184 hm3; Reservoir area at MWL 22 km2; Maximum Water Level (MWL) 13,5 m CM (basin); Qmax Outlet "
    "structure (BM) 9 600 m3/s under 5 m head",
)
_KING = Source(
    cite="S. P. Neill et al., “Tidal range resource of Australia”, Renewable Energy 170 (2021) 683–692, tables 2, 3 and 4",
    url="https://doi.org/10.1016/j.renene.2021.02.035",
    quote="King Sound: H 2019 (m) 6.71, C/A (MW/km2) 37.2; Ebb-only: th;e [h] 4.0, η (%) 30.37",
)
_BOTH = Source(
    cite="S. P. Neill et al., “Tidal range resource of Australia”, Renewable Energy 170 (2021) 683–692, section 2.1",
    url="https://doi.org/10.1016/j.renene.2021.02.035",
    quote="P.E. calculated over both flood and ebb phases of the tidal cycle: P.E. = Σ ½ρgR_i² where the subscript i denotes each "
    "successive rising and falling tide",
)
_TIDE = Source(
    cite="Wikipedia, “Tide”, principal lunar semi-diurnal constituent",
    url="https://en.wikipedia.org/wiki/Tide",
    quote="Its period is about 12 hours and 25.2 minutes, exactly half a tidal lunar day",
)

#: The study's bay: its turbines' 37.2 MW for every km² are 24 of the page's on so many km².
_KING_KM2 = 240 / 37.2


def _pool_w_m2() -> float:
    """The page's energy of the emptied basin, spread over the tide and the basin."""
    plant = engine.Plant(range_m=4.0)
    return engine.ideal_mwh(plant) * 1e6 / engine.TIDE_H / (1e6 * plant.area_km2)


def _setting(range_m: float, wait_h: float, area_km2: float) -> dict[str, float | str]:
    return {"range_m": range_m, "wait_h": wait_h, "area_km2": area_km2, "turbines": 24}


CASES: tuple[Case, ...] = (
    Case(
        key="basin",
        unit="TJ",
        # ½ · 1025 · 9.81 · 9e6 · 10² = 4.52e12 J, "4.5 trillion (approx)"
        expected=lambda: 4.5,
        measured=lambda: engine.ideal_mwh(engine.Plant(range_m=10.0, area_km2=9.0)) * 3.6e9 / 1e12,
        # The source rounds to two figures.
        tolerance=0.012,
        sources=(_BARRAGE,),
        setting=_setting(10.0, 3.0, 9.0),
    ),
    Case(
        key="pool",
        unit="W/m²",
        # 3.6 W/m² both ways, half of it one way.
        expected=lambda: 3.6 / 2,
        measured=_pool_w_m2,
        # MacKay takes 1000 kg/m³ and tides of 12 h, and rounds to two figures.
        tolerance=0.03,
        sources=(_POOL,),
        setting=_setting(4.0, 3.0, 13.6),
    ),
    Case(
        key="year",
        unit="GWh",
        expected=lambda: 500.0,
        measured=lambda: engine.figures(engine.Plant()).year_gwh,
        # What the box, the one tide and the ebb alone leave out goes both ways.
        tolerance=0.1,
        sources=(_RANCE, _MEAN, _FLOW, _BASIN),
        setting=_setting(8.0, 3.0, 13.6),
    ),
    Case(
        key="ebb",
        unit="",
        # 30.37 % of flood and ebb together are twice as much of the ebb's half.
        expected=lambda: 2 * 0.3037,
        measured=lambda: engine.figures(engine.Plant(6.71, 4.0, _KING_KM2, 24)).share,
        # Other turbines, a year of real tides.
        tolerance=0.2,
        sources=(_KING, _BOTH),
        setting=_setting(6.71, 4.0, _KING_KM2),
    ),
    Case(
        key="head",
        unit="m",
        # 4 · (1 − cos(2π · 3 / 12.42)) = 4 · (1 − 0.053) = 3.787 m
        expected=lambda: 4 * (1 - math.cos(2 * math.pi * 3 / 12.42)),
        measured=lambda: engine.figures(engine.Plant()).opened_m,
        # The gates shut 6 minutes after high water, 4 mm lower, and the turbines open on a whole step of 62 s.
        tolerance=5e-4,
        sources=(_TIDE,),
        derived=True,
        setting=_setting(8.0, 3.0, 13.6),
    ),
)
