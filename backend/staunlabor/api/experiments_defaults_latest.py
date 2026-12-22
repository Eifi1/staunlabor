"""The latest series' entries of ``/experiments/defaults``: from the fourteenth on.

Begun on 2026-12-22, when ``experiments_defaults_later`` (the eighth to the
thirteenth) stood near the size limit of 600 code lines: the same catalogue, one
entry per exhibit, built once at import, merged into ``DEFAULTS`` in
``experiments_defaults``. A new exhibit adds its entry here, not there.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.experiments import (
    binary_adder,
    caffeine_kinetics,
    eratosthenes,
    exoplanet_transit,
    eye_accommodation,
    genetic_drift,
    glacier_flow,
    isostasy,
    key_exchange,
    logistic_growth,
    oxygen_binding,
    page_rank,
    perceptron,
    phyllotaxis,
    radiocarbon,
    shallow_water_wave,
    sleep_two_process,
    stellar_parallax,
    travelling_salesman,
    turing_machine,
)
from staunlabor.domain.schemas.experiments import (
    AdderIn,
    CarbonIn,
    DoseIn,
    DriftIn,
    EratosthenesIn,
    EyeIn,
    GlacierIn,
    IcebergIn,
    KeysIn,
    OxygenIn,
    ParallaxIn,
    PerceptronIn,
    SalesmanIn,
    SleepIn,
    SunflowerIn,
    SurferIn,
    TransitIn,
    TsunamiIn,
    TuringIn,
    YeastIn,
)

LATEST_DEFAULTS: dict[str, object] = {
    "keys": KeysIn(
        **asdict(key_exchange.Exchange()),
        bits=key_exchange.EXHIBIT_BITS,
        seed=key_exchange.EXHIBIT_SEED,
    ),
    "eratosthenes": EratosthenesIn.model_validate(asdict(eratosthenes.Trial())),
    "sleep": SleepIn.model_validate(asdict(sleep_two_process.Sleeper())),
    "yeast": YeastIn.model_validate(asdict(logistic_growth.Flask())),
    "glacier": GlacierIn.model_validate(asdict(glacier_flow.Glacier())),
    "carbon": CarbonIn(
        age=radiocarbon.ICEMAN_AGE,
        error=radiocarbon.ICEMAN_ERROR,
        grams=radiocarbon.START_SAMPLE.grams,
        seed=radiocarbon.START_SEED,
    ),
    "iceberg": IcebergIn.model_validate(
        {
            "berg": asdict(isostasy.ICEBERG),
            "mountain": asdict(isostasy.Block()),
            "sheet": asdict(isostasy.Sheet()),
        }
    ),
    "tsunami": TsunamiIn.model_validate(asdict(shallow_water_wave.Tsunami())),
    "parallax": ParallaxIn(star="cygni", error_mas=stellar_parallax.INSTRUMENTS["bessel"]),
    "surfer": SurferIn(network="eleven", farm=0, d=page_rank.USUAL_D, seed=page_rank.EXHIBIT_SEED),
    "drift": DriftIn(**asdict(genetic_drift.Population()), seed=genetic_drift.EXHIBIT_SEED),
    "salesman": SalesmanIn(board="swiss", n=travelling_salesman.EXHIBIT_PINS, seed=travelling_salesman.EXHIBIT_SEED),
    "sunflower": SunflowerIn.model_validate(asdict(phyllotaxis.Head())),
    "perceptron": PerceptronIn(
        board="rule",
        n=perceptron.EXHIBIT_DOTS,
        gap=perceptron.EXHIBIT_GAP,
        seed=perceptron.EXHIBIT_SEED,
        step=perceptron.EXHIBIT_STEP,
    ),
    "oxygen": OxygenIn.model_validate(asdict(oxygen_binding.Blood())),
    "dose": DoseIn.model_validate(asdict(caffeine_kinetics.Day())),
    "adder": AdderIn(
        **asdict(binary_adder.Switches()),
        width=binary_adder.EXHIBIT_WIDTH,
        seed=binary_adder.EXHIBIT_SEED,
    ),
    "turing": TuringIn.model_validate(asdict(turing_machine.Machine())),
    "eye": EyeIn.model_validate(asdict(eye_accommodation.Eye())),
    "transit": TransitIn(world="osiris", noise_ppm=exoplanet_transit.INSTRUMENTS["camera"]),
}
