# Advanced Validation Summary

> All results are synthetic or model-internal software checks. No empirical calibration, empirical posterior, or real-world causal effect is claimed.

## Beta inverse CDF

- CDF(0.5; 2,5) = 0.890625
- Quantile(0.5; 2,5) = 0.264450
- Round-trip abs error = 2.87e-13
- Sample mean = 0.2849 (theory 0.2857)
- Sample variance = 0.02557 (theory 0.02551)

## Gaussian copula

- Target correlation = 0.80; empirical correlation = 0.8078 (n=5000)

## Sobol

### Ishigami (N=4096)

| Parameter | S1 estimate | S1 analytic | ST estimate | ST analytic |
| --- | ---: | ---: | ---: | ---: |
| x1 | 0.3270 | 0.3139 | 0.5679 | 0.5576 |
| x2 | 0.4778 | 0.4424 | 0.4445 | 0.4424 |
| x3 | -0.0242 | 0 | 0.2552 | 0.2437 |

Max |S1 error| = 0.0354; convergence heuristic = false.

### Linear f=x1+2x2 (N=8192)

| Parameter | S1 | ST |
| --- | ---: | ---: |
| x1 | 0.1849 | 0.2017 |
| x2 | 0.8339 | 0.8138 |

Analytic S1/ST shares: 0.2 / 0.8.

## MCMC synthetic diagnostic

| Parameter | Mean | SD | R-hat | ESS |
| --- | ---: | ---: | ---: | ---: |
| x | 0.004 | 1.041 | 1.005 | 882 |
| y | 0.003 | 0.955 | 1.001 | 1027 |

Target: standard normal; means near 0, SD near 1. Synthetic only.

## Calibration synthetic recovery

| Parameter | Best value |
| --- | ---: |
| a | 1.9917 |
| b | 1.0252 |

Loss 0.000020; evaluations 250/400.

Target: synthetic linear model with a=2, b=1. Not empirical calibration.
