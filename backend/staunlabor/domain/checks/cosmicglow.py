"""The oldest light, checked: the photons in a cubic centimetre and the age when the fog cleared against Wikipedia, the
temperature of the spectrum FIRAS measured against Fixsen's of 2009, a gas cloud that felt the warmer glow of its time
(Srianand et al. 2008), the age at which water would just have frozen against Loeb's of 2013, and the end of the visible glow
against Wikipedia's "Chronology of the universe".

The papers were read in their abstracts, which have the figures. There is no time loop: the page draws the browser port
(``simulate/cosmicglow.ts``), held to this engine by ``simulate/cases``. The expected values are the sources' own.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cosmic_background as engine

_WIKI = "https://en.wikipedia.org/wiki/Cosmic_microwave_background"

_TODAY = Source(
    cite="D. J. Fixsen, “The Temperature of the Cosmic Microwave Background”, The Astrophysical Journal 707, 916 (2009), "
    "abstract",
    url="https://arxiv.org/abs/0911.1955",
    quote="The determination from the measurements from the literature is cosmic microwave background temperature of "
    "2.72548 +/- 0.00057 K.",
)
_PHOTONS = Source(
    cite="Wikipedia, “Cosmic microwave background”",
    url=_WIKI,
    quote="The energy density of the CMB is 0.260 eV/cm3 (4.17×10−14 J/m3), about 411 photons/cm3. … their "
    "instrument having an excess 4.2K antenna temperature which they could not account for.",
)
_FOUND = Source(
    cite="Wikipedia, “Discovery of cosmic microwave background radiation”",
    url="https://en.wikipedia.org/wiki/Discovery_of_cosmic_microwave_background_radiation",
    quote="In 1964, American physicist Arno Allan Penzias and radio-astronomer Robert Woodrow Wilson discovered the cosmic "
    "microwave background (CMB), estimating its temperature as 3.5 K, as they experimented with the Holmdel Horn Antenna. … "
    "In 1978, Penzias and Wilson were awarded the Nobel Prize for Physics for their joint measurement.",
)
_SNOW = Source(
    cite="Wikipedia, “Noise (video)”, after NASA",
    url="https://en.wikipedia.org/wiki/Noise_(video)",
    quote="NASA describes, “Turn your television to an 'in between' channel, and part of the static you will see is the "
    "afterglow of the big bang.”",
)
_CLEARING = Source(
    cite="Wikipedia, “Cosmic microwave background”, on the time of last scattering",
    url=_WIKI,
    quote="When this occurred some 380,000 years after the Big Bang, the temperature of the universe was about 3,000 K. … "
    "Since decoupling, the color temperature of the background radiation has dropped by an average factor of 1,089 due to "
    "the expansion of the universe.",
)
_MODEL = Source(
    cite="Planck Collaboration, “Planck 2018 results. VI. Cosmological parameters”, abstract",
    url="https://arxiv.org/abs/1807.06209",
    quote="Hubble constant H_0 = (67.4±0.5)km/s/Mpc; matter density parameter Ω_m = 0.315±0.007",
)
_FIRAS = Source(
    cite="NASA, LAMBDA, “COBE/FIRAS CMB monopole spectrum” (Table 4 of Fixsen et al. 1996, ApJ 473, 576)",
    url="https://lambda.gsfc.nasa.gov/data/cobe/firas/monopole_spec/firas_monopole_spec_v1.txt",
    quote="FIRAS monopole spectrum computed as the sum of a 2.725 K BB spectrum and the residual in column 3, units = MJy/sr",
)
_CLOUD = Source(
    cite="R. Srianand et al., “First detection of CO in a high-redshift DLA”, Astronomy & Astrophysics 482, L39 (2008), abstract",
    url="https://arxiv.org/abs/0804.0116",
    quote="We present the first detection of carbon monoxide (CO) in a damped Lyman-alpha system (DLA) at z_abs =2.41837 … "
    "From the CO excitation temperatures, we derive T_CMBR = 9.15 ± 0.72 K, while 9.315 ± 0.007 K is expected from the hot "
    "big-bang theory.",
)
_WATER = Source(
    cite="A. Loeb, “The Habitable Epoch of the Early Universe”, International Journal of Astrobiology 13, 337 (2014), abstract",
    url="https://arxiv.org/abs/1312.0613",
    quote="In the redshift range 100<(1+z)<137, the cosmic microwave background (CMB) had a temperature of 273-373K (0-100 "
    "degrees Celsius) … when the Universe was merely 10-17 million years old.",
)
_DARK = Source(
    cite="Wikipedia, “Chronology of the universe”, on the dark ages (the article itself marks the 3 million years as "
    "unsourced)",
    url="https://en.wikipedia.org/wiki/Chronology_of_the_universe",
    quote="within 3 million years,[citation needed] the CMB photons had redshifted out of visible light to infrared; from that "
    "time until the first stars, there were no visible light photons.",
)
_DRAPER = Source(
    cite="Wikipedia, “Draper point”",
    url="https://en.wikipedia.org/wiki/Draper_point",
    quote="the Draper point is the approximate temperature above which almost all solid materials visibly glow as a result of "
    "black-body radiation. It was established at 977 °F (525 °C; 798 K) by John William Draper in 1847.",
)

#: When all distances had grown so often: at the cloud (1 + z = 3.41837), at 273 K and at Draper's 798 K.
_AT_CLOUD = engine.TODAY / 3.41837
_AT_FROST = engine.TODAY * engine.TODAY_K / 273.0
_AT_DARK = engine.TODAY * engine.TODAY_K / 798.0


def _fitted_k() -> float:
    """The black body nearest to FIRAS's points, each weighted by its uncertainty: the least sum of squares between 2.3 and
    3.2 K, closed in on by thirds."""

    def off(t_k: float) -> float:
        return sum(
            ((mjy - engine.brightness_mjy(waves, t_k)) / (sigma / 1000)) ** 2 for waves, mjy, sigma in engine.FIRAS
        )

    low, high = engine.LEAST_GUESS, engine.MOST_GUESS
    for _ in range(60):
        third = (high - low) / 3
        if off(low + third) < off(high - third):
            high -= third
        else:
            low += third
    return (low + high) / 2


def _age(stretch: float) -> float:
    return engine.figures(engine.Look(stretch)).age_yr


CASES: tuple[Case, ...] = (
    Case(
        key="photons",
        unit="1/cm³",
        expected=lambda: 411.0,
        measured=lambda: engine.figures(engine.Look(engine.TODAY)).photons_cm3,
        # The source's last digit.
        tolerance=0.5 / 411,
        sources=(_PHOTONS, _TODAY, _FOUND),
        setting={"stretch": engine.TODAY},
    ),
    Case(
        key="clearing",
        unit="a",
        expected=lambda: 380_000.0,
        measured=lambda: engine.figures(engine.Look(1.0)).age_yr,
        # "Some 380,000 years".
        tolerance=0.03,
        sources=(_CLEARING, _MODEL),
        setting={"stretch": 1.0},
    ),
    Case(
        key="spectrum",
        unit="K",
        expected=lambda: 2.72548,
        measured=_fitted_k,
        # The source's own ± 0.00057 K.
        tolerance=0.00057 / 2.72548,
        sources=(_TODAY, _FIRAS),
        setting={"guess": 2.725},
    ),
    Case(
        key="cloud",
        unit="K",
        expected=lambda: 9.15,
        measured=lambda: engine.figures(engine.Look(_AT_CLOUD)).temperature_k,
        # The source's own ± 0.72 K.
        tolerance=0.72 / 9.15,
        sources=(_CLOUD,),
        setting={"stretch": _AT_CLOUD},
    ),
    Case(
        key="water",
        unit="a",
        expected=lambda: 17e6,
        measured=lambda: _age(_AT_FROST),
        # The source's last digit.
        tolerance=0.5 / 17,
        sources=(_WATER, _MODEL),
        setting={"stretch": _AT_FROST},
    ),
    Case(
        key="dark",
        unit="a",
        expected=lambda: 3e6,
        measured=lambda: _age(_AT_DARK),
        # The source gives one digit, and no temperature at which it calls the light invisible.
        tolerance=0.5 / 3,
        sources=(_DARK, _DRAPER, _SNOW),
        setting={"stretch": _AT_DARK},
    ),
)
