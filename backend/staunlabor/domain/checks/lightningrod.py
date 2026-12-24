"""What a lightning rod protects, checked: how far the ball sinks between two rods, wide and narrow, against DEHN's
table; how high one rod in the middle must be for the edges of the roof, against the VDE's; the current that belongs to
60 m, against the standard's 16 kA; and, both derived from the VDE's formula, the width a bare house draws flashes from
and the share that slips between two rods.

What is measured is the engine's :func:`figures`. The expected values are the sources' numbers, or their formula worked
by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lightning_protection as engine

_VDE = "https://vde.com/resource/blob/2316464/f10a874209304ad624fc7afd74d08bc3/vde-tabellen-blitzschutzplanung-data.pdf"

_SAG = Source(
    cite="DEHN, Auswahlhilfe Blitzkugel / Schutzwinkel, Formblatt 2219/DE/0724 (2024), p. 1, “Blitzkugel-Durchhang”",
    url="https://www.dehn-africa.com/sites/default/files/media/files/"
    "2219_DE_0724_auswahlhilfe_blitzkugel_schutzwinkel.pdf",
    quote="Abstand zwischen den Fangstangen [m] … Radius (r) 20 m … 30 m … 45 m … 60 m, Durchhang (p) [m] … "
    "15 1,46 0,95 0,63 0,47 … 30 6,77 4,02 2,57 1,91",
)
_SINGLE = Source(
    cite="VDE, Hilfreiche Tabellen für die Blitzschutz-Planung (V2, 2024-05), “Notwendige Höhe einzelner Fangstangen”",
    url=_VDE,
    quote="wie hoch eine Fangstange in Abhängigkeit von dem maximalen Abstand zur Fangstange sein muss, damit das "
    "Objekt nicht direkt vom Blitz getroffen wird (Berechnung mit dem Blitzkugelverfahren). … h = Höhe des zu "
    "schützenden Objekts … A = maximaler Abstand zwischen äußerster Objektkante und Fangstange … [h = 6, A = 15, "
    "BSK IV:] 16,3",
)
_REACH = Source(
    cite="VDE, Hilfreiche Tabellen für die Blitzschutz-Planung (V2, 2024-05), “Schutzbereiche für Personenschutz”",
    url=_VDE,
    quote="wie weit Personen von einer Fangstange oder einem anderen geerdeten Objekt entfernt sein dürfen, ohne "
    "direkt vom Blitz getroffen zu werden (Berechnung mit dem Blitzkugelverfahren). … "
    "A = H • √(2 R/H − 1) − h • √(2 R/h − 1)",
)
_LEVELS = Source(
    cite="DEHN, Lightning Protection Guide, 3rd edition, section 5.1.1, p. 65, table 5.1.1.1 (source: IEC 62305-1)",
    url="https://www.dehn-international.com/sites/default/files/media/files/lpg_en_complete.pdf",
    quote="Thus there is a proportionality between the peak value I of the lightning current and the final striking "
    "distance hB (= radius of the rolling sphere): r = 10 I^0.65 … r in m, I in kA … Radius of the rolling sphere … "
    "Minimum peak value of current … IV … 60 16",
)


def _reach(tip: float, radius: float) -> float:
    """The VDE's formula with nothing on the ground, ``h = 0``."""
    return tip * math.sqrt(2 * radius / tip - 1)


def _setting(radius_m: float, rods: int, rod_m: float = 3.0, house_m: float = 10.0) -> dict[str, float | str]:
    return {"radius_m": radius_m, "rods": rods, "rod_m": rod_m, "house_m": house_m, "leader_m": 0.0}


def _figures(radius_m: float, rods: int, rod_m: float = 3.0, house_m: float = 10.0) -> engine.LightningFigures:
    return engine.figures(engine.Setup(radius_m, rods, rod_m, house_m, 0.0))


CASES: tuple[Case, ...] = (
    Case(
        key="sag",
        unit="m",
        expected=lambda: 2.57,
        measured=lambda: _figures(45.0, 2).sag_m or 0.0,
        # The table cuts to a centimetre; the engine has 2.574.
        tolerance=2e-3,
        sources=(_SAG,),
        setting=_setting(45.0, 2),
    ),
    Case(
        key="dense",
        unit="m",
        expected=lambda: 1.46,
        measured=lambda: _figures(20.0, 3).sag_m or 0.0,
        tolerance=2e-3,
        sources=(_SAG,),
        setting=_setting(20.0, 3),
    ),
    Case(
        key="single",
        unit="m",
        expected=lambda: 16.3,
        # The source counts from the ground, the page from the roof, 6 m up.
        measured=lambda: 6.0 + (_figures(60.0, 1, 10.4, 6.0).needed_m or 0.0),
        # The table's one decimal; the engine has 16.34.
        tolerance=3e-3,
        sources=(_SINGLE,),
        setting=_setting(60.0, 1, 10.4, 6.0),
    ),
    Case(
        key="current",
        unit="kA",
        expected=lambda: 16.0,
        measured=lambda: _figures(60.0, 2).current_ka,
        # The standard rounds to whole kA; the formula gives 15.75.
        tolerance=0.02,
        sources=(_LEVELS,),
        setting=_setting(60.0, 2),
    ),
    Case(
        key="catch",
        unit="m",
        # 30 + 2 · 10 · √(90/10 − 1) = 86.57.
        expected=lambda: 30.0 + 2 * _reach(10.0, 45.0),
        measured=lambda: _figures(45.0, 0).catch_m,
        tolerance=1e-9,
        sources=(_REACH,),
        derived=True,
        setting=_setting(45.0, 0),
    ),
    Case(
        key="slip",
        unit="%",
        # (30 − 2 · 13.077) / (30 + 2 · 24.718) = 3.847 / 79.44 = 4.84 %.
        expected=lambda: 100 * (30.0 - 2 * _reach(3.0, 30.0)) / (30.0 + 2 * _reach(13.0, 30.0)),
        measured=lambda: 100 * _figures(30.0, 2).roof_share,
        tolerance=1e-9,
        sources=(_REACH,),
        derived=True,
        setting=_setting(30.0, 2),
    ),
)
