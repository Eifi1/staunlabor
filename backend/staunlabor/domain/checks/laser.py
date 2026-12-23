"""Light that makes light, checked: what a mirror asks of the atoms, the steady state
worked by hand, the excited atoms held at the threshold, the box of dice against the
equations, and beside the box a lamp's and a helium-neon laser's photons in one mode.

The box's own numbers (a call in a hundred, three round trips a lifetime, 120 atoms) are
the page's, so what follows from them is marked derived: the sources give the rules, not
the values. The published rules are Saldutti, Yu and Mørk's equations, with the lower
level taken as empty as in a four-level laser. The dice are the page's own time loop, run
from the page's seed; the expected values are the sources' formulas worked by hand here,
never the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import laser_threshold as engine

_THRESHOLD = Source(
    cite="Wikipedia, “Lasing threshold”, §Theory",
    url="https://en.wikipedia.org/wiki/Lasing_threshold",
    quote="The lasing threshold is reached when the optical gain of the laser medium is exactly balanced by the sum "
    "of all the losses experienced by light in one round trip of the laser's optical cavity. This can be expressed, "
    "assuming steady-state operation, as R_1 R_2\\exp(2g_\\text{threshold}\\,l) \\exp(-2\\alpha l) = 1.",
)
_RATES = Source(
    cite="M. Saldutti, Y. Yu, J. Mørk, “The threshold of semiconductor nanolasers” (2023), section III, eq. 5",
    url="https://arxiv.org/abs/2305.15888",
    quote="dn_e/dt = I/q (1 − n_e/n_0) − γ_r(2n_e − n_0)n_p − (γ_r + γ_bg)n_e, dn_p/dt = γ_r(2n_e − n_0)n_p + "
    "γ_r n_e − γ_c n_p … The net stimulated emission rate … is the difference between the stimulated emission rate, "
    "γ_r n_e n_p, and the stimulated absorption rate, γ_r(n_0 − n_e)n_p. The spontaneous emission rate into the "
    "lasing mode, γ_r n_e, coincides with the stimulated emission rate with one photon in the mode, as following from "
    "Einstein’s relation",
)
_EMPTY = Source(
    cite="Wikipedia, “Population inversion”, §In four-level laser",
    url="https://en.wikipedia.org/wiki/Population_inversion",
    quote="In a four-level system, any atom in level 2 (the lower laser level) is also quickly de-excited, leading to "
    "a negligible population in that state (N2 ≈ 0).",
)
_CLAMPED = Source(
    cite="M. Saldutti, Y. Yu, J. Mørk, “The threshold of semiconductor nanolasers” (2023), section IV, at eq. 8",
    url="https://arxiv.org/abs/2305.15888",
    quote="Classically, the lasing threshold is reached when the net stimulated emission, γ_r(2n_e − n_0)n_p, "
    "balances the optical loss, γ_c n_p. … In the presence of lasing, the number of carriers is clamped at n_eth.",
)
_PINNED = Source(
    cite="R. Paschotta, RP Photonics Encyclopedia, “Gain Clamping”",
    url="https://www.rp-photonics.com/gain_clamping.html",
    quote="The gain is then clamped exactly to the value of the optical resonator losses; any increase of gain would "
    "lead to an exponentially rising laser power, which is obviously not consistent with steady-state conditions.",
)
_MODE = Source(
    cite="Wikipedia, “Planck's law”, §Photon gas",
    url="https://en.wikipedia.org/wiki/Planck%27s_law",
    quote="The number r can be interpreted as the number of photons in the mode. … \\left\\langle E\\right\\rangle="
    "-\\frac{d\\log\\left(Z\\right)}{d\\beta}= \\frac{\\varepsilon}{2} + "
    "\\frac{\\varepsilon}{e^{\\beta\\varepsilon}-1}.",
)
_TUBE = Source(
    cite="Wikipedia, “Helium–neon laser”, §Construction and operation",
    url="https://en.wikipedia.org/wiki/Helium%E2%80%93neon_laser",
    quote="one having very high (typically 99.9%) reflectance, and the output coupler mirror allowing approximately 1% "
    "transmission. … Commercial He-Ne lasers are relatively small devices compared to other gas lasers, having cavity "
    "lengths usually ranging from 15 to 50 cm (but sometimes up to about 1 meter to achieve the highest powers), and "
    "optical output power levels ranging from 0.5 to 50 mW.",
)

#: The page's numbers, written out again by hand: a call in a hundred, three round trips
#: a lifetime (so six own flashes of a hundred along the axis), 120 atoms.
_Q, _TRIPS, _B, _M = 0.01, 3, 0.06, 120
_H, _C, _K = 6.62607015e-34, 299_792_458.0, 1.380649e-23

#: The lifetimes the check's dice are counted over, enough for the tolerance.
_COUNTED = 30


def _setting(pump: float, mirror: float) -> dict[str, float | str]:
    return {"pump": pump, "mirror": mirror}


def _by_hand(pump: float, mirror: float) -> float:
    """The photons at which both equations stand still: the light's asks for
    ``N = k·n/(b·(n + 1))`` atoms, the atoms' leaves ``p·M/(1 + p + b·n)``; halved in
    on until the two agree."""
    k = _TRIPS * math.log(1 / mirror)
    low, high = 0.0, 1e6
    for _ in range(200):
        n = (low + high) / 2
        if k * n / (_B * (n + 1)) < pump * _M / (1 + pump + _B * n):
            low = n
        else:
            high = n
    return (low + high) / 2


CASES: tuple[Case, ...] = (
    Case(
        key="mirror",
        unit="",
        expected=lambda: math.log(2) / (2 * _Q),
        measured=lambda: engine.figures(engine.Laser(0.4, 0.5)).threshold_atoms,
        tolerance=1e-9,
        sources=(_THRESHOLD,),
        derived=True,
        setting=_setting(0.4, 0.5),
    ),
    Case(
        key="balance",
        unit="",
        expected=lambda: _by_hand(1.0, 0.5),
        measured=lambda: engine.figures(engine.Laser(1.0, 0.5)).photons,
        tolerance=1e-9,
        sources=(_RATES, _EMPTY),
        derived=True,
        setting=_setting(1.0, 0.5),
    ),
    Case(
        key="clamped",
        unit="",
        expected=lambda: math.log(1 / 0.8) / (2 * _Q),
        measured=lambda: engine.figures(engine.Laser(1.5, 0.8)).excited,
        # The atoms' own flashes into the beam leave them a little under the limit.
        tolerance=1e-2,
        sources=(_CLAMPED, _PINNED),
        setting=_setting(1.5, 0.8),
    ),
    Case(
        key="dice",
        unit="",
        expected=lambda: _TRIPS * math.log(2) * _by_hand(1.0, 0.5),
        measured=lambda: engine.average(engine.Laser(1.0, 0.5), engine.EXHIBIT_SEED, _COUNTED).beam,
        tolerance=0.1,
        sources=(_RATES, _EMPTY),
        derived=True,
        setting=_setting(1.0, 0.5),
    ),
    Case(
        key="lamp",
        unit="",
        expected=lambda: 1 / (math.exp(_H * _C / (632.8e-9 * _K * 2800)) - 1),
        measured=lambda: engine.lamp_photons(engine.LAMP_K, engine.RED_NM),
        tolerance=1e-9,
        sources=(_MODE,),
        setting={},
    ),
    Case(
        key="tube",
        unit="",
        # A photon meets the 99 % mirror every 0.6 m and stays a hundred round trips.
        expected=lambda: 1e-3 * 100 * 0.6 / _C / (_H * _C / 632.8e-9),
        measured=lambda: engine.tube_photons(engine.TUBE_MW, engine.TUBE_M, engine.TUBE_MIRROR, engine.RED_NM),
        # Lost evenly, 1 % a trip is ln(1/0.99), half a hundredth more.
        tolerance=1e-2,
        sources=(_TUBE,),
        derived=True,
        setting={},
    ),
)
