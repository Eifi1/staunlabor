"""The washing machine that walks, checked: the pull of half a kilogram at 1400
turns, against English Wikipedia's ``F = Uω²``; how many times its weight
presses the water out at 1600 turns, against German Wikipedia's 715; the tub's
own speed on its springs, against Nguyen, Nguyen and Choi's ``√(k/m)``; its
swing at 300 turns as the run steps it, against their equation 13; the share of
the pull a well-damped tub hands on at 1000 turns, against their equation 10;
and the speed at which a bolted machine starts to slip, found by the run itself,
against COMSOL's slip margin (derived for a force that goes round).

The fourth and the sixth are read off the run (:func:`engine.advance`), the
others off the figures the page shows. Papadopoulos and Papadimitriou (2001),
whose model COMSOL's follows, stand behind a paywall and were not read.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import spin_dryer as engine

_NGUYEN = "Q. H. Nguyen, N. D. Nguyen, S. B. Choi, Asia Pacific Journal on Computational Engineering 1:3 (2014)"
_URL_NGUYEN = "https://doi.org/10.1186/2196-1166-1-3"

_UNBALANCE = Source(
    cite="Wikipedia, “Rotating unbalance”, §Important formulas",
    url="https://en.wikipedia.org/wiki/Rotating_unbalance",
    quote="F=Uω2 U=mass(unbalance)r e=Um(rotor) Where F = force due to unbalance, U = unbalance. ω = angular "
    "frequency. e = specific unbalance. m = mass. r = distance between unbalance and the axis of rotation of the "
    "object.",
)
_DRY = Source(
    cite="Wikipedia (de), “Wäscheschleuder”, §Effizienz",
    url="https://de.wikipedia.org/wiki/W%C3%A4scheschleuder",
    quote="In einer Waschmaschine mit 50 cm Trommeldurchmesser wird das Wasser bei 800 min−1 mit dem 180-fachen "
    "seiner Gewichtskraft aus der Wäsche gepresst, bei 1200 min−1 mit dem 400-fachen und bei 1600 min−1 mit dem "
    "715-fachen.",
)
_VALUES = Source(
    cite=f"{_NGUYEN}, before eq. 14",
    url=_URL_NGUYEN,
    quote="In this study, it is assumed that the spring stiffness is k = 10 kN/m, the mass of the suspended tub "
    "assembly is m = 40 kg",
)
_RESONANCE = Source(
    cite=f"{_NGUYEN}, §Background",
    url=_URL_NGUYEN,
    quote="It is noted that during the spinning process, the washing machine usually experiences the first resonance "
    "at quite low frequency, around 100 to 200 rpm.",
)
_SWING = Source(
    cite=f"{_NGUYEN}, eq. 13",
    url=_URL_NGUYEN,
    quote="In the above, X is the magnitude of the tub vibration which is determined by X = (F0/k)·√(1/((1−r²)² + "
    "(2ξr)²)) = (mu r² Ru/m)·√(1/((1−r²)² + (2ξr)²))",
)
_SHARE = Source(
    cite=f"{_NGUYEN}, eq. 10",
    url=_URL_NGUYEN,
    quote="the force transmissibility of the tub assembly to the cabinet can be obtained as follows: TR = √((1 + "
    "(2ξr)²)/((1−r²)² + (2ξr)²)) where r is the frequency ratio, r = ω/ωn.",
)
_SLIP = Source(
    cite="COMSOL Multiphysics 6.4, “Walking Instability in a Washing Machine”, §Slip margin",
    url="https://doc.comsol.com/6.4/doc/com.comsol.help.models.mbd.washing_machine_walk/"
    "models.mbd.washing_machine_walk.pdf",
    quote="Slip margin is a measure of stability and walk occurs when it goes to zero. It is defined as the difference "
    "between the maximum possible friction force and the actual friction force.",
)

_PAGE = engine.Setup()
_BOLTED = replace(_PAGE, mount=engine.BOLTED)
_SWINGS = replace(_PAGE, rpm=300.0)
#: On a floor that holds, so the cabinet stands as the formula takes it.
_DAMPED = replace(_PAGE, rpm=1000.0, damping=0.7, friction=0.8)


def _at(rpm: float) -> float:
    return rpm * math.pi / 30


def _swing_by_run_mm() -> float:
    """The tub's largest swing in the last second of 21 at an even 300 turns a minute."""
    started = engine.State(omega=engine.omega_of(_SWINGS.rpm))
    return 1000 * engine.advance(_SWINGS, engine.advance(_SWINGS, started, 40_000), 2_000).swing


def _slip_by_run_rpm() -> float:
    """The slowest even speed at which the run moves the bolted machine within a second, by halving."""
    low, high = 200.0, 600.0
    for _ in range(14):
        middle = (low + high) / 2
        setup = replace(_BOLTED, rpm=middle)
        if engine.advance(setup, engine.State(omega=engine.omega_of(middle)), 2_000).slid > 0:
            high = middle
        else:
            low = middle
    return high


def _swing_mm() -> float:
    r = _at(300) / math.sqrt(10_000 / 40)
    return 1000 * 0.5 * 0.25 / 40 * r**2 / math.sqrt((1 - r**2) ** 2 + (2 * 0.1 * r) ** 2)


def _share() -> float:
    rub = 2 * 0.7 * _at(1000) / math.sqrt(10_000 / 40)
    r2 = _at(1000) ** 2 / (10_000 / 40)
    return 0.5 * 0.25 * _at(1000) ** 2 * math.sqrt((1 + rub**2) / ((1 - r2) ** 2 + rub**2))


def _slip_rpm() -> float:
    force = 0.3 * (26.8 + 40) * 9.80665 / math.sqrt(1 + 0.3**2)
    return math.sqrt(force / (0.5 * 0.25)) * 30 / math.pi


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "mount": setup.mount,
        "rpm": setup.rpm,
        "unbalance_kg": setup.unbalance_kg,
        "stiffness_kn_m": setup.stiffness_kn_m,
        "damping": setup.damping,
        "friction": setup.friction,
        "tub_kg": setup.tub_kg,
    }


CASES = (
    Case(
        key="pull",
        unit="N",
        expected=lambda: 0.5 * 0.25 * _at(1400) ** 2,
        measured=lambda: engine.figures(_BOLTED, 1400).force_n,
        tolerance=1e-9,
        sources=(_UNBALANCE,),
        setting=_setting(_BOLTED),
    ),
    Case(
        key="dry",
        unit="",
        expected=lambda: 715.0,
        measured=lambda: engine.figures(replace(_PAGE, rpm=1600.0), 1600).dryness_g,
        tolerance=0.002,
        sources=(_DRY,),
        setting=_setting(replace(_PAGE, rpm=1600.0)),
    ),
    Case(
        key="own",
        unit="1/min",
        expected=lambda: math.sqrt(10_000 / 40) * 30 / math.pi,
        measured=lambda: engine.figures(replace(_PAGE, rpm=151.0), 151).own_rpm,
        tolerance=1e-9,
        sources=(_VALUES, _RESONANCE),
        setting=_setting(replace(_PAGE, rpm=151.0)),
    ),
    Case(
        key="swing",
        unit="mm",
        expected=_swing_mm,
        measured=_swing_by_run_mm,
        tolerance=1e-4,
        sources=(_SWING,),
        setting=_setting(_SWINGS),
    ),
    Case(
        key="share",
        unit="N",
        expected=_share,
        measured=lambda: engine.figures(_DAMPED, 1000).force_n,
        tolerance=1e-9,
        sources=(_SHARE, _UNBALANCE),
        setting=_setting(_DAMPED),
    ),
    Case(
        key="slip",
        unit="1/min",
        expected=_slip_rpm,
        measured=_slip_by_run_rpm,
        tolerance=1e-3,
        sources=(_SLIP, _UNBALANCE),
        setting=_setting(replace(_BOLTED, rpm=400.0)),
        derived=True,
    ),
)
