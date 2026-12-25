"""Green below, red above, checked: the wait of the green state against the 0.7 seconds the U.S. National Park Service's
article gives, that of the red one against NIST's rates (derived: one over their sum); after what time a hit takes the energy
from the green state at 100 km and from the red one at 250 km, worked by hand from the Standard Atmosphere's rows and the
published coefficients (derived: number times coefficient, added); the Standard's temperature at 200 km, printed in its Table I;
and the ion pairs all the electrons' energy makes, against 35 eV for each.

The numbers of the Standard Atmosphere were read from the scan at NASA's report server. Fang et al. (2010), whose profile the
engine uses, stands behind a challenge and was not read; its 35 eV is quoted from S. Bender et al. (2021).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import aurora_colours as engine

_URL_NPS = "https://www.nps.gov/articles/-articles-aps-v8-i1-c9.htm"
_URL_USSA = "https://ntrs.nasa.gov/api/citations/19770009539/downloads/19770009539.pdf"
_URL_GLOW = "https://github.com/NCAR/GLOW/blob/master/gchem.f90"

_NPS_GREEN = Source(
    cite="D. Lummerzheim, “The Colors of the Aurora”, U.S. National Park Service",
    url=_URL_NPS,
    quote="Atomic oxygen is one notable exception, and the excited state that causes the most common auroral emission, the "
    "green line, has a lifetime of 0.7 seconds.",
)
_NPS_RED = Source(
    cite="D. Lummerzheim, “The Colors of the Aurora”, U.S. National Park Service",
    url=_URL_NPS,
    quote="The oxygen atom has an excited state for this red line emission with a mean lifetime of 100 seconds, and only at "
    "very high altitudes are collisions infrequent enough to allow this radiation to be emitted",
)
_NIST = Source(
    cite="NIST Atomic Spectra Database, lines of O I between 295 and 640 nm: wavelength in air (Ritz), Aki, accuracy, levels, "
    "type",
    url="https://physics.nist.gov/PhysRefData/ASD/lines_form.html",
    quote="630.0304 nm, 5.63e-03 s⁻¹, B+, 3P 2 – 1D 2, M1; 630.0304 nm, 2.11e-05 s⁻¹, C+, E2; 636.3776 nm, 1.82e-03 s⁻¹, B+, "
    "3P 1 – 1D 2, M1; 636.3776 nm, 3.39e-06 s⁻¹, C+, E2; 639.1733 nm, 8.60e-07 s⁻¹, B+, 3P 0 – 1D 2, E2",
)
_ROW_100 = Source(
    cite="U.S. Standard Atmosphere, 1976 (NOAA, NASA, USAF), Table VIII, Atmospheric Composition Number Density, p. 210",
    url=_URL_USSA,
    quote="Z 100000 m: N₂ 9.210+18, O 4.298+17, O₂ 2.151+18 m⁻³",
)
_ROW_250 = Source(
    cite="U.S. Standard Atmosphere, 1976 (NOAA, NASA, USAF), Table VIII, Atmospheric Composition Number Density, p. 212",
    url=_URL_USSA,
    quote="Z 250000 m: N₂ 4.826+14, O 1.388+15, O₂ 2.482+13 m⁻³",
)
_WARM_LOW = Source(
    cite="U.S. Standard Atmosphere, 1976, equation (27), p. 11",
    url=_URL_USSA,
    quote="T = Tc + A·[1 − ((Z − Z8)/a)²]^(1/2) where Tc = 263.1905 K, A = −76.3232 K, a = −19.9429 km, and Z is limited to "
    "values from 91 to 110 km.",
)
_WARM_HIGH = Source(
    cite="U.S. Standard Atmosphere, 1976, equation (31), p. 11",
    url=_URL_USSA,
    quote="T = T∞ − (T∞ − T10)·exp(−λξ) … where λ = LK,9/(T∞ − T10) = 0.01875, and ξ = ξ(Z) = (Z − Z10)·(r0 + Z10)/(r0 + Z). "
    "In the above expressions, T∞ equals the defined value 1000 K.",
)
_ROW_T = Source(
    cite="U.S. Standard Atmosphere, 1976, Table I, Geometric Altitude, Metric Units, p. 69",
    url=_URL_USSA,
    quote="Z 200000 m, H 193899 m: T 854.56 K",
)
_GLOW = Source(
    cite="S. C. Solomon, GLOW model, gchem.f90, the rate coefficients (cm³/s)",
    url=_URL_GLOW,
    quote="k11 O(1S) + O Slanger & Black, 1981 … k36 O(1S) + O2 Slanger et al, 1972; fr. Bates, 1978 … KZ(11,I) = 2.0E-14 … "
    "KZ(36,I) = 4.0E-12 * EXP(-865./ZTN(I))",
)
_CHIANG = Source(
    cite="C.-Y. Chiang, S. W.-Y. Tam, T.-F. Chang, “Variations of the 630.0 nm airglow emission with meridional neutral wind "
    "and neutral temperature around midnight”, Annales Geophysicae 36, 1471 (2018), Table 1",
    url="https://doi.org/10.5194/angeo-36-1471-2018",
    quote="O(1D) + N2 → O + N2: k1 = 2 × 10−11 exp(107.8/Tn); O(1D) + O2 → O + O2: k2 = 2.9 × 10−11 exp(67.5/Tn); "
    "O(1D) + O → O + O: k3 = (3.73 + 1.1965 × 10−1 Tn^0.5 − 6.5898 × 10−4 Tn) × 10−12",
)
_PAIR = Source(
    cite="S. Bender, P. J. Espy, L. J. Paxton, “Validation of SSUSI-derived auroral electron densities: Comparisons to EISCAT "
    "data” (2021), §3.1",
    url="https://arxiv.org/abs/2103.08254",
    quote="We use the “standard” 35 eV per electron–ion pair (Porter et al., 1976; Roble and Ridley, 1987; Fang et al., 2008, "
    "2010) for the early MLT",
)


def _warm(z_km: float) -> float:
    """The source's (31), with its Earth radius of 6356.766 km."""
    xi = (z_km - 120) * (6356.766 + 120) / (6356.766 + z_km)
    return 1000 - (1000 - 360) * math.exp(-0.01875 * xi)


def _green_hit_100() -> float:
    """O 4.298·10¹¹ and O₂ 2.151·10¹² in a cm³ at 195.08 K: 0.008596 + 0.102096 a second."""
    temp = 263.1905 - 76.3232 * math.sqrt(1 - ((100 - 91) / -19.9429) ** 2)
    return 1 / (4.298e11 * 2.0e-14 + 2.151e12 * 4.0e-12 * math.exp(-865 / temp))


def _red_hit_250() -> float:
    """N₂ 4.826·10⁸, O₂ 2.482·10⁷ and O 1.388·10⁹ in a cm³ at 941.33 K."""
    temp = _warm(250)
    by_n2 = 4.826e8 * 2e-11 * math.exp(107.8 / temp)
    by_o2 = 2.482e7 * 2.9e-11 * math.exp(67.5 / temp)
    by_o = 1.388e9 * (3.73 + 1.1965e-1 * temp**0.5 - 6.5898e-4 * temp) * 1e-12
    return 1 / (by_n2 + by_o2 + by_o)


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {"beam": "both", "fast_kev": 5.0, "height_km": 110.0, "off_s": 0.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="green_wait",
        unit="s",
        expected=lambda: 0.7,
        measured=lambda: 1 / engine.GREEN_RATE,
        # The source has one digit: 0.7 stands for anything from 0.65 to 0.75, 7.1 % either way.
        tolerance=0.072,
        sources=(_NPS_GREEN,),
        setting=_setting(height_km=400.0),
    ),
    Case(
        key="red_wait",
        unit="s",
        # 1/(0.00563 + 0.0000211 + 0.00182 + 0.00000339 + 0.00000086) = 133.77 s.
        expected=lambda: 1 / (5.63e-3 + 2.11e-5 + 1.82e-3 + 3.39e-6 + 8.60e-7),
        measured=lambda: 1 / engine.RED_RATE,
        # The same sum by another hand.
        tolerance=1e-12,
        sources=(_NIST, _NPS_RED),
        derived=True,
        setting=_setting(height_km=400.0),
    ),
    Case(
        key="green_hit",
        unit="s",
        expected=_green_hit_100,
        measured=lambda: engine.figures(engine.Sky(height_km=100.0)).wait.green_hit_s,
        # A row of the table, the same product by another hand.
        tolerance=1e-9,
        sources=(_ROW_100, _GLOW, _WARM_LOW),
        derived=True,
        setting=_setting(height_km=100.0),
    ),
    Case(
        key="red_hit",
        unit="s",
        expected=_red_hit_250,
        measured=lambda: engine.figures(engine.Sky(height_km=250.0)).wait.red_hit_s,
        tolerance=1e-9,
        sources=(_ROW_250, _CHIANG, _WARM_HIGH),
        derived=True,
        setting=_setting(height_km=250.0),
    ),
    Case(
        key="warm",
        unit="K",
        expected=lambda: 854.56,
        measured=lambda: engine.figures(engine.Sky(height_km=200.0)).temp_k,
        # The table has two decimals: 0.005 K in 854.56.
        tolerance=6e-6,
        sources=(_ROW_T, _WARM_HIGH),
        setting=_setting(height_km=200.0),
    ),
    Case(
        key="pairs",
        unit="",
        # 1000 eV / 35 eV = 28.57.
        expected=lambda: 1000 / 35,
        measured=lambda: engine.figures(engine.Sky(beam="fast")).pairs,
        # The profile is a fit, summed kilometre by kilometre: it gives the energy back to half a percent.
        tolerance=0.01,
        sources=(_PAIR,),
        setting=_setting(beam="fast"),
    ),
)
