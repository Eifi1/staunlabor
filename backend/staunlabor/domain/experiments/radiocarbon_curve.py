"""A piece of the IntCal20 calibration curve, for the page ``carbon``: what conventional
radiocarbon age wood of a known year has, from 6400 to 4200 years before 1950 in steps
of ten years.

From P. J. Reimer and others, "The IntCal20 Northern Hemisphere Radiocarbon Age
Calibration Curve (0–55 cal kBP)", Radiocarbon 62 (2020) 725–757,
https://doi.org/10.1017/RDC.2020.41, open access under CC BY 4.0; the values are those of
the group's own file https://intcal.org/curves/intcal20.14c, every second one of its
five-year steps, nothing smoothed or filled in. The file gives each value an error of its
own, 13 to 23 years on this piece; the page's engine takes one for all.

Data only. What is done with it is :mod:`radiocarbon`'s; ages outside this piece are not
calibrated on the page.
"""

from __future__ import annotations

#: The piece's youngest year, years before 1950, and its step.
CURVE_FROM = 4200
CURVE_STEP = 10
#: The conventional radiocarbon age, years before 1950, of wood from ``CURVE_FROM`` on.
# fmt: off
CURVE_AGES = (
    3816, 3793, 3796, 3815, 3841, 3863, 3870, 3866, 3855, 3868, 3895, 3900, 3901, 3887, 3874, 3885,
    3905, 3894, 3889, 3892, 3894, 3922, 3976, 3996, 3999, 4035, 4044, 4026, 4014, 3997, 3994, 4001,
    4035, 4079, 4090, 4084, 4077, 4083, 4111, 4122, 4113, 4109, 4129, 4141, 4135, 4155, 4175, 4159,
    4135, 4134, 4155, 4167, 4171, 4183, 4196, 4176, 4139, 4114, 4113, 4127, 4146, 4162, 4182, 4220,
    4259, 4290, 4322, 4354, 4376, 4384, 4381, 4381, 4384, 4381, 4370, 4364, 4384, 4402, 4429, 4439,
    4439, 4421, 4409, 4421, 4436, 4470, 4499, 4503, 4506, 4514, 4507, 4486, 4482, 4495, 4514, 4529,
    4518, 4499, 4495, 4478, 4464, 4464, 4480, 4473, 4484, 4475, 4478, 4487, 4506, 4531, 4549, 4577,
    4629, 4690, 4706, 4691, 4701, 4705, 4685, 4670, 4672, 4660, 4639, 4628, 4653, 4684, 4694, 4723,
    4764, 4796, 4799, 4773, 4773, 4766, 4751, 4753, 4756, 4761, 4794, 4856, 4907, 4953, 4947, 4931,
    4919, 4928, 4969, 4982, 4978, 4973, 4968, 4974, 4986, 5001, 5016, 5043, 5072, 5084, 5083, 5080,
    5084, 5075, 5066, 5035, 5031, 5041, 5051, 5053, 5053, 5070, 5103, 5140, 5165, 5187, 5218, 5242,
    5239, 5218, 5200, 5228, 5276, 5307, 5319, 5326, 5326, 5307, 5310, 5319, 5303, 5278, 5270, 5296,
    5336, 5358, 5339, 5303, 5287, 5302, 5330, 5359, 5385, 5413, 5434, 5437, 5413, 5385, 5381, 5406,
    5444, 5482, 5520, 5556, 5583, 5584, 5578, 5586, 5598, 5581, 5557, 5576, 5623,
)
# fmt: on
