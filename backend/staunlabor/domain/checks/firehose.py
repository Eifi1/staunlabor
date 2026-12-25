"""The nozzle of a fire hose, checked: the push and the hose's pull of the two nozzles Chin, Sunderland and Jomaas work
out from a published test, and the opening from which one person can hold 750 litres a minute, by their figures; the
water of a German B nozzle, against the fire service's rule of thumb; and, derived, the push of the same water through a
wider opening, and how far a person has to lean.

The row named Wikipedia's "Fire hose", "Thrust" and "Nozzle". "Fire hose" holds and names the paper everything here rests
on; "Thrust" gives the same force for a rocket; "Nozzle" has nothing on the push. The row's ``F = 2pA`` is the paper's
wide-hose limit; the page uses the full formula. No satisfactory measurement of the push exists (the paper says so), so
the two pushes are the paper's figures, not a test's, and the page says that.

The expected values are the sources' own, or worked out here from them by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hose_recoil as engine

_CHIN = (
    "S. K. Chin, P. B. Sunderland, G. Jomaas, “Firefighter Nozzle Reaction”, Fire Technology 53, 1907–1917 (2017), "
    "accepted version"
)
_URL_CHIN = (
    "https://backend.orbit.dtu.dk/ws/files/137621163/"
    "Firefighter_Nozzle_Reaction_Chin_Jomaas_Sunderland_Fire_Technology_.pdf"
)
_URL_B = "https://de.wikipedia.org/wiki/Mehrzweckstrahlrohr"

_TABLE = Source(
    cite=f"{_CHIN}, Table 1",
    url=_URL_CHIN,
    quote="[Quantity, Eq., Units, Test 1, Test 2:] d2 mm 22 24 … p1 kPag 345 345 … T at nozzle 5 N 592 618 … "
    "R based on A1, A2, and p1 10 N 285 335",
)
_HOSE = Source(
    cite=f"{_CHIN}, §4",
    url=_URL_CHIN,
    quote="For both tests a pumper supplied a 44 mm diameter by 61 m long hose attached to the nozzle. The pumper "
    "pressure was adjusted to obtain the design p1 of 345 kPag just upstream of the nozzle.",
)
_REACTION = Source(
    cite=f"{_CHIN}, §3",
    url=_URL_CHIN,
    quote="For both Figs. 2a and 2b the magnitude of the nozzle reaction is R = ρ Q² / A2. (7) … According to Eq. (7), "
    "the reaction for a nozzle supplied by a bent hose is the jet momentum flow rate.",
)
_ALONE = Source(
    cite=f"{_CHIN}, §3",
    url=_URL_CHIN,
    quote="The horizontal line shows the maximum reaction that a typical firefighter can handle alone, 334 N [2], "
    "although it is unknown how this was determined. Equation (7) shows that a firefighter working alone on a backup "
    "line can only be expected to deliver the required flow rate when the jet diameter exceeds 24.4 mm.",
)
_BACKUP = Source(
    cite=f"{_CHIN}, §3",
    url=_URL_CHIN,
    quote="The vertical lines in Fig. 3 correspond to NFPA requirements for the initial attack line and the backup "
    "line, 400 and 750 lpm, respectively [27].",
)
_TENSION = Source(
    cite="Wikipedia, “Fire hose”, §Forces on fire hoses and nozzles",
    url="https://en.wikipedia.org/wiki/Fire_hose",
    quote="The magnitude of the axial tension in a fire hose is T = p A₁ + ρ Q² / A₁, where p is pressure in the hose "
    "relative to the ambient pressure, A₁ is the hose cross-sectional area, ρ is the water density, and Q is the "
    "volumetric flow rate. This tension is the same regardless of the bend angle of the hose.",
)
_NOZZLES = Source(
    cite="Wikipedia (de), “Mehrzweckstrahlrohr”, §Ausführungen",
    url=_URL_B,
    quote="[Typ, Düsendurchmesser mit/ohne Mundstück, Volumenstrom nach DIN mit/ohne Mundstück, Faustwert bei 5 bar "
    "mit/ohne Mundstück:] BM | 16 | 22 | 335 – 395 | 565 – 775 | 400 | 800",
)
_ELBOW = Source(
    cite="Feuerwehr-Dienstvorschrift 1, “Grundtätigkeiten – Lösch- und Hilfeleistungseinsatz”, §5.2 (2006)",
    url="https://hlfs.hessen.de/sites/hlfs.hessen.de/files/2022-09/FwDV%201%20-%20Hompage.pdf",
    quote="B-Strahlrohre oder Strahlrohre mit vergleichbaren Durchflussmengen ohne Stützkrümmer müssen von mindestens "
    "drei Einsatzkräften gehalten werden.",
)

#: The sources' numbers, written out again: water, and a German B nozzle on its hose at 5 bar.
_WATER = 1000.0
_PRESSURE_PA, _JET_M, _HOSE_M = 5e5, 0.022, 0.075
#: The backup line of the paper: 750 L/min through 24.4 mm.
_BACKUP_M3_S, _BACKUP_JET_M = 0.750 / 60, 0.0244


def _bore(width_m: float) -> float:
    return math.pi / 4 * width_m**2


def _backup_bar() -> float:
    """What drives 750 L/min through 24.4 mm: Bernoulli, the water's speed in the 75 mm hose taken off."""
    jet, hose = _BACKUP_M3_S / _bore(_BACKUP_JET_M), _BACKUP_M3_S / _bore(_HOSE_M)
    return _WATER / 2 * (jet**2 - hose**2) / 1e5


def _push() -> float:
    """The B nozzle's push by the diameters alone: ``2pA₂/(1 − (d₂/d₁)⁴)``."""
    return 2 * _PRESSURE_PA * _bore(_JET_M) / (1 - (_JET_M / _HOSE_M) ** 4)


def _setting(**changes: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "pressure_bar": 5.0,
        "jet_mm": 22.0,
        "hose_mm": 75.0,
        "people": 1.0,
        "valve": "open",
    }
    return out | changes


CASES: tuple[Case, ...] = (
    Case(
        key="push",
        unit="N",
        expected=lambda: 285.0,
        measured=lambda: engine.figures(engine.Nozzle(pressure_bar=3.45, hose_mm=44.0)).push_n,
        # 279.8 N: the paper prints its widths, 7/8 and 1 3/4 inch, rounded to whole millimetres.
        tolerance=0.02,
        sources=(_TABLE, _HOSE),
        setting=_setting(pressure_bar=3.45, hose_mm=44.0),
    ),
    Case(
        key="tension",
        unit="N",
        expected=lambda: 618.0,
        measured=lambda: engine.figures(engine.Nozzle(pressure_bar=3.45, jet_mm=24.0, hose_mm=44.0)).tension_n,
        # 626.5 N: the paper takes the measured 681 L/min, the page's nozzle without losses lets 747 out.
        tolerance=0.02,
        sources=(_TENSION, _TABLE, _HOSE),
        setting=_setting(pressure_bar=3.45, jet_mm=24.0, hose_mm=44.0),
    ),
    Case(
        key="alone",
        unit="N",
        expected=lambda: 334.0,
        measured=lambda: engine.figures(engine.Nozzle(pressure_bar=_backup_bar(), jet_mm=24.4)).push_n,
        # 334.2 N: the source's 24.4 mm is rounded to a tenth.
        tolerance=0.002,
        sources=(_ALONE, _REACTION, _BACKUP),
        setting=_setting(pressure_bar=_backup_bar(), jet_mm=24.4),
    ),
    Case(
        key="flow",
        unit="L/min",
        expected=lambda: 400.0,
        measured=lambda: engine.figures(engine.Nozzle(jet_mm=16.0)).flow_l_min,
        # 382 L/min against a rule of thumb; the standard asks for 335 to 395.
        tolerance=0.05,
        sources=(_NOZZLES,),
        setting=_setting(jet_mm=16.0),
    ),
    Case(
        key="wider",
        unit="N",
        # The push goes as 1/A₂ at the same water: (22/30)² of the B nozzle's.
        expected=lambda: _push() * (22 / 30) ** 2,
        measured=lambda: engine.same_water(engine.Nozzle(), 30.0).push_n,
        tolerance=1e-9,
        sources=(_REACTION, _NOZZLES),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="lean",
        unit="m",
        # A third of the push, 1 m up, against 80 kg.
        expected=lambda: _push() / 3 * 1.0 / (80.0 * 9.80665),
        measured=lambda: engine.figures(engine.Nozzle(people=3)).lean_m,
        tolerance=1e-9,
        sources=(_REACTION, _ELBOW),
        setting=_setting(people=3.0),
        derived=True,
    ),
)
