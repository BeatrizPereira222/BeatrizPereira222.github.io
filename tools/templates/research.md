---
title: {{title}}
kind: {{kind}}  # Topic | Paper overview | Story
date: {{date}}
summary: One or two sentences shown on the card in the Research list.
tags: Polarimetry, Basics  # comma separated
draft: yes  # change to 'no' to publish
{{paper}}---

Start with a hook: a question, a surprise, an everyday observation.

\section{First idea}

Explain it in words first, then the equation. Inline maths like $F = ma$ or \(E = mc^2\).
A displayed equation:

\begin{equation}
  I(\theta) = I_0 \, \frac{1 + \cos^2\theta}{2}
\end{equation}

Several aligned lines:

\begin{align}
  p &= \frac{\sqrt{Q^2 + U^2}}{I} \\
  \chi &= \tfrac12 \arctan\frac{U}{Q}
\end{align}

You can write \textbf{bold} and \emph{italic} like in LaTeX, or **bold** and *italic* like Markdown.

![Short description](figures/{{slug}}.png "Caption shown under the figure")

:::note A useful aside
Short remarks, common mistakes or historical notes.
:::
