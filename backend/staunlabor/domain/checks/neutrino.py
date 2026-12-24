"""The particle that goes through the earth, checked: the sun's crowd reckoned from its light against the 65 thousand
million a second; the mean cross-section of boron's neutrinos against Bahcall and others' table; the hits in the whole
inner tank of Super-Kamiokande, none changing kind, against the collaboration's own simulation; the hits above 3.49 MeV
against those the collaboration measured, its 23 energy steps added up (derived); the flux those hits stand for against
its measured one; and the lead that lets half of the common neutrinos through, by hand (derived).

All papers were read as arXiv preprints. The cross-section table is from a text layer that has lost its Greek letters; the
columns were read against its own equation (5). Freedman's paper of 1974 was not read: the nucleus's formula is
Wikipedia's. How the survival of 0.340 was measured does not depend on Super-Kamiokande, so ``alike`` compares two
experiments through the page's cross-sections.

The page draws the browser port (``simulate/neutrino.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import neutrino_detector as engine

_SK4 = (
    "K. Abe and others (Super-Kamiokande), “Solar neutrino measurements using the full data period of "
    "Super-Kamiokande-IV”, Phys. Rev. D 109, 092001 (2024), arXiv:2312.12907"
)
_URL_SK4 = "https://arxiv.org/abs/2312.12907"
_BAHCALL = (
    "J. N. Bahcall, M. Kamionkowski, A. Sirlin, “Solar neutrinos: Radiative corrections in neutrino-electron scattering "
    "experiments”, Phys. Rev. D 51, 6146 (1995), arXiv:astro-ph/9502003"
)
_URL_BAHCALL = "https://arxiv.org/abs/astro-ph/9502003"

_CROWD = Source(
    cite="Wikipedia, “Neutrino”, §Solar",
    url="https://en.wikipedia.org/wiki/Neutrino",
    quote="Each second, about 65 billion (6.5×10¹⁰) solar neutrinos pass through every square centimeter on the part of "
    "the Earth orthogonal to the direction of the Sun.",
)
_CHAIN = Source(
    cite="Wikipedia, “Proton–proton chain”, §The p–p I branch",
    url="https://en.wikipedia.org/wiki/Proton%E2%80%93proton_chain",
    quote="The complete chain releases a net energy of 26.732 MeV but 2.2% of this energy (0.59 MeV) is lost to the "
    "neutrinos that are produced.",
)
_TARGET = Source(
    cite=f"{_BAHCALL}, table VIII",
    url=_URL_BAHCALL,
    quote="Total neutrino-electron scattering cross sections. … the neutrino cross sections … are given in units of "
    "10⁻⁴⁶ cm². [⁸B, electron neutrinos:] 594",
)
_TANK = Source(
    cite=f"{_SK4}, section II",
    url=_URL_SK4,
    quote="The expected ⁸B and hep solar neutrino event rates in the whole SK ID volume (32.5 kt) without neutrino "
    "oscillation are 294.7 events/day and 0.6375 events/day, respectively. Flux values used in this calculation are "
    "based on the neutral current results from SNO [42] for ⁸B solar neutrino ((5.25 ± 0.20) × 10⁶ cm⁻² s⁻¹)",
)
_TABLE = Source(
    cite=f"{_SK4}, table IX",
    url=_URL_SK4,
    quote="The observed and expected event rates in each energy bin at 1 AU. The unit of the rates is event/kton/year. … "
    "A correction is applied for the signal efficiency shown in Fig. 28. [3.49–3.99 MeV (kin), all:] 94.1",
)
_ALIKE = Source(
    cite=f"{_SK4}, abstract",
    url=_URL_SK4,
    quote="The flux combined with all SK phases up to SK-IV is (2.336 ± 0.011 (stat.) ± 0.043 (syst.)) × 10⁶ cm⁻² s⁻¹.",
)
_SNO = Source(
    cite="B. Aharmim and others (SNO), “Electron energy spectra, fluxes, and day-night asymmetries of ⁸B solar neutrinos "
    "from the 391-day salt phase SNO data set”, Phys. Rev. C 72, 055502 (2005), arXiv:nucl-ex/0502021",
    url="https://arxiv.org/abs/nucl-ex/0502021",
    quote="φCC/φNC = 0.340 ± 0.023 (stat) +0.029 −0.031 (syst) … SNO's φCC/φNC ratio, a direct measure of the νe survival "
    "probability",
)
_NUCLEUS = Source(
    cite="Wikipedia, “Coherent elastic neutrino–nucleus scattering”, §Reaction",
    url="https://en.wikipedia.org/wiki/Coherent_elastic_neutrino-nucleus_scattering",
    quote="dσ/dT = (G_F² M/2π) · (Q_W²/4) F²(Q) (2 − MT/E_ν²) … Q_W = Q_p Z + Q_n N = N − Z(1 − 4 sin² θ_W) … "
    "T_max ∼ 2E_ν²/M.",
)
_ELECTRONS = Source(
    cite=f"{_BAHCALL}, table VIII",
    url=_URL_BAHCALL,
    quote="[pp, highest energy 0.420 MeV, electron neutrinos, in units of 10⁻⁴⁶ cm²:] 11.6",
)
_FOLKLORE = Source(
    cite="HyperPhysics, “Neutrino Cross Section”",
    url="https://hyperphysics.gsu.edu/hbase/Particles/neutrino3.html",
    quote="A fairly common qualitative statement in physics texts is that the mean free path of a neutrino is about a "
    "light-year of lead.",
)

#: Table IX's observed rates, all day, hits per kiloton and year in 23 steps from 3.49 to 19.49 MeV.
_SEEN = (94.1, 82.6, 80.5, 69.7, 61.4, 54.4, 48.3, 41.1, 35.3, 28.7, 23.2, 18.4, 14.3, 11.3, 8.60, 6.17, 4.76, 3.13)
_SEEN += (2.07, 1.39, 1.54, 0.57, 0.18)
_MEASURED = engine.Setup(least_mev=3.49)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {"water_t": 22_500.0, "least_mev": 3.5, "change": "measured"}
    out.update(values)
    return out


def _half_by_hand() -> float:
    """The common neutrinos' half in lead, light-years: the source's ``dσ/dT`` integrated over ``T`` gives
    ``G²Q²E²/4π``; ``E²`` averaged over ``E²·W·p`` up to 0.420 MeV in 1000 steps; Bahcall's 11.6·10⁻⁴⁶ cm² for each of
    lead's 82 electrons."""
    rest, most = 0.511, 0.420
    norm = square = 0.0
    for i in range(1, 1000):
        e = most * i / 1000
        w = most - e + rest
        weight = e * e * w * math.sqrt(w * w - rest * rest)
        norm += weight
        square += weight * e * e
    charge = 125.2 - 82 * (1 - 4 * 0.2312)
    nucleus = (1.16638e-11 * 1.97327e-11 * charge) ** 2 / (4 * math.pi) * square / norm
    atoms = 11.34 / 207.2 * 6.02214e23
    return math.log(2) / (atoms * (nucleus + 82 * 11.6e-46)) / 9.4607e17


CASES: tuple[Case, ...] = (
    Case(
        key="crowd",
        unit="1/(cm²·s)",
        expected=lambda: 6.5e10,
        measured=engine.sun_flux,
        # Two digits in the source.
        tolerance=0.008,
        sources=(_CROWD, _CHAIN),
        setting=_setting(),
    ),
    Case(
        key="target",
        unit="cm²",
        expected=lambda: 594e-46,
        measured=lambda: engine.mean_electron_cm2("electron", 0.0),
        # The page leaves out the radiative corrections, which the source puts at about 2 %.
        tolerance=0.03,
        sources=(_TARGET,),
        setting=_setting(least_mev=0.0),
    ),
    Case(
        key="tank",
        unit="1/d",
        expected=lambda: 294.7,
        measured=lambda: engine.figures(engine.Setup(32_500.0, 0.0, "none")).per_day,
        # The same corrections again, and a later spectrum of boron's.
        tolerance=0.03,
        sources=(_TANK,),
        setting=_setting(water_t=32_500.0, least_mev=0.0, change="none"),
    ),
    Case(
        key="seen",
        unit="1/d",
        # 691.7 hits per kiloton and year, for 22.5 kilotons and a day.
        expected=lambda: sum(_SEEN) * 22.5 / 365.25,
        measured=lambda: engine.figures(_MEASURED).per_day,
        # Boron's flux is known to 4 %, the share that stays to a tenth.
        tolerance=0.1,
        sources=(_TABLE,),
        derived=True,
        setting=_setting(least_mev=3.49),
    ),
    Case(
        key="alike",
        unit="1/(cm²·s)",
        expected=lambda: 2.336e6,
        measured=lambda: engine.figures(_MEASURED).alike_flux,
        tolerance=0.1,
        sources=(_ALIKE, _SNO),
        setting=_setting(least_mev=3.49),
    ),
    Case(
        key="lead",
        unit="ly",
        expected=_half_by_hand,
        measured=lambda: engine.wall().common_half_ly,
        # Bahcall's 11.6 against the page's 11.55, on the electrons' fiftieth of the hits.
        tolerance=0.001,
        sources=(_NUCLEUS, _ELECTRONS, _FOLKLORE),
        derived=True,
        setting=_setting(),
    ),
)
