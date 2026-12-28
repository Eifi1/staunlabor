"""Two mirrors that attract each other in empty space, checked: the force on a square centimetre at 1 µm against Casimir's formula as
Bressi and others print it; the pressure at 10 nm against the air's; the pressure at 1 µm against the coefficient Bressi and others
measured between parallel plates; gold's share of the perfect mirrors' force at 500 nm against Lambrecht and Reynaud's value from
optical data; aluminium's at 3 µm against their law for wide gaps (all sourced); and the gap at which a silicon mirror 1 mm thick just
hangs (derived).

Three cases allow more than rounding, and say why: the "1 atmosphere" is a round figure, the measurement has its own error of 15 %, and
the optical data are not the plasma model the page computes with. Casimir's paper of 1948 and Lamoreaux's of 1997 were not read whole:
the first stands behind the formula as the others quote it, of the second only the abstract. Lambrecht goes on to compare the 10⁻⁷ N
with the weight of a water droplet half a millimetre across; that droplet weighs five times as much, so the page leaves it out.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import casimir_force as engine

_LAMBRECHT = Source(
    cite="A. Lambrecht, “The Casimir effect: a force from nothing”, Physics World, September 2002",
    url="https://physicsworld.com/a/the-casimir-effect-a-force-from-nothing/",
    quote="For example, two mirrors with an area of 1 cm2 separated by a distance of 1 µm have an attractive Casimir force of about "
    "10-7 N",
)
_ATMOSPHERE = Source(
    cite="A. Lambrecht, “The Casimir effect: a force from nothing”, Physics World, September 2002",
    url="https://physicsworld.com/a/the-casimir-effect-a-force-from-nothing/",
    quote="Indeed at separations of 10 nm – about a hundred times the typical size of an atom – the Casimir effect produces the "
    "equivalent of 1 atmosphere of pressure.",
)
_ATM = Source(
    cite="Wikipedia, “Standard atmosphere (unit)”",
    url="https://en.wikipedia.org/wiki/Standard_atmosphere_(unit)",
    quote="The standard atmosphere (symbol: atm) is a unit of pressure defined as 101325 Pa.",
)
_BRESSI = "G. Bressi, G. Carugno, R. Onofrio, G. Ruoso, Phys. Rev. Lett. 88, 041804 (2002), arXiv:quant-ph/0203002"
_BRESSI_URL = "https://arxiv.org/abs/quant-ph/0203002"
_FORMULA = Source(
    cite=_BRESSI,
    url=_BRESSI_URL,
    quote="This results in the prediction of the quantum vacuum pressure as PC = KC/d4, where the coefficient KC = πhc/480 = "
    "1.3 · 10−27 N m2 has been introduced, with h and c denoting the Planck constant and the speed of light, respectively.",
)
_MEASURED = Source(
    cite=_BRESSI,
    url=_BRESSI_URL,
    quote="From the definitions of Cel and CCas the coefficient of the Casimir force can be expressed as: KC = … = "
    "(1.22 ± 0.18) · 10−27 Nm2. The value obtained agrees with the expected value of KC first evaluated by Casimir",
)
_REYNAUD = "A. Lambrecht, S. Reynaud, “Casimir force between metallic mirrors”, Eur. Phys. J. D 8, 309 (2000), arXiv:quant-ph/9907105"
_REYNAUD_URL = "https://arxiv.org/abs/quant-ph/9907105"
_TABLE = Source(
    cite=f"{_REYNAUD}, table (20)",
    url=_REYNAUD_URL,
    quote="We give in the following table a few numerical values for the reduction factors ηF and ηE for the three metals at three "
    "typical distances … Al Au Cu … ηF [0.5 µm] 0.85 0.81 0.81",
)
_FAR = Source(
    cite=f"{_REYNAUD}, equation (5)",
    url=_REYNAUD_URL,
    quote="The expression of the reduction factor is read at long distances as ηF ≃ 1 − (8/3π)(λP/L) ⇐ λP/L ≪ 1",
)
_PLASMA = Source(
    cite=f"{_REYNAUD}, section V",
    url=_REYNAUD_URL,
    quote="This corresponds to a plasma wavelength of 136 nm for Au and Cu, to be compared with the plasma wavelength of 107 nm for Al.",
)
_SILICON = Source(
    cite="Wikipedia, “Silicon”, infobox",
    url="https://en.wikipedia.org/wiki/Silicon",
    quote="Density (at 20° C) 2.329085 g/cm3",
)
_GRAVITY = Source(
    cite="Wikipedia, “Standard atmosphere (unit)”",
    url="https://en.wikipedia.org/wiki/Standard_atmosphere_(unit)",
    quote="standard gravity (gn = 9.80665 m/s2)",
)

#: The sources' numbers, written out again by hand.
_KC = math.pi * 6.62607015e-34 * 299_792_458 / 480
_KC_MEASURED = 1.22e-27
_KC_ERROR = 0.18e-27

_MICRON = engine.Setup("perfect", 1000.0)
_CLOSE = engine.Setup("perfect", 10.0)
_GOLD = engine.Setup("gold", 500.0)
_WIDE = engine.Setup("aluminium", 3000.0)
_HANGING = engine.Setup("perfect", 86.8, 1000.0)


CASES: tuple[Case, ...] = (
    Case(
        key="micron",
        unit="N",
        # 1.300·10⁻²⁷ N·m² / (10⁻⁶ m)⁴ · 10⁻⁴ m² = 1.300·10⁻⁷ N.
        expected=lambda: _KC / 1e-6**4 * 1e-4,
        measured=lambda: engine.figures(_MICRON).force_n,
        tolerance=1e-9,
        sources=(_FORMULA, _LAMBRECHT),
        setting=asdict(_MICRON),
    ),
    Case(
        key="atmosphere",
        unit="Pa",
        expected=lambda: 101_325.0,
        measured=lambda: engine.figures(_CLOSE).pressure_pa,
        # The source's "1 atmosphere" is a round figure; the formula gives 1.28 of them.
        tolerance=0.3,
        sources=(_ATMOSPHERE, _ATM),
        setting=asdict(_CLOSE),
    ),
    Case(
        key="measured",
        unit="Pa",
        # 1.22·10⁻²⁷ N·m² / (10⁻⁶ m)⁴ = 0.00122 Pa.
        expected=lambda: _KC_MEASURED / 1e-6**4,
        measured=lambda: engine.figures(_MICRON).pressure_pa,
        # The measurement's own error, 0.18 of 1.22.
        tolerance=_KC_ERROR / _KC_MEASURED,
        sources=(_MEASURED,),
        setting=asdict(_MICRON),
    ),
    Case(
        key="gold",
        unit="",
        expected=lambda: 0.81,
        measured=lambda: engine.figures(_GOLD).kept,
        # Two digits, from optical data and not from the plasma model; the paper gives its own sums to 1.5 %.
        tolerance=0.015,
        sources=(_TABLE, _PLASMA),
        setting=asdict(_GOLD),
    ),
    Case(
        key="far",
        unit="",
        # 1 − 8/(3π) · 107/3000 = 0.9697.
        expected=lambda: 1 - 8 / (3 * math.pi) * 107 / 3000,
        measured=lambda: engine.figures(_WIDE).kept,
        # The law's first order only: the next is some (107/3000)², a thousandth.
        tolerance=0.001,
        sources=(_FAR, _PLASMA),
        setting=asdict(_WIDE),
    ),
    Case(
        key="hanging",
        unit="nm",
        # (1.300·10⁻²⁷ / (2329.085 · 9.80665 · 0.001))^(1/4) = 86.86 nm.
        expected=lambda: (_KC / (2329.085 * 9.80665 * 1e-3)) ** 0.25 * 1e9,
        measured=lambda: engine.figures(_HANGING).hold_nm,
        tolerance=1e-9,
        sources=(_FORMULA, _SILICON, _GRAVITY),
        derived=True,
        setting=asdict(_HANGING),
    ),
)
