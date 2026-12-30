---
title: {{title}}
order: {{order}}  # position inside its topic (1, 2, 3…); the topic is the folder it is in
date: {{date}}
summary: One sentence shown in the chapter list.
media: plots  # optional, e.g. "animation · plots"
draft: yes  # change to 'no' to publish
---

Start with a hook: a question, a surprise, an everyday observation.

\section{First idea}

Explain it in words first, then the equation. Inline maths like $F = ma$, displayed maths like

\begin{equation}
  \vec{F} = m\vec{a}
\end{equation}

![Short description](figures/{{slug}}.png "Caption shown under the figure")

```plot
{"src": "figures/{{slug}}.json", "caption": "Caption for the interactive plot", "height": 380}
```

:::note A useful aside
Short remarks, common mistakes or historical notes.
:::

\section{Exercises}

:::exercise Short title
The question, with numbers like $v = 10\ \text{m/s}$.
:::solution
The worked answer, step by step.
:::
:::
