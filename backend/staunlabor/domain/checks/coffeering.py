"""The coffee stain's rim, checked: the water a drop loses, against the value Deegan's group calculated for theirs; the
drying time, against Popov's Eq. 32 with the vapour's figures of Marín et al.; the coffee in the rim after seven tenths of
the time, against Popov's Eq. 44, and the radius from which it came, against his Eq. 43; the rim of a drop with a bath of
water round it, against Deegan's Eq. 11 with λ = 0 (derived); and the rush at the end, against Marín's Eq. 1.

The task named only Wikipedia, whose article has no formula of the flow; the papers it cites do. Deegan's paper of 2000 was
read from his own page at the University of Michigan, the other two at arXiv. The Nature papers of 1997 and 2011 were read
only as abstracts. In print the unit of Deegan's 16.5 has lost its µ; the axis beside it says µg/s.

There is no time loop: the page draws the browser port (``simulate/coffeering.ts``), held to this engine by
``simulate/cases``; what is measured here are the engine's :func:`figures`. The expected values are the papers' formulas
worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import coffee_ring as engine

_DEEGAN = "R. D. Deegan et al., “Contact line deposits in an evaporating drop”, Phys. Rev. E 62, 756 (2000)"
_URL_DEEGAN = "https://public.websites.umich.edu/~rddeegan/PDF/Coffee_Rings_3_PRE.pdf"
_POPOV = (
    "Y. O. Popov, “Evaporative deposition patterns: Spatial dimensions of the deposit”, Phys. Rev. E 71, 036313 (2005)"
)
_URL_POPOV = "https://arxiv.org/abs/cond-mat/0408106"
_MARIN = "Á. G. Marín et al., “Order-to-disorder transition in ring-shaped colloidal stains”, PRL 107, 085502 (2011)"
_URL_MARIN = "https://arxiv.org/abs/1107.0618"

_LOSS = Source(
    cite=f"{_DEEGAN}, Fig. 6",
    url=_URL_DEEGAN,
    quote="The rate of mass loss by evaporation, dM/dt, normalized to 0% relative humidity and 20 °C vs the radius of the "
    "drop. The data is well fit by the form αR indicating that the evaporation rate is diffusion limited. The fitting "
    "parameter α=16.1±0.4 g/cm s is in excellent agreement with the value of 16.5 g/cm s, calculated from Eq. (A2).",
)
_HUMIDITY = Source(
    cite="Wikipedia, “Humidity”, table of absolute humidity (g/m³) by temperature and relative humidity",
    url="https://en.wikipedia.org/wiki/Humidity",
    quote="20 °C (68 °F) … 17.3 (0.47)",
)
_LIFE = Source(
    cite=f"{_POPOV}, Eqs. 31 and 32",
    url=_URL_POPOV,
    quote="where tf is a combination of system parameters with the dimensionality of time: tf = πρRi²θi / (16D(ns − n∞)). "
    "In the limit χi/p → 0 this combination represents the time at which all the solute reaches the deposit phase",
)
_VAPOUR = Source(
    cite=f"{_MARIN}, below Eq. 1",
    url=_URL_MARIN,
    quote="with Dva = 24 × 10−6 m2/s the diffusion constant for vapor in air, ∆c = 1.2 × 10−2 kg/m3 the vapor "
    "concentration difference between the drop surface and the surroundings, ρ = 998 kg/m3 the liquid density, and R the "
    "drop radius.",
)
_SHARE = Source(
    cite=f"{_POPOV}, Eq. 44",
    url=_URL_POPOV,
    quote="the fraction of solute in the deposit phase VDS/V S is VDS/V S = Ṽ² = [1 − (1 − t/tf)^(3/4)]^(4/3) … This "
    "fraction is 0 at t = 0 and becomes 1 at t = tf.",
)
_ORIGIN = Source(
    cite=f"{_POPOV}, Eq. 43",
    url=_URL_POPOV,
    quote="In the original variables it can be rewritten as (1 − t/tf)^(3/4) + [1 − (ri(t)/Ri)²]^(3/2) = 1",
)
_ELEVEN = Source(
    cite=f"{_DEEGAN}, Eq. 11",
    url=_URL_DEEGAN,
    quote="The result for the thin drop limit is mR = mo[1−(1−t/tf)^((1+λ)/2)]^(2/(1+λ)) where mo is the total mass of "
    "solute present initially in the drop",
)
_BATH = Source(
    cite=f"{_DEEGAN}, §V",
    url=_URL_DEEGAN,
    quote="The second was mounted on a pedestal and surrounded by a bath of water such that the level of the bath coincided "
    "with the base of the drop. … The theory predicts that the first ring will grow at an early time as t^(2/(1+λ)) and that "
    "the second ring will grow as t² [because Js(r,t)=Jo is constant and therefore λ=0].",
)
_RUSH = Source(
    cite=f"{_MARIN}, Eq. 1",
    url=_URL_MARIN,
    quote="Close to the contact line, the dependence of the height-averaged radial velocity ū on time t and distance from "
    "the drop center r, is given by ū(r, t) = (D∗/θ(t)) · 1/√(R(R − r)); … Here, D∗ = 2√2 Dva∆c/(πρ) represents the driving "
    "of the flow",
)

#: Marín's figures, written out again: D, m²/s, Δc and ρ, kg/m³.
_D, _DC, _RHO = 24e-6, 1.2e-2, 998.0
#: The humidity at which the page's air can still take up Marín's 12 g/m³.
_MARIN_HUMIDITY = 100 * (1 - 12 / 17.3)
_ANGLE = 15 * math.pi / 180


def _figures(done: float, **drop: float | str) -> engine.CoffeeringFigures:
    return engine.figures(engine.Drop(**drop), done)  # type: ignore[arg-type]


def _setting(done: float, **values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {"radius_mm": 3.0, "angle_deg": 15.0, "humidity": 50.0, "air": "open"}
    return out | values | {"done": done}


def _rush() -> float:
    """Marín's ū, µm/s, 0.1 mm from the edge of a drop of 5 mm, a tenth of its angle left."""
    drive = 2 * math.sqrt(2) * _D * _DC / (math.pi * _RHO)
    return drive / (0.1 * _ANGLE) / math.sqrt(5e-3 * 0.1e-3) * 1e6


CASES: tuple[Case, ...] = (
    Case(
        key="loss",
        unit="µg/(s·cm)",
        expected=lambda: 16.5,
        # Of a drop 0.3 cm in radius, over that radius: 16.61.
        measured=lambda: _figures(0.0, humidity=0.0).loss_ug_s / 0.3,
        # The paper's D and vapour are not given; its own fit to the drops is 16.1 ± 0.4.
        tolerance=0.01,
        sources=(_LOSS, _HUMIDITY),
        setting=_setting(0.0, humidity=0.0),
    ),
    Case(
        key="life",
        unit="s",
        # π·998·(3 mm)²·0.2618/(16·24e-6·0.012) = 1603 s.
        expected=lambda: math.pi * _RHO * 3e-3**2 * _ANGLE / (16 * _D * _DC),
        measured=lambda: _figures(1.0, humidity=_MARIN_HUMIDITY).dry_s,
        tolerance=1e-9,
        sources=(_LIFE, _VAPOUR),
        setting=_setting(1.0, humidity=_MARIN_HUMIDITY),
    ),
    Case(
        key="half",
        unit="",
        # [1 − 0.3^(3/4)]^(4/3) = 0.500: half of the coffee after seven tenths of the time.
        expected=lambda: (1 - 0.3**0.75) ** (4 / 3),
        measured=lambda: _figures(0.7).ring,
        tolerance=1e-9,
        sources=(_SHARE,),
        setting=_setting(0.7),
    ),
    Case(
        key="origin",
        unit="mm",
        # 3 mm · √(1 − (1 − 0.5^(3/4))^(2/3)) = 2.02 mm.
        expected=lambda: 3 * math.sqrt(1 - (1 - 0.5**0.75) ** (2 / 3)),
        measured=lambda: _figures(0.5).origin_mm,
        tolerance=1e-9,
        sources=(_ORIGIN,),
        setting=_setting(0.5),
    ),
    Case(
        key="bath",
        unit="",
        # λ = 0: [1 − √0.1]² = 0.468.
        expected=lambda: (1 - math.sqrt(0.1)) ** 2,
        measured=lambda: _figures(0.9, air="bath").ring,
        tolerance=1e-9,
        sources=(_ELEVEN, _BATH),
        derived=True,
        setting=_setting(0.9, air="bath"),
    ),
    Case(
        key="rush",
        unit="µm/s",
        expected=_rush,
        measured=lambda: _figures(0.9, radius_mm=5.0, humidity=_MARIN_HUMIDITY).speed_um_s or 0.0,
        # Marín's formula holds right at the edge; 0.1 mm off, a fiftieth of the radius, the whole one gives 1.7 % more.
        tolerance=0.02,
        sources=(_RUSH, _VAPOUR),
        setting=_setting(0.9, radius_mm=5.0, humidity=_MARIN_HUMIDITY),
    ),
)
