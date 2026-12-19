"""The bell under the glass, checked: a tenth of the air costs 20 dB, the two
couplings by the air's impedance (derived, from the UCLA lecture
demonstration's account and Wikipedia's sound power); Hauksbee's bell heard
30 yards off at one atmosphere and 90 at three, against the page's bell at a
third of the air; the glass alone in full air, against the limp mass law of
Tiwari's lecture; the molecules' mean free path in full air, against
Wikipedia's table; the air's own loss over the jar's 10 cm where it stops
being a continuum, against ISO 9613-1's classical term at Fischer and
Marques' rarefaction parameter of 10; and the soft pad's floor, against the
isolation formula of German Wikipedia.

The task's references were written from memory. Boyle's *New Experiments*
(1660) was read in its second edition (1662) at the Internet Archive:
experiment XXVII has the watch on a pack-thread falling silent and, unlooked
for, the bell on a bent stick against the glass hardly changing. Hauksbee's
two papers of 1705 were read from the Philosophical Transactions' scan at the
Internet Archive. Lindsay's "Transmission of Sound through Air at Low
Pressure" (Am. J. Phys. 16, 371, 1948) and the Physics Teacher's notes on the
demonstration (Han 2003; Gavenda, Brody and Swartz 2003) could not be read:
the publisher's site answered with a challenge. No source read states the
level's 20 dB for each tenfold drop as such, so that case is derived and says
its step.

There is no time loop: the page draws the browser port (``simulate/vacuum.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bell_vacuum as engine

_URL_UCLA = "https://demoweb.physics.ucla.edu/node/57"
_URL_NPTEL = "https://archive.nptel.ac.in/content/storage2/courses/112104176/pdf/35.pdf"
_URL_ISO = "https://cdn.standards.iteh.ai/samples/17426/3a2d69b767024b74805b83b063a91445/ISO-9613-1-1993.pdf"
_CITE_NPTEL = (
    "N. Tiwari, Sound Propagation through Media, Lecture 35, “Transmission Through Three Media” (NPTEL, IIT Kanpur)"
)

_UCLA = Source(
    cite="UCLA Physics & Astronomy, Lecture Demonstration Manual, 2.C.10.40 “Bell in Vacuum”",
    url=_URL_UCLA,
    quote="So why does the sound diminish as the air is pumped out? It is a problem of the impedance match between "
    "the air and the bell and the air and the glass. The impedance of the air is proportional to the square root of "
    "the product of the pressure and density. Pumping out the air reduces the impedance of the air by a factor of "
    "10,000 and the vibrations of the bell are not coupled to the air. If there was sound in the remaining air, it "
    "would not couple to the glass but instead be reflected at the interface.",
)
_SPEED = Source(
    cite="Wikipedia, “Speed of sound”, §Dependence on the properties of the medium",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="At a constant temperature, the gas pressure has no effect on the speed of sound, since the density will "
    "increase, and since pressure and density (also proportional to pressure) have equal but opposite effects on the "
    "speed of sound, and the two contributions cancel out exactly.",
)
_POWER = Source(
    cite="Wikipedia, “Sound power”, §Mathematical definition",
    url="https://en.wikipedia.org/wiki/Sound_power",
    quote="In a medium, the sound power is given by P = A p²/(ρc) cos θ, where A is the area of the surface; ρ is the "
    "mass density; c is the sound velocity; θ is the angle between the direction of propagation of the sound and the "
    "normal to the surface; p is the sound pressure.",
)
_IMPEDANCE = Source(
    cite="Wikipedia, “Acoustic impedance”, §Characteristic specific acoustic impedance",
    url="https://en.wikipedia.org/wiki/Acoustic_impedance",
    quote="The absolute value of this specific acoustic impedance is often called characteristic specific acoustic "
    "impedance and denoted z0: z0 = ρc.",
)
_THREE_MEDIA = Source(
    cite=f"{_CITE_NPTEL}, eqs. 35.6, 35.7",
    url=_URL_NPTEL,
    quote="T = 4r13 / ((r13 + 1)² [1 − (r23² − 1)(r12² − 1)/(r13 + 1)² (sin k2l)²]) where: r13 = (ρ3c3)/(ρ1c1) "
    "r23 = (ρ3c3)/(ρ2c2) r12 = (ρ2c2)/(ρ1c1)",
)
_MASS_LAW = Source(
    cite=f"{_CITE_NPTEL}, “Special Case 2: Thin Intervening Medium”, eq. 35.9",
    url=_URL_NPTEL,
    quote="T = [1 / (1 + (Mω/2ρ1c1)²)] where M = ρ2l … = 10 log10 [1 + (Mω/2ρ1c1)²] … Equation 35.9 is known as the "
    "Limp Mass Law.",
)
_HAUKSBEE_FIELD = Source(
    cite="F. Hauksbee, “An Account of an Experiment … upon the Propagation of Sound in Condensed Air. Together with a "
    "Repetition of the same in the open Field”, Phil. Trans. 24 (1705), 1902–1904, doi:10.1098/rstl.1704.0067, p. 1904 "
    "(the scan at the Internet Archive, ſ read as s)",
    url="https://archive.org/details/philtrans01933762",
    quote="Upon shaking the Bell before any Air was intruded, it was but just audible at 30 yards distance. Upon the "
    "Injection of one Atmosphere (begging leave as before to call it so) it became then as audible at 60 yards, as it "
    "was before at 30. A second being intruded, the Bell upon shaking might then be heard at 90 yards distance.",
)
_HAUKSBEE_GLASS = Source(
    cite="F. Hauksbee, “An Experiment made at a Meeting of the Royal Society, touching the Diminution of Sound in Air "
    "rarefy'd”, Phil. Trans. 24 (1705), 1904, doi:10.1098/rstl.1704.0068 (the scan at the Internet Archive, ſ read as s)",
    url="https://archive.org/details/philtrans05390538",
    quote="A Bell being included under a Receiver, which being shaken to make the Clapper strike, it was very "
    "observable that the Interposition of the Glass betwixt the Bell and the Ear, was a great obstruction to its "
    "Sound, notwithstanding it was audible at some good distance from it",
)
_DISTANCE = Source(
    cite="Wikipedia, “Sound pressure”, §Inverse-proportional law",
    url="https://en.wikipedia.org/wiki/Sound_pressure",
    quote="the sound pressure of a spherical sound wave decreases as 1/r from the centre of the sphere (and not as "
    "1/r², like the sound intensity): p(r) ∝ 1/r.",
)
_DENSITY = Source(
    cite="Wikipedia, “Density of air”, §Dry air",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="At 20 °C and 101.325 kPa, dry air has a density of 1.2041 kg/m3.",
)
_SPEED_20 = Source(
    cite="Wikipedia, “Speed of sound”, §Practical formula for dry air",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="T20 is 293.15 K (= 20 °C = 68 °F), giving a value of 343.2 m/s",
)
_GLASS = Source(
    cite="Wikipedia, “Soda–lime glass”, §Typical compositions and properties (container glass)",
    url="https://en.wikipedia.org/wiki/Soda%E2%80%93lime_glass",
    quote="Density at 20 °C (68 °F), g/cm3 | 2.52 | 2.53",
)
_FREE_PATH = Source(
    cite="Wikipedia, “Mean free path”, §Mean free path in kinetic theory (the table of air at room temperature)",
    url="https://en.wikipedia.org/wiki/Mean_free_path",
    quote="Ambient pressure | 1013 | 759.8 | 2.7 × 10^19 | 2.7 × 10^25 | 64 – 68 nm",
)
_FREE_PATH_MU = Source(
    cite="Wikipedia, “Mean free path”, §Mean free path in kinetic theory",
    url="https://en.wikipedia.org/wiki/Mean_free_path",
    quote="This expression can be put into the following convenient form ℓ = (μ/p) √(π R_specific T / 2), with "
    "R_specific = kB/m being the specific gas constant, equal to 287 J/(kg.K) for air.",
)
_VISCOSITY = Source(
    cite="Wikipedia, “Viscosity”, §Air",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote="η_air = 2.791 × 10^−7 × T^0.7355 which is accurate in the range −20 °C to 400 °C. For this formula to be "
    "valid, the temperature must be given in kelvins; η_air then corresponds to the viscosity in Pa·s.",
)
_ISO = Source(
    cite="ISO 9613-1:1993, 6.2 “Formulae”, eq. (5), and 7.1 (the publisher's sample)",
    url=_URL_ISO,
    quote="α = 8,686f² ([1,84 × 10^−11 (pa/pr)^−1 (T/T0)^1/2] + (T/T0)^−5/2 × {…}) … In equations (3) to (5), "
    "pr = 101,325 kPa and T0 = 293,15 K. … frequency-to-pressure ratio: 4 × 10^−4 Hz/Pa to 10 Hz/Pa",
)
_RAREFACTION = Source(
    cite="S. Fischer, W. Marques Jr., “Sound Absorption and Dispersion in Dilute Polyatomic Gases: A Generalized "
    "Kinetic Approach”, arXiv:1304.2480 (2013), §4",
    url="https://arxiv.org/abs/1304.2480",
    quote="where R = p0 /µ0 ω is the rarefaction parameter … In the transition region (1 < R < 10) we note that the "
    "kinetic theory proposed in this paper yields better results than the usual macroscopic approach. Whereas the "
    "latter predicts a value for the attenuation factor which is about 23% greater than the experimental value",
)
_ISOLATION = Source(
    cite="Wikipedia (de), “Schwingungsisolierung”, §Vergrößerungsfunktion",
    url="https://de.wikipedia.org/wiki/Schwingungsisolierung",
    quote="Die Vergrößerungsfunktion α4 (Fußpunkt- bzw. Weganregung), die der Schwingungsisolation für einen "
    "Einmassenschwinger mit einem Freiheitsgrad zugrunde liegt, lässt sich wie folgt berechnen: α4 = √((1 + 4·D²·η²) / "
    "((1 − η²)² + 4·D²·η²)) mit der Dämpfung D dem Frequenzverhältnis η zwischen Anregungs- und Eigenfrequenz.",
)
_PADS = Source(
    cite="Wikipedia, “Vibration isolation”, §Comparison of passive isolators",
    url="https://en.wikipedia.org/wiki/Vibration_isolation",
    quote="Elastomer or cork pads | Large high-load applications where isolation of medium to high frequency noise "
    "and vibration is required | 3 – 40 Hz, depending on size of pad and load",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_FULL_PA = 101_325.0
_RHO_20 = 1.2041
_C_20 = 343.2
_GLASS_G_CM3 = 2.52
_YARD_M = 0.9144
#: The page's bell (assumed): its ring, 10 cm from 6 mm of glass, on a pad of 25 Hz, D = 0.1.
_BELL_HZ = 2000.0
_GAP_M = 0.10
_GLASS_THICK_M = 0.006
_PAD_HZ = 25.0
_PAD_D = 0.1


def _rarefied_pa() -> float:
    """Where Fischer and Marques' ``R = p/(μ·ω)`` is 10 for the bell's ring,
    the air's viscosity at 20 °C by Wikipedia's formula."""
    mu = 2.791e-7 * 293.15**0.7355
    return 10 * mu * 2 * math.pi * _BELL_HZ


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the jar's air and the bell's mount."""
    out: dict[str, float | str] = {"pressure_pa": _FULL_PA, "mount": "foam"}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="twenty_db",
        unit="dB",
        # A tenth of the air, a tenth of the impedance: the bell's share 10·lg(0.1), the glass's again: −20 dB.
        expected=lambda: 2 * 10 * math.log10(0.1),
        measured=lambda: engine.figures(engine.BellJar(pressure_pa=_FULL_PA / 10)).air_db,
        # The glass's own impedance and the air's loss over 10 cm move it by 0.0005 dB.
        tolerance=1e-3,
        sources=(_UCLA, _SPEED, _POWER, _IMPEDANCE, _THREE_MEDIA),
        derived=True,
        setting=_setting(pressure_pa=_FULL_PA / 10),
    ),
    Case(
        key="hauksbee",
        unit="m",
        # His 30 yards at one atmosphere and 90 at three: a third of the air, a third as far, 10 yards = 9.144 m.
        expected=lambda: 30 * _YARD_M * 30 / 90,
        measured=lambda: engine.figures(engine.BellJar(pressure_pa=_FULL_PA / 3)).heard_m,
        # His distances in steps of 30 yards: half a step at 90 yards.
        tolerance=15 / 90,
        sources=(_HAUKSBEE_FIELD, _DISTANCE),
        setting=_setting(pressure_pa=_FULL_PA / 3),
    ),
    Case(
        key="glass",
        unit="dB",
        # 2520 kg/m³ · 6 mm = 15.12 kg/m², ω = 2π · 2000 Hz, ρc = 1.2041 · 343.2: 10·lg(1 + 229.9²) = 47.23 dB.
        expected=lambda: (
            10
            * math.log10(
                1 + (2 * math.pi * _BELL_HZ * _GLASS_G_CM3 * 1000 * _GLASS_THICK_M / (2 * _RHO_20 * _C_20)) ** 2
            )
        ),
        measured=lambda: engine.figures(engine.BellJar()).glass_loss_db,
        # The sources' rounded density and speed of sound: a ten-thousandth of the impedance.
        tolerance=1e-4,
        sources=(_MASS_LAW, _HAUKSBEE_GLASS, _DENSITY, _SPEED_20, _GLASS),
        setting=_setting(),
    ),
    Case(
        key="free_path",
        unit="m",
        # The table's 64 to 68 nm in air at ambient pressure: its middle, 66 nm.
        expected=lambda: 66e-9,
        measured=lambda: engine.figures(engine.BellJar()).free_path_m,
        # The table's range: 2 nm either way.
        tolerance=2 / 66,
        sources=(_FREE_PATH, _FREE_PATH_MU, _VISCOSITY),
        setting=_setting(),
    ),
    Case(
        key="transition",
        unit="dB",
        # At R = 10, 2.288 Pa: α = 1.84·10⁻¹¹ · (101325/2.288) · 2000² = 3.26 Np/m; over 10 cm, 8.686 · 0.326 = 2.83 dB.
        expected=lambda: 8.686 * 1.84e-11 * (_FULL_PA / _rarefied_pa()) * _BELL_HZ**2 * _GAP_M,
        measured=lambda: engine.figures(engine.BellJar(pressure_pa=_rarefied_pa())).absorption_db,
        # The standard's 8.686 against the engine's 20/ln 10 = 8.68589: 1.3·10⁻⁵.
        tolerance=2e-5,
        sources=(_ISO, _RAREFACTION, _VISCOSITY),
        setting=_setting(pressure_pa=_rarefied_pa()),
    ),
    Case(
        key="pad",
        unit="dB",
        # η = 2000/25 = 80, D = 0.1: α₄ = √(257/(6399² + 256)) = 0.002505, 20·lg α₄ = −52.02 dB.
        expected=lambda: (
            20
            * math.log10(
                math.sqrt(
                    (1 + 4 * _PAD_D**2 * (_BELL_HZ / _PAD_HZ) ** 2)
                    / ((1 - (_BELL_HZ / _PAD_HZ) ** 2) ** 2 + 4 * _PAD_D**2 * (_BELL_HZ / _PAD_HZ) ** 2)
                )
            )
        ),
        measured=lambda: engine.figures(engine.BellJar(pressure_pa=1.0)).level_db,
        # At 1 Pa the air's path is 54 dB under the pad's; and the floor is the pad's against the full air with it.
        tolerance=1e-5,
        sources=(_ISOLATION, _PADS),
        setting=_setting(pressure_pa=1.0),
    ),
)
