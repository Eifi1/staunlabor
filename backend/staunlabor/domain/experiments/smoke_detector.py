"""How a smoke alarm notices smoke (the page ``smokealarm``): one alarm feels the smoke as a loss of electric current, the
other as a flash of light, and the size of the droplets decides which of the two is the first to sound.

**The smoke** is ``N`` round droplets a cubic centimetre, all ``D`` across, of the oily liquid the measurements were made
with (DOP: 990 kg/m³, refractive index 1.487). At one mass of smoke in the air, half the size makes eight times as many.

**The current** (:func:`current_left`). Alpha particles make ``q`` pairs of ions a cubic centimetre and second. Ions meet and
cancel, ``α·n²``, or stick to a droplet. Too heavy to be pulled along, the droplet carries no current. Hosemann's theory, as
G. W. Mulholland and B. Y. H. Liu print it (*Response of Smoke Detectors to Monodisperse Aerosols*, J. Res. NBS 85, 223–238,
1980, eq. 10 and 11): ``(I₀ − I)/I₀ = z/2 + 1 − √((z/2)² + 1)``, ``z = N·D/η``, ``η = 3·√(α·q)/C``. It is the root of the balance
``q = α·n² + (C/3)·N·D·n`` with the current taken as proportional to ``n``; that way of writing it is ours. They name no
value of ``η``. **50 per cm² is chosen**: with it the alarm at a drop of 23 % sounds in the reference smoke below.

**The light** (:func:`scattered`). A beam of 0.94 µm, an eye 21° off its line (their detector S-2). What a ball sends there is
Mie's sum (:func:`mie`); far below the wavelength it is Rayleigh's, with ``D⁶``. The index is real, so the coefficients
are ``A²/(A² + B²)`` and ``A·B/(A² + B²)`` and no complex number is needed.

**When they sound.** The light alarm where its eye gets as much as from the reference smoke: droplets of 0.3 µm that dim a
beam by an optical density of 0.029 a metre (2 % a foot), the smoke for which the paper marks its detectors' alarm voltages. **That
its droplets are 0.3 µm is chosen**: at about that size the paper found the two kinds equally strong. The current alarm
sounds at a drop of the current the reader sets.

**What it leaves out.** Real smoke: droplets of many sizes at once, soot in flakes that swallows light instead of
scattering it, droplets that meet and grow. How smoke finds its way into the housing, the reference chamber, the noise. The
eye's opening: it sees one angle only. The measured light detectors answered with the fourth to fifth power of the size
below 0.5 µm, less steeply than this model.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The droplets: density, kg/m³, and refractive index.
DENSITY = 990.0
INDEX = 1.487
#: The light alarm's beam, µm, and how far off its line the eye looks, degrees.
BEAM_UM = 0.94
EYE_DEG = 21.0
#: Green light, µm, for what a person or a light beam across the room loses.
SIGHT_UM = 0.55
#: η: the ion chamber's constant, per cm² (chosen).
CHAMBER_CM2 = 50.0
#: The reference smoke: the droplets' size, µm (chosen), and its optical density, per metre.
ALARM_UM = 0.3
ALARM_OD_M = 0.029
SIZE_UM = (0.05, 1.3)
MASS_MG_M3 = (0.1, 1000.0)
DROP_PCT = (5.0, 50.0)
#: How often the search for the size of a draw halves the slider's track.
HALVINGS = 50


@dataclass(frozen=True)
class Smoke:
    #: D: across a droplet.
    size_um: float = 0.2
    #: The droplets in the air, by mass.
    mass_mg_m3: float = 0.1
    #: How far the current must fall for the ion alarm to sound.
    drop_pct: float = 23.0

    def __post_init__(self) -> None:
        if not SIZE_UM[0] <= self.size_um <= SIZE_UM[1]:
            raise ValueError("the droplets are 0.05 to 1.3 µm across")
        if not MASS_MG_M3[0] <= self.mass_mg_m3 <= MASS_MG_M3[1]:
            raise ValueError("the smoke is 0.1 to 1000 mg/m³")
        if not DROP_PCT[0] <= self.drop_pct <= DROP_PCT[1]:
            raise ValueError("the current falls by 5 to 50 %")


def mie(x: float, index: float, mu: float) -> tuple[float, float]:
    """A ball of ``x = πD/λ`` and a real ``index``: ``(|S₁|² + |S₂|²)/2`` at the angle whose cosine is ``mu``, and ``Q_ext``."""
    terms = int(x + 4 * x ** (1 / 3) + 2) + 1
    inside = index * x
    # D_n, the inside's logarithmic derivative, downwards from well above the last term.
    slopes = [0.0] * (terms + 17)
    for n in range(terms + 16, 0, -1):
        slopes[n - 1] = n / inside - 1 / (slopes[n] + n / inside)
    psi_was, psi = math.cos(x), math.sin(x)
    chi_was, chi = -math.sin(x), math.cos(x)
    pi_was, pi_n = 0.0, 1.0
    s1 = [0.0, 0.0]
    s2 = [0.0, 0.0]
    taken = 0.0
    for n in range(1, terms + 1):
        psi_was, psi = psi, (2 * n - 1) / x * psi - psi_was
        chi_was, chi = chi, (2 * n - 1) / x * chi - chi_was
        tau = n * mu * pi_n - (n + 1) * pi_was
        weight = (2 * n + 1) / (n * (n + 1))
        for slope, for_1, for_2 in ((slopes[n] / index, pi_n, tau), (slopes[n] * index, tau, pi_n)):
            near = (slope + n / x) * psi - psi_was
            far = (slope + n / x) * chi - chi_was
            size = near * near + far * far
            real, imaginary = near * near / size, near * far / size
            s1[0] += weight * real * for_1
            s1[1] += weight * imaginary * for_1
            s2[0] += weight * real * for_2
            s2[1] += weight * imaginary * for_2
            taken += (2 * n + 1) * real
        pi_was, pi_n = pi_n, ((2 * n + 1) * mu * pi_n - (n + 1) * pi_was) / n
    return (s1[0] ** 2 + s1[1] ** 2 + s2[0] ** 2 + s2[1] ** 2) / 2, 2 / x**2 * taken


def scattered(size_um: float) -> float:
    """What one droplet sends to the eye, in the units of :func:`mie`."""
    return mie(math.pi * size_um / BEAM_UM, INDEX, math.cos(math.radians(EYE_DEG)))[0]


def shadow_cm2(size_um: float) -> float:
    """What one droplet takes out of a beam of green light, as an area."""
    return mie(math.pi * size_um / SIGHT_UM, INDEX, 1.0)[1] * math.pi * (size_um * 1e-4) ** 2 / 4


def droplet_mg(size_um: float) -> float:
    return DENSITY * 1e6 * math.pi / 6 * (size_um * 1e-6) ** 3


def current_left(per_cm3: float, size_um: float) -> float:
    """``I/I₀``: the share of the clean air's current that ``per_cm3`` droplets leave."""
    half = per_cm3 * size_um * 1e-4 / CHAMBER_CM2 / 2
    return 1 / (math.sqrt(half * half + 1) + half)


def ion_alarm_mg(size_um: float, drop_pct: float) -> float:
    """The mass of smoke, mg/m³, at which the current has fallen by ``drop_pct``."""
    left = 1 - drop_pct / 100
    per_cm3 = CHAMBER_CM2 * (1 / left - left) / (size_um * 1e-4)
    return per_cm3 * 1e6 * droplet_mg(size_um)


def light_alarm_mg(size_um: float) -> float:
    """The mass of smoke, mg/m³, that sends the eye as much light as the reference smoke does."""
    reference_cm3 = ALARM_OD_M * math.log(10) / 100 / shadow_cm2(ALARM_UM)
    return reference_cm3 * scattered(ALARM_UM) / scattered(size_um) * 1e6 * droplet_mg(size_um)


def even_um(drop_pct: float) -> float:
    """The size at which both alarms sound at the same mass of smoke: below it the ion alarm is first."""
    low, high = SIZE_UM
    for _ in range(HALVINGS):
        middle = math.sqrt(low * high)
        first = ion_alarm_mg(middle, drop_pct) < light_alarm_mg(middle)
        low, high = (middle, high) if first else (low, middle)
    return low


@dataclass(frozen=True)
class SmokeFigures:
    #: N: the droplets in a cubic centimetre.
    per_cm3: float
    #: I/I₀.
    current_left: float
    #: The light in the eye over what it sounds at.
    light_share: float
    ion_sounds: bool
    light_sounds: bool
    #: The masses of smoke at which each sounds, mg/m³.
    ion_alarm_mg: float
    light_alarm_mg: float
    #: The size at which it is a draw.
    even_um: float
    #: What a beam of green light loses on a metre, as a share.
    lost_1m: float


def figures(smoke: Smoke) -> SmokeFigures:
    """The page's numbers for ``smoke``."""
    size, mass = smoke.size_um, smoke.mass_mg_m3
    per_cm3 = mass / droplet_mg(size) / 1e6
    ion, light = ion_alarm_mg(size, smoke.drop_pct), light_alarm_mg(size)
    return SmokeFigures(
        per_cm3=per_cm3,
        current_left=current_left(per_cm3, size),
        light_share=mass / light,
        ion_sounds=mass >= ion,
        light_sounds=mass >= light,
        ion_alarm_mg=ion,
        light_alarm_mg=light,
        even_um=even_um(smoke.drop_pct),
        lost_1m=1 - math.exp(-per_cm3 * shadow_cm2(size) * 100),
    )
