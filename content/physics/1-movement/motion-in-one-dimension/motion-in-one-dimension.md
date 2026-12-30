---
title: Motion in one dimension
order: 1
summary: Start by understanding and describing movement. To describe motion and related concepts, we need some fundamental mathematical tools, such as equations, those concept will be introduce with the help of my friend Rewsna.
media: animation · plots
draft: no
---

Physics studies the Universe and its phenomena, how they evolve over time. The simplest change we can observe in a body is a change in its position over time, so its **motion**. Observing and recording a body's motion is fundamental to understanding its behaviour and more.

I hope I do not have to convince you that describing a body's motion, or its position relative to a reference point at a given time, is crucial when studying the Universe. Just think about it: you might want to track the movement of a comet, or where a plane might crash. But it does not have to be so dramatic. Let's just start with our little snail friend Rewsna.

Rewsna walked the same path thee times but each time he did differently:

![Rewsna the snail crawling along three straight tracks](figures/snails.gif "The tracks have all the same length, the dots mark the position every second, so their spacing shows how fast it is going.")

## Position, velocity and acceleration

The same path put complete different stories, just this simple example: **Rewsna's motion on a straight road**, one dimension of position. 

Let's record those movements and analyse it. To simplify the problem, we take Rewsna's **centre of mass** as the reference in our records.

We can characterise the motion with a simple exercise: measure Rewsna's position at different times, always recording the distance from the starting point.

| $t$ (s) | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| $d$ (m) | 0 | 120 | 400 | 900 | 1000 | 1050 | 1150 | 1800 | 1800 | 1800 | 2500 |

For better visualisation and understanding, we organise the data in a graph, which is another way to describe the movement.

```plot
{"src": "figures/motion-nonuniform.json", "caption": "Rewsna's position through time for the top case. Hover over the points to read the values.", "height": 380}
```

So what is Rewsna doing? As time increases, the distance increases, but it differs throughout the journey. It acelerates through the first 3s, it slowns down after and it starts acelerating arond 6s. Then it stops for 2s, between 7s and 9s. After that the velocity increases again for a final sprint. For a more complete description we would need a more detailed, smaller time intervals between the recorded positions. Still, we can say that the movement was not constant and that Rewsna did not reverse. So here we have a **non-uniform rectilinear motion**.

```snailgame
{"title": "Track Rewsna yourself", "unit": "cm", "max": 90, "minor": 5, "major": 10, "tol": 0, "t": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], "d": [0, 10, 25, 30, 30, 30, 20, 15, 25, 35, 25, 50, 80]}
```

You may wonder how we can tell, just by looking at the plot, whether Rewsna speeds up, slows down or even stops. The answer lies in the **inclination of the line relative to the time axis**! A steeper line means more distance travelled in the same amount of time: for example, Rewsna moves much more slowly between 4 and 5 s (50 m) than between 2 and 3 s (500 m). If the line is horizontal, parallel to the time axis, Rewsna stayed in the same place: it stopped, like between 7 and 9 s.

So we discover:
1. On a distance–time plot, **the steeper the line, the faster** the object moves.
2. If the line is **horizontal** (parallel to the time axis), the object is **at rest**.

So we can say the inclination of the line gives the velocity of the object. And observing the line inclination through, how do we classify this motion? This motion is **non-uniform** because its velocity is not constant or, for other words, the inclination is always changing without a clear rule. 

:::note Speed or velocity?
Now let's define velocity. In everyday language we often use *speed* and *velocity* interchangeably. In physics, we take advantage of the two terms to tell apart two related concepts: **velocity** has both magnitude and direction, while **speed** is only the magnitude of the velocity, without its direction. The example was chosen so that we only need to focus on the magnitude.
:::

## Uniform motion

Now in this second case of motion, where our friend moves steadilly towards the end. It moves smoothly and, just like before, we record its motion.

| $t$ (s) | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| $d$ (m) | 0 | 150 | 300 | 450 | 600 | 750 | 900 | 1050 | 1200 | 1350 | 1500 |

If you look at the table, you'll notice that the positions follow a clear trend and are proportional to time. So the law of this motion can be written as a [function](read.html?c=physics&s=functions) of time:

$$d(t) = 150\,t.$$

```snailgame
{"title": "Rewsna with a head start: find its velocity and its equation", "uniform": true, "symbol": "x", "unit": "cm", "max": 70, "minor": 5, "major": 10, "tol": 0, "t": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "d": [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]}
```

The following plot shows the position of Rewsna every second:

```plot
{"src": "figures/motion-uniform.json", "caption": "Rewsna steadilly walking its way.", "height": 360}
```

The data shows a **linear pattern**, with a single inclination and constant velocity. This example clearly shows **uniform rectilinear motion**.

Since Rewsna starts at the origin when the clock starts and keeps the same pace, its position is **directly proportional** to time. This means that, in this example, its velocity is simply the distance travelled divided by the time taken:


$$v = \frac{d}{t}.$$

By now it's clear that the inclination of the line relative to the time axis, is directly related to the velocity. The velocity is constant,  but how can we find it? 

With any two points of the plot we can compute the velocity and relate it to an equation of motion:

$$v = \frac{\Delta d}{\Delta t} = \frac{d_f - d_i}{t_f - t_i} = \frac{300 - 150}{2 - 1} = \frac{900 - 450}{6 - 3} = 150\ \text{m/s}.$$



What about acceleration and direction? Does this apply to all cases?

## Uniformly accelerated motion

Suppose Rewsna was working in the laboraty and got it by lightning, now the snail is super fast. It has an accelerated motion, more specifically a **uniformly accelerated motion**. There it goes…

![Rewsna accelerating](figures/snail-accelerated.gif "Rewsna in uniformly accelerated motion, d = 25 t². A dot marks its position every second: the gaps between the dots grow, because its velocity keeps increasing.")

It's fast for a snail!

| $t$ (s) | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| $d$ (m) | 0 | 25 | 100 | 225 | 400 | 625 | 900 | 1225 | 1600 | 2025 | 2500 |

Compared with the previous example, Rewsna travels much farther in the same time. The points now follow a curve,

$$d(t) = 25\,t^2.$$

But how can we know the velocity at each moment? With the previous formula we only get an **average** velocity:

$$v_m = \frac{\Delta d}{\Delta t} = \frac{2500 - 0}{10 - 0} = 250\ \text{m/s}.$$

The inclination of the curve keeps increasing, so the velocity is constantly changing. The **instantaneous** velocity is velocity of the body in that instant, instead of the diference between the final an initial points, like we did previously, how do we get there? Well the snail does not have velocimeter like the cars. To get the velocity in that instant it necessary to get the inclination of line tangent to that instant.

```plot
{"src": "figures/motion-limit.json", "caption": "Drag the slider to shrink Δt. The red secant joins Rewsna's position at t₀ = 4 s and at t₀ + Δt; its slope Δd/Δt is the average velocity over that interval. As Δt gets smaller, the secant turns into the tangent (dashed) and its slope approaches the instantaneous velocity, 200 m/s.", "height": 560}
```

To get closer to the **instantaneous** velocity, we take a smaller and smaller time interval and the distance travelled in it, and form their ratio. 

In other words, we take the **limit** of the distance travelled divided by the time taken, as the time interval gets smaller and smaller we get closer and closer to the instant value:

$$v = \lim_{\Delta t \to 0} \frac{\Delta d}{\Delta t} = \frac{\mathrm{d}}{\mathrm{d}t}\,d(t).$$

This idea was invented by Newton and by Leibniz, independently, and it is the beginning of a new branch of mathematics: **differential calculus**. The quantity above is called the *derivative of $d$ with respect to $t$*, and finding it is called *differentiating*. The small $\mathrm{d}$'s that appear on their own are called *differentials*.

Geometrically, this limit is the slope of the **tangent line** to the curve at that point. 

Drawing the tangents shows how the velocity grows:

```plot
{"src": "figures/motion-accelerated.json", "tangent": {"label": "velocity v = {slope} m/s", "unit": "s"}, "caption": "Rewsna with a motor: d(t) = 25 t². Move the mouse along the curve (or tap it): the green line is the tangent at that instant, and its slope is the velocity. The box shows its inclination and the velocity.", "height": 540}
```

If we record the slope of each tangent and plot it, the velocity turns out to be a **straight line**. That is why this motion is called *uniformly* accelerated.

| $t$ (s) | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| $v$ (m/s) | 0 | 50 | 100 | 150 | 200 | 250 | 300 | 350 | 400 | 450 | 500 |

Looking at the table, we see another direct proportionality: the velocity grows in proportion to time. We get the same result by differentiating $d(t) = 25\,t^2$ with the power rule, $\frac{\mathrm{d}}{\mathrm{d}t}\,t^n = n\,t^{n-1}$:

$$v(t) = \frac{\mathrm{d}}{\mathrm{d}t}\left(25\,t^2\right) = 25 \cdot 2\,t = 50\,t.$$


```plot
{"src": "figures/motion-velocity.json", "caption": "Rewsna's velocity with some superpowers: v(t) = 50 t.", "height": 360}
```

This linear function for the velocity means a single inclination, or a constant acceleration. Using any two points:

$$a = \frac{\Delta v}{\Delta t} = \frac{v_f - v_i}{t_f - t_i} = \frac{250 - 100}{5 - 2} = 50\ \text{m/s}^2.$$

We described this motion and now we know how our snail moved through time, in summary can be presented in the following plots:

```plot
{"src": "figures/motion-dva.json", "caption": "Rewsna with the motor, three views of the same motion. Use the buttons to switch: position d(t) = 25 t² (a parabola), velocity v(t) = 50 t (a straight line) and acceleration a(t) = 50 m/s² (constant).", "height": 460}
```

Now it is your turn, with a motion you can see every day: something falling.

```snailgame
{"mode": "fall", "title": "Rewsna falls off the edge: gravity, position, velocity and acceleration", "H": 78.4, "g": 9.8, "t": [0, 1, 2, 3, 4], "tol": 0, "tolRead": 0.5}
```

## From velocity back to distance

We can also go the other way: from the velocity, find the distance. Over a short time $\Delta t$, the snail travels about $v \cdot \Delta t$. Adding up all these small pieces gives the total distance:

$$d \approx \sum_i v(t_i)\,\Delta t,$$

where $\Sigma$ (sigma) just is summing every samall piece. This is only approximate, because the velocity can change during each interval, but the shorter the intervals, the better it gets. Move the slider to shrink $\Delta t$ and watch the total approach 2500 m:

```plot
{"src": "figures/motion-riemann.json", "caption": "Distance as a sum of rectangles v(tᵢ) Δt under the velocity line. As Δt shrinks, the rectangles fill the area under the line. At the last step (Δt → 0) the whole triangle is filled: d = ½ × 10 s × 500 m/s = 2500 m.", "height": 420}
```

What are we trying to get? The area of the function!

When the intervals become infinitely small, the sum becomes exact. We write it with a new symbol, the **integral** $\int$ (a stretched "S", for *sum*):

$$d = \int v(t)\,\mathrm{d}t.$$

Adding up tiny pieces is called **integration**. It is the opposite of differentiation. However, in this simple case the area under the velocity line is a triangle, so to get the distance it is enough to compute its area, half the base times the height:

$$d = \frac{1}{2} \times 10\ \text{s} \times 500\ \text{m/s} = 2500\ \text{m}.$$


To summarise: position, velocity and acceleration are linked by derivatives,

$$d(t) = 25\,t^2 \quad\xrightarrow{\ \mathrm{d}/\mathrm{d}t\ }\quad v(t) = 50\,t \quad\xrightarrow{\ \mathrm{d}/\mathrm{d}t\ }\quad a = 50\ \text{m/s}^2,$$

and integration takes us back the other way.

A **falling object** moves in the same way, with a constant acceleration caused by gravity. For Rewsna, the push came from the motor. Both show that **forces change velocity**, the theme of the next chapter.

Now the other way round: Rewsna is moving, but it gets tired and slows down until it stops. How far does it go?

```snailgame
{"mode": "brake", "title": "Rewsna slows down: when and where does it stop?", "v0": 20, "a": -4, "unit": "cm", "max": 60, "t": [0, 1, 2, 3, 4, 5], "vecT": [0, 2, 4]}
```


## The equations of constant acceleration

Rewsna started from rest at the origin in all examples. In general an object can start at position $x_0$ with velocity $v_0$. Integrating a constant acceleration twice gives three equations you will use again and again:

$$v = v_0 + a t$$

$$x = x_0 + v_0 t + \tfrac{1}{2} a t^2$$

$$v^2 = v_0^2 + 2a\,(x - x_0)$$

Each one is a recipe: put in $x_0$, $v_0$ and $a$, and you get the whole motion. Move the sliders below and see how each value changes the graph. Start with the uniform motion, then switch to the accelerated one.

```snailgame
{"mode": "explore", "title": "How do x₀, v₀ and a shape the graph?", "unit": "cm", "tMax": 10}
```

Let's apply this concepts!!!

