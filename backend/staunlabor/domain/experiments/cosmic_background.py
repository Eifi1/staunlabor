"""The oldest light (the page ``cosmicglow``): the glow of the young universe, stretched with space until it was microwaves.

**What happened.** For some 380 000 years the universe was a glowing fog: light ran from one free electron to the next. At about
3000 K electrons and nuclei joined to atoms, the fog cleared and its light went free. It comes from every direction to this day.

**The stretching** (:func:`temperature_k`). While all distances grow ``s`` times, every wavelength grows ``s`` times. Planck's
spectrum then stays Planck's, of a body ``s`` times colder: ``T = T₀·S/s``, with ``T₀ = 2.72548`` K today (Fixsen 2009) and
``S = 1089`` from the clearing to today (Wikipedia, "Cosmic microwave background"). Over a logarithmic scale of wavelengths the
hill moves and keeps its shape (:func:`hill`). In a volume that is not stretched along, the count of photons falls as ``1/s³``
(:func:`photons_cm3`), their energy as ``1/s⁴`` (:func:`energy_j_m3`).

**When** (:func:`age_yr`). A flat universe of matter, radiation (this light and three kinds of neutrinos taken as weightless)
and a cosmological constant, with the Planck collaboration's Hubble constant and share of matter (:mod:`expanding_universe`):
``t = ∫da/(a·H)`` from naught, ``H = H₀·√(Ωr/a⁴ + Ωm/a³ + ΩΛ)``. With ``a = u²`` the integrand is smooth and Simpson's rule sums it.

**What an eye would see** (:func:`figures`). The colour is the glowing body's (:mod:`blackbody_glow`). Below 798 K, where solid
bodies stop glowing visibly (Draper), the page draws the sky black. ``light`` is how strongly it is drawn: 1 at the clearing, 0
at 798 K, between them by the logarithm of the brightness, for an eye that gets used to the dark.

**What was measured** (:data:`FIRAS`). The spectrum of the satellite COBE's instrument FIRAS at 43 wavenumbers (Fixsen et al.
1996, table 4), as NASA's archive LAMBDA hands it out: a black body of 2.725 K plus the measured deviations. The absolute
temperature was found by comparison with a black body on board; these points show how little the shape departs from Planck's.

**Left out**: that the fog cleared over some time and not at one stroke; the differences of a hundred-thousandth between
directions, from which the galaxies grew; our own motion, which makes one half of the sky a thousandth warmer; the scattering
of a part of the light since the first stars; the mass of the neutrinos.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments import blackbody_glow as glow
from staunlabor.domain.experiments.expanding_universe import HUBBLE_GYR, OMEGA_M, PLANCK
from staunlabor.domain.experiments.thermal_image import (
    C1,
    C2,
    LIGHT_C,
    SIGMA,
    WIEN_X,
    peak_m,
)

#: The glow's temperature today, K (Fixsen 2009), and how many times all distances have grown since the clearing.
TODAY_K = 2.72548
TODAY = 1089.0
#: Newton's constant, m³/(kg·s²).
G = 6.6743e-11
#: Riemann's ζ(3): how many photons a black body holds (Wikipedia, "Photon gas").
ZETA_3 = 1.2020569031595942
#: The neutrinos' part of the radiation, the photons' taken as 1: ``N·(7/8)·(4/11)^(4/3)``, N = 3.046 (Wikipedia, "Cosmic
#: neutrino background").
NEUTRINOS = 3.046 * 7 / 8 * (4 / 11) ** (4 / 3)
#: From here on Wikipedia, "Microwave", counts a wave as a microwave, m.
MICROWAVE_M = 1e-3
#: Simpson's rule for the age: an even number of steps in ``u = √a``.
STEPS = 400
#: Wavenumbers beyond this ``x = hc/(λkT)`` carry no light worth a number, and ``e^x`` would overflow.
MOST_X = 700.0

#: The black body the visitor lays over the measured points, K.
LEAST_GUESS, MOST_GUESS = 2.3, 3.2

#: FIRAS (LAMBDA, firas_monopole_spec_v1.txt): waves per centimetre, brightness in MJy/sr, its uncertainty in kJy/sr.
FIRAS: tuple[tuple[float, float, float], ...] = (
    (2.27, 200.723, 14),
    (2.72, 249.508, 19),
    (3.18, 293.024, 25),
    (3.63, 327.770, 23),
    (4.08, 354.081, 22),
    (4.54, 372.079, 21),
    (4.99, 381.493, 18),
    (5.45, 383.478, 18),
    (5.90, 378.901, 16),
    (6.35, 368.833, 14),
    (6.81, 354.063, 13),
    (7.26, 336.278, 12),
    (7.71, 316.076, 11),
    (8.17, 293.924, 10),
    (8.62, 271.432, 11),
    (9.08, 248.239, 12),
    (9.53, 225.940, 14),
    (9.98, 204.327, 16),
    (10.44, 183.262, 18),
    (10.89, 163.830, 22),
    (11.34, 145.750, 22),
    (11.80, 128.835, 23),
    (12.25, 113.568, 23),
    (12.71, 99.451, 23),
    (13.16, 87.036, 22),
    (13.61, 75.876, 21),
    (14.07, 65.766, 20),
    (14.52, 57.008, 19),
    (14.97, 49.223, 19),
    (15.43, 42.267, 19),
    (15.88, 36.352, 21),
    (16.34, 31.062, 23),
    (16.79, 26.580, 26),
    (17.24, 22.644, 28),
    (17.70, 19.255, 30),
    (18.15, 16.391, 32),
    (18.61, 13.811, 33),
    (19.06, 11.716, 35),
    (19.51, 9.921, 41),
    (19.97, 8.364, 55),
    (20.42, 7.087, 88),
    (20.87, 5.801, 155),
    (21.33, 4.523, 282),
)

Era = Literal["glowing", "infrared", "microwave", "today"]


@dataclass(frozen=True)
class Look:
    """How many times all distances have grown since the fog cleared, and the black body laid over the measured points, K."""

    stretch: float = 1.0
    guess_k: float = 3.0

    def __post_init__(self) -> None:
        if not 1 <= self.stretch <= TODAY:
            raise ValueError(f"space has grown 1 to {TODAY:g} times since the light went free")
        if not LEAST_GUESS <= self.guess_k <= MOST_GUESS:
            raise ValueError(f"the black body laid over the points has {LEAST_GUESS:g} to {MOST_GUESS:g} K")


@dataclass(frozen=True)
class CosmicFigures:
    era: Era
    temperature_k: float
    #: Since the beginning, years.
    age_yr: float
    #: Where the light per wavelength is strongest, m.
    peak_m: float
    photons_cm3: float
    #: How strongly the sky is drawn for an eye, 0 to 1.
    light: float
    #: How far the measured points stand off the black body laid over them, on average, % of the highest point.
    misfit_percent: float


def temperature_k(stretch: float) -> float:
    """``T₀·S/s``: the glow's temperature when all distances had grown ``stretch`` times."""
    return TODAY_K * TODAY / stretch


def photons_cm3(t_k: float) -> float:
    """``16π·ζ(3)·(kT/hc)³``: a black body's photons in a cubic centimetre."""
    return 16 * math.pi * ZETA_3 * (t_k / C2) ** 3 * 1e-6


def energy_j_m3(t_k: float) -> float:
    """``4σT⁴/c``: the energy of a black body's light in a cubic metre."""
    return 4 * SIGMA * t_k**4 / LIGHT_C


def radiation_share() -> float:
    """``Ωr``: light and neutrinos today against ``3H₀²c²/(8πG)``, the energy that makes the universe flat."""
    h0 = PLANCK / (HUBBLE_GYR * 3.15576e16)
    return energy_j_m3(TODAY_K) * (1 + NEUTRINOS) / (3 * (h0 * LIGHT_C) ** 2 / (8 * math.pi * G))


def age_yr(stretch: float) -> float:
    """The time from the beginning until all distances had grown ``stretch`` times since the clearing, years."""
    radiation = radiation_share()
    dark = 1 - OMEGA_M - radiation
    end = math.sqrt(stretch / TODAY)
    h = end / STEPS

    def slope(u: float) -> float:
        return 2 * u**3 / math.sqrt(radiation + OMEGA_M * u**2 + dark * u**8)

    total = slope(0.0) + slope(end) + sum((4 if k % 2 else 2) * slope(k * h) for k in range(1, STEPS))
    return total * h / 3 * HUBBLE_GYR / PLANCK * 1e9


def hill(wavelength_m: float, t_k: float) -> float:
    """Planck's light per wavelength, its highest value taken as 1: it depends on ``λ·T`` alone, so stretching only moves it."""
    x = C2 / (wavelength_m * t_k)
    if x > MOST_X:
        return 0.0
    return (x / WIEN_X) ** 5 * math.expm1(WIEN_X) / math.expm1(x)


def brightness_mjy(waves_cm: float, t_k: float) -> float:
    """Planck's light per frequency at so many waves a centimetre, in the radio astronomers' MJy/sr."""
    waves_m = 100 * waves_cm
    return C1 * waves_m**3 / LIGHT_C / math.expm1(C2 * waves_m / t_k) * 1e20


def misfit_percent(guess_k: float) -> float:
    """The root of the mean square of the 43 gaps between points and black body, in per cent of the highest point."""
    gaps = [mjy - brightness_mjy(waves, guess_k) for waves, mjy, _ in FIRAS]
    return 100 * math.sqrt(sum(gap * gap for gap in gaps) / len(gaps)) / max(mjy for _, mjy, _ in FIRAS)


def _brightness_seen(t_k: float) -> float:
    """What of the light the eye's green sensitivity catches (the ``Y`` of the colour)."""
    return glow.tristimulus_of(glow.Glow(t_k))[1]


def light_drawn(t_k: float) -> float:
    """1 at the clearing, 0 at Draper's 798 K and below, by the logarithm of the brightness."""
    if t_k <= glow.DRAPER_K:
        return 0.0
    dim = _brightness_seen(glow.DRAPER_K)
    return math.log(_brightness_seen(t_k) / dim) / math.log(_brightness_seen(temperature_k(1.0)) / dim)


def era_of(stretch: float) -> Era:
    """What the page calls the light: by Draper's temperature, by the hill's place, and the end of the scale."""
    if stretch == TODAY:
        return "today"
    t_k = temperature_k(stretch)
    if t_k > glow.DRAPER_K:
        return "glowing"
    return "infrared" if peak_m(t_k) < MICROWAVE_M else "microwave"


def figures(look: Look) -> CosmicFigures:
    """The page's numbers."""
    t_k = temperature_k(look.stretch)
    return CosmicFigures(
        era=era_of(look.stretch),
        temperature_k=t_k,
        age_yr=age_yr(look.stretch),
        peak_m=peak_m(t_k),
        photons_cm3=photons_cm3(t_k),
        light=light_drawn(t_k),
        misfit_percent=misfit_percent(look.guess_k),
    )
