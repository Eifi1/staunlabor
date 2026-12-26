"""Plastics told apart in a bath, checked: two baths against rows of the tables that the engine does not hold, two sortings as they were
done in a tank, and polypropylene with talc.

The expected values are the sources' printed ones or worked out from them, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import density_sorting as engine

_ETHANOL = Source(
    cite="English Wikipedia, “Ethanol (data page)”, properties of aqueous ethanol solutions (after Lange’s Handbook of Chemistry), "
    "mass fraction, then density at 10, 20, 25 and 30 °C",
    url="https://en.wikipedia.org/wiki/Ethanol_(data_page)",
    quote="22.0 … 0.97024 | 0.96592 | 0.96348 | 0.96087",
)
_SALT = Source(
    cite="English Wikipedia, “Saline water”, properties of water-NaCl mixtures (after the CRC Handbook): NaCl in wt%, freezing point in °C "
    "and °F, density in g/cm³",
    url="https://en.wikipedia.org/wiki/Saline_water",
    quote="7 | −4.38 | 24.12 | 1.0486",
)
_SORTED = "W. O. Meneses Quelal, B. Velázquez-Martí and A. Ferrer Gisbert, “Separation of virgin plastic polymers and post-consumer mixed "
_SORTED += "plastic waste by sinking-flotation technique”, Environ. Sci. Pollut. Res. 29, 1364–1374 (2022)"
_URL = "https://doi.org/10.1007/s11356-021-15611-w"
_WATER = Source(
    cite=_SORTED,
    url=_URL,
    quote="Polymers with a density lower than tap water (PP and HDPE) floated and emerged in the tank while plastic waste with a density "
    "higher than tap water (PA, PET, PS and ABS) sank completely.",
)
_BRINE = Source(
    cite=_SORTED,
    url=_URL,
    quote="most PS (80.3%) floated to the surface, while ABS, PA, and PC sank to the bottom.",
)
_TALC = Source(
    cite="A. Fiorente et al., “Recovery of Plastics from WEEE through Green Sink–Float Treatment”, Materials 17, 3041 (2024)",
    url="https://doi.org/10.3390/ma17123041",
    quote="it is possible to estimate that 44.15% of PP from WEEE, with a density between 1.12 g/cm3 and 1.25 g/cm3, is characterised by "
    "the addition of about 40% talc by weight.",
)
_MIDDLE = Source(
    cite="English Wikipedia, “Talc”, infobox: the specific gravity, whose middle the page takes",
    url="https://en.wikipedia.org/wiki/Talc",
    quote="2.58–2.83",
)
_PP = Source(
    cite=_SORTED + ", Table 1",
    url=_URL,
    quote="PP | BJ750 | Density | D1505 ATMS | g/cm3 | 0.910",
)


def _setting(additive: str, share_pct: float, talc_pct: float = 0.0) -> dict[str, float | str]:
    return {"additive": additive, "share_pct": share_pct, "talc_pct": talc_pct}


def _of(additive: str, share_pct: float, talc_pct: float = 0.0) -> engine.PlasticsortFigures:
    return engine.figures(engine.Tub(additive, share_pct, talc_pct))


def _floating(share_pct: float) -> float:
    """How many of the six stand on the light side of a bath of that much salt."""
    return float(len(engine.groups(0.0, [_of("salt", share_pct).bath_g_cm3])[0]))


def _hanging_talc_pct() -> float:
    """By volumes: a gram of bath's room, shared by talc and polypropylene of 0.910 and 2.705 g/cm³."""
    bath, light, heavy = 0.99823, 0.910, 2.705
    return 100 * heavy * (bath - light) / (bath * (heavy - light))


CASES: tuple[Case, ...] = (
    Case(
        key="water",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: _floating(0.0),
        tolerance=1e-9,
        sources=(_WATER,),
        setting=_setting("salt", 0.0),
    ),
    Case(
        key="brine",
        unit="",
        # PP, HDPE and now PS as well.
        expected=lambda: 3.0,
        measured=lambda: _floating(7.9),
        tolerance=1e-9,
        sources=(_BRINE,),
        setting=_setting("salt", 7.9),
    ),
    Case(
        key="alcohol",
        unit="g/cm³",
        expected=lambda: 0.96592,
        measured=lambda: _of("alcohol", 22.0).bath_g_cm3,
        # The straight line between 20 and 25 %.
        tolerance=0.0005,
        sources=(_ETHANOL,),
        setting=_setting("alcohol", 22.0),
    ),
    Case(
        key="salt",
        unit="g/cm³",
        expected=lambda: 1.0486,
        measured=lambda: _of("salt", 7.0).bath_g_cm3,
        # The straight line between 6 and 8 %.
        tolerance=0.0005,
        sources=(_SALT,),
        setting=_setting("salt", 7.0),
    ),
    Case(
        key="talc",
        unit="g/cm³",
        # The middle of the two baths between which it was found; half their distance is allowed.
        expected=lambda: (1.12 + 1.25) / 2,
        measured=lambda: _of("salt", 26.0, 40.0).pieces[0].density_g_cm3,
        tolerance=0.055,
        sources=(_TALC,),
        setting=_setting("salt", 26.0, 40.0),
    ),
    Case(
        key="limit",
        unit="%",
        expected=_hanging_talc_pct,
        measured=lambda: _of("salt", 0.0, 13.3).hanging_talc_pct or 0.0,
        tolerance=1e-6,
        sources=(_PP, _MIDDLE),
        setting=_setting("salt", 0.0, 13.3),
        derived=True,
    ),
)
