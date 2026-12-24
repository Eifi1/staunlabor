"""The field that turns, checked: the strength of three coils' field, against the sum
Wikipedia works out; the slip under the rated load and the torque on the standing wheel,
against the solved exercise of the University of Rostock whose motor the page has; a point
of the torque curve, against the solved exercise of the TU Darmstadt; what one coil alone
can pull, and how long the unloaded wheel takes to run up, both worked by hand (derived).

The task's numbers were written from memory. 3/2, Kloss' formula and 3000 turns a minute
hold. Dolivo-Dobrovolsky's cage motor is of 1889 by the English Wikipedia and his patent of
8 March 1889; the German one says 1891, so the page speaks of 1889 and the patent.

The expected values are the sources' or the formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rotating_field as engine

_FIELD = Source(
    cite="Wikipedia (German), “Drehfeld”, section “Drehfeld als Summe von drei Wechselfeldern”",
    url="https://de.wikipedia.org/wiki/Drehfeld",
    quote="Die magnetische Induktion des dreiphasig erzeugten Drehfeldes hat also den zeitlich konstanten "
    "1,5-fachen Betrag der Induktion der einzelnen Wechselfelder und rotiert mit der Kreisfrequenz ω.",
)
_ROSTOCK = Source(
    cite="University of Rostock, Institute of Electrical Power Engineering, “Übungsaufgaben Asynchronmaschine”, exercise 1",
    url="https://www.iee.uni-rostock.de/storages/uni-rostock/Alle_IEF/IEE/UEbungsaufgaben_Asynchronmaschine.pdf",
    quote="Nenndrehzahl nN 1/min 1450 … mechanische Leistung im Nenpunkt (abgegeben) Pmech W 10000 … "
    "Kippmoment / Nennmoment MK / MN 2 … Polpaarzahl p 2 … Nennmoment MN Nm 65,9 … Nennschlupf sN 3,3% … "
    "Kippschlupf sK 12,4% … Anlaufmoment MA Nm 32,29",
)
_KLOSS = Source(
    cite="J. J. Germishuizen, “Max Kloss und die Elektrotechnik”, ELSYS Note 9 (2024), TH Nürnberg",
    url="https://www.th-nuernberg.de/fileadmin/institute/elsys/ELSYS_Notes/EN-0009.pdf",
    quote="Die Klossche Formel gibt das Drehmoment M als Funktion des Schlupfes s an: "
    "M = Mkipp · 2/(s/skipp + skipp/s), wobei Mkipp das maximale Kippmoment ist und skipp der Schlupf beim "
    "maximalen Kippmoment ist.",
)
_DARMSTADT = Source(
    cite="TU Darmstadt, Institut für Elektrische Energiewandlung, “Elektrische Maschinen und Antriebe, "
    "Aufgabensammlung”, Teil 1 (2023), exercise 2.14, solution",
    url="https://www.etit.tu-darmstadt.de/media/ew/rd/ew_vorlesungen/lv_ema/EMA_Aufgabensammlg_20230208_Teil1.pdf",
    quote="Me Nm 0 59.45 182.6 146.4 109.8 86.1 59.3 45.0 36.2 … s - 0 0.0167 0.1 0.2 0.3 0.4 0.6 0.8 1.0",
)
_TWO = Source(
    cite="Wikipedia, “Induction motor”, section on the double revolving field theory",
    url="https://en.wikipedia.org/wiki/Induction_motor",
    quote="The rotor of an induction motor is subject to two rotating magnet fields, which rotate in opposite "
    "directions. Torque is the result of the difference between these two rotating fields. … No torque is "
    "developed when the rotor is stopped. A slight push in either direction will cause the rotor to accelerate in "
    "the direction that it was pushed.",
)

#: The Rostock motor: twice the rated 65.9 Nm, 12.4 %; the page's inertia.
_RATED_NM = 65.9
_MOST_NM = 2 * _RATED_NM
_SLIP = 0.124
_J = 0.05
#: The Darmstadt motor.
_DARMSTADT_NM = 182.6
_DARMSTADT_SLIP = 0.1


def _one_by_hand() -> float:
    """A single coil's two halves have a third of the three coils' field each, so a ninth of
    the torque. At the slip ``s_k`` the one pulls with ``M_k/9``, the other holds back at
    ``2 − s_k``."""
    back = 2 / ((2 - _SLIP) / _SLIP + _SLIP / (2 - _SLIP))
    return _MOST_NM / 9 * (1 - back)


def _run_up_by_hand() -> float:
    """``J·ω₀·ds/dt = −M(s)`` without a load, separated: ``t = J·ω₀/(2·M_k)·∫(s/s_k + s_k/s)ds``
    from the slip 0.05 to 1."""
    omega = 2 * math.pi * 50
    return _J * omega / (2 * _MOST_NM) * ((1 - 0.05**2) / (2 * _SLIP) + _SLIP * math.log(1 / 0.05))


def _strength() -> float:
    f = engine.field(engine.Setup(), 0.1)
    return math.hypot(f.x, f.y)


def _slip() -> float:
    slip = engine.figures(engine.Setup(load_nm=_RATED_NM)).slip
    return math.nan if slip is None else 100 * slip


def _run_up() -> float:
    seconds = engine.figures(engine.Setup(load_nm=0.0)).run_up_s
    return math.nan if seconds is None else seconds


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets, and whether the wheel then runs or stands."""
    out: dict[str, float | str] = {
        "phases": 3,
        "swapped": "off",
        "load_nm": 10.0,
        "breakdown_nm": _MOST_NM,
        "breakdown_slip": _SLIP,
        "wheel": "rest",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="field",
        unit="",
        expected=lambda: 1.5,
        measured=_strength,
        tolerance=1e-9,
        sources=(_FIELD,),
        setting=_setting(),
    ),
    Case(
        key="rated",
        unit="%",
        # Rostock's rated slip, given to a tenth of a per cent; (1500 − 1450)/1500 is 3.33.
        expected=lambda: 3.3,
        measured=_slip,
        tolerance=0.02,
        sources=(_ROSTOCK, _KLOSS),
        setting=_setting(load_nm=_RATED_NM, wheel="running"),
    ),
    Case(
        key="start",
        unit="Nm",
        # Rostock's 32.29 Nm; from the slip rounded to 12.4 % it is 32.19.
        expected=lambda: 32.29,
        measured=lambda: engine.figures(engine.Setup()).start_nm,
        tolerance=0.01,
        sources=(_ROSTOCK, _KLOSS),
        setting=_setting(load_nm=33.0),
    ),
    Case(
        key="curve",
        unit="Nm",
        # Darmstadt's table at the slip 0.2, reckoned with 183 Nm; with its 182.6 it is 146.1.
        expected=lambda: 146.4,
        measured=lambda: engine.torque(
            engine.Setup(breakdown_nm=_DARMSTADT_NM, breakdown_slip=_DARMSTADT_SLIP), 0.8 * engine.SYNC_RPM
        ),
        tolerance=0.005,
        sources=(_DARMSTADT,),
        setting=_setting(load_nm=60.0, breakdown_nm=_DARMSTADT_NM, breakdown_slip=_DARMSTADT_SLIP, wheel="running"),
    ),
    Case(
        key="one",
        unit="Nm",
        # The strongest pull lies a hair beside s_k: 131.8/9·(1 − 0.1316) = 12.72 Nm.
        expected=_one_by_hand,
        measured=lambda: engine.figures(engine.Setup(phases=1)).most_nm,
        tolerance=0.001,
        sources=(_TWO, _KLOSS),
        derived=True,
        setting=_setting(phases=1, load_nm=12.0, wheel="running"),
    ),
    Case(
        key="run_up",
        unit="s",
        # 0.2618 s; the page's run counts in steps of half a millisecond.
        expected=_run_up_by_hand,
        measured=_run_up,
        tolerance=0.005,
        sources=(_KLOSS,),
        derived=True,
        setting=_setting(load_nm=0.0),
    ),
)
