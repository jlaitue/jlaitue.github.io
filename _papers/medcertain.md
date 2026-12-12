---
title: "Data-Driven Priors for Uncertainty-Aware Risk Prediction of Clinical Deterioration using Multimodal Data"
short_title: "MedCertAIn"
venue: "Transactions on Machine Learning Research (TMLR), 2026"
venue_short: "TMLR 2026"
date: 2026-09-01
description: "MedCertAIn: data-driven priors that teach multimodal clinical models to know when they don't know."
header:
  image: "papers/medcertain/fig2.jpg"

authors:
  - name: "L. Julián Lechuga López"
    url: "/"
    affil: "1,2"
    me: true
  - name: "Tim G. J. Rudner"
    url: "https://timrudner.com/"
    affil: "3"
  - name: "Farah E. Shamout"
    url: "https://nyuad.nyu.edu/en/academics/divisions/engineering/faculty/farah-emad-shamout.html"
    affil: "2"
affiliations:
  - "New York University"
  - "New York University Abu Dhabi"
  - "University of Toronto"

links:
  - label: "Paper"
    url: "https://arxiv.org/abs/2603.08459"
    icon: "ai ai-arxiv"
  - label: "OpenReview"
    url: "https://openreview.net/forum?id=L6PmexvcFY"
    icon: "fas fa-comments"
  - label: "Code"
    url: "https://github.com/jlaitue/medcertain"
    icon: "fab fa-github"

tldr: >-
  Clinical models should know when they don't know. **MedCertAIn** builds a *data-driven prior* from
  inputs where a multimodal model *ought* to be uncertain (corrupted inputs and pairs where the chest X-ray and the
  EHR "disagree"), then trains a Bayesian neural network to respect it. The result is a model that is about as
  accurate as strong baselines, but **far better at ranking which predictions to defer to a clinician**.

teaser:
  image: "/images/papers/medcertain/fig1.png"
  alt: "Patient data flows into an uncertainty-aware model; confident predictions are automated while uncertain ones are referred to a medical expert."
  caption: "**Uncertainty-aware clinical decision-making.** Multimodal patient data are processed by an uncertainty-aware model that outputs a prediction *and* an uncertainty estimate. Confident predictions can be accepted, while uncertain cases are deferred for expert review."

highlights:
  - value: "0.857"
    label: "selective AUROC<br>(MedFuse: 0.659)"
  - value: "+67.8%"
    label: "selective AUPRC vs. a BNN with an uninformative prior"
  - value: "6,215"
    label: "paired ICU stays with EHR + chest X-ray (MIMIC-IV / MIMIC-CXR)"
  - value: "0 labels"
    label: "needed to build the prior: context selection is fully label-free"

bibtex: |
  @article{lechugalopez2026datadriven,
    title   = {Data-Driven Priors for Uncertainty-Aware Risk Prediction of Clinical Deterioration using Multimodal Data},
    author  = {Lechuga L{\'o}pez, L. Juli{\'a}n and Rudner, Tim G. J. and Shamout, Farah E.},
    journal = {Transactions on Machine Learning Research},
    issn    = {2835-8856},
    year    = {2026},
    url     = {https://openreview.net/forum?id=L6PmexvcFY}
  }
---

## Why uncertainty matters at the bedside

Machine learning models for the ICU are usually judged by a single number such as AUROC. But in a high-stakes setting the more useful question is often different: **for *which* patients should we trust the model, and for which should a clinician take a closer look?**

Answering that requires models that can say *"I'm not sure"*. In practice, standard deep networks are notoriously overconfident, and the problem gets harder in **multimodal** settings, where a model must reconcile heterogeneous signals such as irregular vital-sign time series and chest X-rays. Most work on uncertainty quantification in healthcare has also focused on single-modality imaging problems.

We study this in the context of **in-hospital mortality prediction** from the first 48 hours of an ICU stay, used here as an indicator of patient deterioration.

## The idea: tell the model where it *should* be uncertain

Bayesian neural networks (BNNs) give us a principled handle on uncertainty, but their behavior depends heavily on the **prior** over parameters, and the default isotropic Gaussian prior says nothing about the data. Our approach, **MedCertAIn**, replaces it with a *data-driven prior*: a prior that favors parameters which produce **high predictive uncertainty on a set of "context" inputs** that we expect to be hard.

{% include figure.html src="/images/papers/medcertain/fig2.jpg" num="1" wide=true title="The MedCertAIn framework." caption="**(a)** We build paired EHR + chest X-ray samples and generate a high-uncertainty *context set* in two label-free ways: modality-specific corruptions, and pairs whose modalities are most dissimilar in a self-supervised (ConVIRT) latent space. These define the data-driven prior used to fine-tune a Bayesian multimodal model. **(b)** Predictions are ranked by entropy and evaluated on the retained subsets as more and more uncertain cases are sent for expert review." %}

Concretely, the variational objective gets one extra term on top of the usual evidence lower bound:

$$
\mathcal{F}(q_\Theta) =
\underbrace{\mathbb{E}_{q_\Theta}\big[\log p(y_\mathcal{D} \mid x_\mathcal{D}, \Theta)\big]}_{\text{fit the data}}
\;-\; \underbrace{\mathrm{KL}\big(q_\Theta \,\|\, p_\Theta\big)}_{\text{stay close to the prior}}
\;-\; \underbrace{\mathbb{E}_{q_\Theta}\Big[\mathbb{E}_{p_{X_c}}\big[c(X_c, \mathbf{0}, \Theta)\big]\Big]}_{\text{be uncertain on context points}}
$$

The third term penalizes parameters that make *confident* predictions on context inputs $$X_c$$. Because MedCertAIn only changes the **training objective**, it can be dropped into an existing fusion architecture without touching its design. Here we use [MedFuse](https://proceedings.mlr.press/v182/hayat22a.html): an LSTM for the EHR time series, a ResNet-34 for the chest X-ray, and a fused classifier.

## Where should a model be unsure? Two label-free answers

The key design question is which inputs go into the context set. We want them to represent regions of input space that are *a priori* uncertain, and we want to find them **without expert labels**.

**1. Corrupted inputs.** We induce controlled distribution shift by perturbing each modality: dropping the start of the time series, adding Gaussian noise, or reversing time for the EHR, and seven image perturbations for chest X-rays (crops, flips, blur, solarize, invert, color jitter).

**2. Cross-modal disagreement.** If a patient's X-ray and EHR "tell different stories", a model should be less sure. We embed each modality with a self-supervised ConVIRT model, compute the cosine similarity $$\alpha_i$$ between the two embeddings of each pair, and keep the pairs in the left tail of the distribution:

$$
\mathcal{C}_1 = \{\, i : \alpha_i < \bar{\alpha} - v\,\sigma_\alpha \,\}, \qquad v \in [1, 2]
$$

A second variant also folds in how far each modality's embedding is from its own modality mean (intra-modal similarity). The final context set combines the corrupted examples with the low-similarity pairs.

## Measuring reliability with selective prediction

For each test patient, we draw Monte Carlo samples from the variational posterior and score uncertainty with the entropy of the predictive distribution:

$$
\mathcal{H}\big(p(y \mid x)\big) = -\sum_{c \in \{0,1\}} p(y = c \mid x)\,\log p(y = c \mid x)
$$

We then **reject the most uncertain predictions** at rates from 0% to 99% and recompute AUROC/AUPRC on what remains. Averaging over rejection rates gives **selective AUROC** and **selective AUPRC**. A model with good uncertainty should get *better* as it defers more of its uncertain cases.

## Results: similar accuracy, much better deferral

On 48-hour in-hospital mortality, standard metrics barely separate the methods (AUROC between 0.819 and 0.822 for all baselines). Selective prediction tells a very different story.

<div class="table-wrap">
<table class="results">
  <thead>
    <tr><th>Model</th><th>AUROC</th><th>AUPRC</th><th>Selective AUROC</th><th>Selective AUPRC</th></tr>
  </thead>
  <tbody>
    <tr><td>MedFuse (deterministic)</td><td>0.819</td><td>0.466</td><td>0.659</td><td>0.203</td></tr>
    <tr><td>Temperature scaling</td><td>0.820</td><td>0.470</td><td>0.657</td><td>0.206</td></tr>
    <tr><td>Deep ensemble</td><td>0.819</td><td>0.469</td><td>0.657</td><td>0.208</td></tr>
    <tr><td>MC Dropout</td><td>0.822</td><td>0.480</td><td>0.681</td><td>0.233</td></tr>
    <tr><td>BNN, uninformative prior</td><td>0.820</td><td>0.485</td><td>0.711</td><td>0.357</td></tr>
    <tr class="results__ours"><td><strong>MedCertAIn (ours)</strong></td><td><strong>0.835</strong></td><td><strong>0.498</strong></td><td><strong>0.857</strong></td><td><strong>0.599</strong></td></tr>
  </tbody>
  <tfoot>
    <tr><td>Improvement vs. MedFuse</td><td>+2.0%</td><td>+6.9%</td><td>+30.0%</td><td>+195.1%</td></tr>
    <tr><td>Improvement vs. uninformative prior</td><td>+1.8%</td><td>+2.7%</td><td>+20.5%</td><td>+67.8%</td></tr>
  </tfoot>
</table>
</div>
<p class="table-caption">48-hour in-hospital mortality prediction, mean over five seeds. Standard errors are in the paper.</p>

The comparison with the **uninformative-prior BNN** is the important one: the architecture and inference are the same and only the prior differs. The gains therefore don't come simply from "being Bayesian". They come from **telling the model where to be uncertain**.

{% include figure.html src="/images/papers/medcertain/fig3.jpg" num="2" wide=true title="Strong predictive performance and reliable selective prediction." caption="**(a)** ROC and PR curves are nearly indistinguishable across methods. **(b)** As more cases are referred to an expert, MedFuse and the uninformative-prior BNN *degrade*, while MedCertAIn keeps improving, consistently across seeds (shaded). **(c)** Calibration and relative improvement over MedFuse." %}

## Which prior works best?

We ablated the context set. Every data-driven prior beats the uninformative one on selective metrics. Corruptions alone are already strong, and **combining corruptions with cross-modal similarity works best**.

<div class="table-wrap">
<table class="results">
  <thead>
    <tr><th>Context set for the prior</th><th>AUROC</th><th>AUPRC</th><th>Sel. AUROC</th><th>Sel. AUPRC</th></tr>
  </thead>
  <tbody>
    <tr><td>Uninformative prior</td><td>0.820</td><td>0.485</td><td>0.711</td><td>0.357</td></tr>
    <tr><td>Random corruptions</td><td>0.832</td><td>0.494</td><td>0.841</td><td>0.579</td></tr>
    <tr><td>Inter-modal similarity</td><td>0.821</td><td>0.470</td><td>0.749</td><td>0.423</td></tr>
    <tr><td>Inter- + intra-modal similarity</td><td>0.821</td><td>0.470</td><td>0.755</td><td>0.434</td></tr>
    <tr class="results__ours"><td><strong>MedCertAIn I</strong> (inter-modal + corruptions)</td><td><strong>0.835</strong></td><td><strong>0.498</strong></td><td><strong>0.857</strong></td><td><strong>0.599</strong></td></tr>
    <tr><td>MedCertAIn II (inter + intra + corruptions)</td><td>0.834</td><td>0.497</td><td>0.848</td><td>0.590</td></tr>
  </tbody>
</table>
</div>

{% include figure.html src="/images/papers/medcertain/fig5.jpg" num="3" title="Comparison across data-driven priors." caption="Standard curves differ only modestly, while selective curves clearly separate the prior constructions across deferral rates." %}

## Does fusion help?

Yes, and mostly for *reliability*. EHR is the stronger single modality (MedCertAIn EHR-only: AUROC 0.825, selective AUROC 0.807) and the X-ray alone is weaker (AUROC 0.632). Fusing both lifts standard AUROC to 0.835, but the biggest jump is in selective prediction: **0.857 selective AUROC and 0.599 selective AUPRC**, versus 0.807 / 0.499 for the best unimodal model.

## Consistent gains across patient subgroups

Stratifying by age and sex, MedCertAIn improves AUROC and both selective metrics over MedFuse in **every subgroup**. For example, selective AUROC for patients over 60 rises from 0.631 to 0.863, and selective AUPRC for male patients rises from 0.186 to 0.494.

{% include figure.html src="/images/papers/medcertain/fig4.jpg" num="4" wide=true title="Relative improvements across patient subpopulations." caption="Percentage improvement of MedCertAIn over MedFuse by age group and sex. The largest gains are in selective prediction." %}

## Takeaways

- **The prior matters.** Swapping an uninformative prior for a data-driven one, with the same model and the same inference, turns a BNN into a much better *deferral* system.
- **No labels needed.** Context points come from corruptions and cross-modal disagreement in a self-supervised space, so the recipe transfers across tasks and modalities.
- **Plug-in.** Only the training objective changes, so existing multimodal fusion backbones can use it as-is.

**Limitations.** We focus on mortality prediction using MIMIC-IV / MIMIC-CXR from a single institution. The gains from cross-modal similarity are modest on their own, selective-prediction gains do not uniformly translate into better calibration, and the deferral thresholds studied here are not clinical operating points. External validation and additional modalities (e.g., radiology reports) are natural next steps.
