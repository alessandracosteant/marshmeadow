# The maths behind Marshmeadow

Each section gives the idea, the formula, our numbers, and the test that checks it.
Sources are listed at the end.

## 1. Colour: sRGB, OKLab, OKLCH

**Conversion.** sRGB channels are linearised with the IEC 61966-2-1 curve
(`c ≤ 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`). Linear RGB → LMS uses a 3×3 matrix,
then a cube root, then a second 3×3 matrix to OKLab (Ottosson 2020). OKLCH is
the polar form: `C = √(a² + b²)`, `h = atan2(b, a)`.

_Check:_ `#ff0000` → `oklch(0.62796 0.25768 29.23°)`, the CSS Color 4 reference value.
The round trip over the 8-bit cube (step 15) stays under 1/255
(`test/engine/color.test.ts`).

**Gamut mapping.** A colour is in sRGB when all its linear channels are in [0, 1].
When it is not, keep L and h and find the largest C that fits, by bisection on
[0, C]. C = 0 is always in gamut, so the search always succeeds. 30 halvings give
a precision of `C·2⁻³⁰`.

_Our numbers:_ the anchor pink `oklch(0.88 0.09 355°)` is out of gamut and maps
to C ≈ 0.072. Peach `(0.88 0.08 55°)` maps to C ≈ 0.075. The other four anchors
already fit.

**Hue-shifted ramps.** One ramp step k changes the colour as follows:

- L moves by k·ΔL;
- C grows by 12 % per step in the shadows and shrinks in the highlights;
- the hue turns towards 285° (blue-violet) for shadows or 95° (warm yellow) for
  highlights, by at most 12° per step and never past the target.

**Day → night.** `L' = 0.22 + 0.13·L`, `C' = 0.7·C`, `h' = h`. This maps L from
[0, 1] onto [0.22, 0.35] and keeps the order of lightness. Pink 0.88 becomes 0.334.

**WCAG contrast.** Relative luminance is `Y = 0.2126 R + 0.7152 G + 0.0722 B`, on
linear channels. The ratio is `(Y₁ + 0.05)/(Y₂ + 0.05)`. WCAG 2.x writes the
linearisation threshold as 0.03928, sRGB writes it as 0.04045. No 8-bit value lies
between them (10/255 = 0.0392 and 11/255 = 0.0431), so both give the same results.
_Check:_ `#767676` on white gives 4.54:1. `ensureContrast` changes only L, by
bisection, until the ratio reaches 4.5:1.

## 2. Behaviour: a semi-Markov chain

The embedded chain P picks the next state. Every row sums to 1, within 1e-9.
Each state then lasts a random dwell time T_i. Ours is uniform on [min, max],
so `E[T_i] = (min + max)/2`.

**Stationary distribution.** π = πP, computed by power iteration from the uniform
vector until the L1 change is below 1e-13. Power iteration converges only when
the chain is:

- **irreducible:** every state can reach every other. We check this with a
  breadth-first search over P and over Pᵀ.
- **aperiodic:** for an irreducible chain, the period is
  `d = gcd over all edges u→v of (level(u) + 1 − level(v))`, where level is the
  BFS distance from state 0. The chain is aperiodic when d = 1. Our chains have
  no self-loops, so they need cycles of coprime lengths. For example,
  idle→walk→idle has length 2 and idle→walk→hop→idle has length 3.

**Share of time.** By the renewal–reward theorem, the long-run share of time in
state i is `π_i·E[T_i] / Σ_j π_j·E[T_j]`.

_Example (test):_ `P = [[.5,.5],[.25,.75]]` gives π = (1/3, 2/3). With
E[T] = (1, 3), the shares are (1/7, 6/7).

_Our pony (trotter):_ π(idle) = 0.344 and E[T] = 5.5 s, which gives 24.6 % of the
time. Sleep has a small π (0.067) but a long dwell (30 s), so it takes 26.1 %.
`npm run behavior-report` checks every share against a seeded Monte Carlo run of
2,000,000 s. The largest gap is 0.18 percentage points, and the tolerance is 1.

**Events.** An event, such as a star, a click or a save, interrupts the chain when
its priority is at least that of the running event. When it ends, the chain
resumes with a fresh transition.

## 3. Fixed timestep

Physics always advances by `dt = 1/60 s`. The accumulator collects the wall time
of each frame, runs `⌊acc/dt⌋` steps, and returns `α = acc/dt` for render
interpolation: `x_draw = x_prev + α·(x − x_prev)`. A frame is clamped to 0.25 s,
which is at most 15 steps. After a long stall the pets skip ahead instead of
spiralling into ever-longer frames (Fiedler 2004).

## 4. The thrown star: restitution and a geometric series

On impact, `v_y ← −e·v_y`.

**Heights.** Drop the star from h₀ with impact speed `v₀ = √(2 g h₀)`. After n
bounces, `v_n = eⁿ v₀` and `h_n = v_n²/(2g) = e²ⁿ h₀`, so `h_{n+1} = e² h_n`.

**Total time.** The first fall takes `t₀ = √(2h₀/g)`. Bounce n spends
`2v_n/g = 2eⁿt₀` in the air. Summing the series:

```
T_tot = t₀ + Σ_{n≥1} 2eⁿ t₀ = t₀ (1 + 2e/(1−e)) = t₀ (1+e)/(1−e)
```

The total is finite even though the bounces never end in theory (Zeno). In
practice the threshold |v| < ε stops the star.

_Our numbers:_ h₀ = 200 px and g = 900 px/s² give t₀ = 0.667 s. With e = 0.5,
T_tot = 2.0 s. With the default e = 0.6, T_tot = 2.67 s. The tests check both
laws within 1 %.

**Energy never grows.** `E = ½|v|² + g·(floor − y)`.

- Free flight under constant gravity is a parabola. We integrate it exactly and
  solve the impact time τ inside the step from `floor = y + v_y τ + ½gτ²`.
  Energy is therefore conserved between impacts.
- At impact, kinetic energy is multiplied by e² ≤ 1.
- Air drag `v ← v·e^(−k dt)`, wall bounces and Coulomb friction on the floor only
  remove energy.

A naive integrator would clamp the star back onto the floor after it has sunk in,
and that can _add_ potential energy. Solving the impact time avoids it.
_Check:_ 50 random throws, 600 steps each, never increase E by more than 1e-6.

## 5. Steering (Reynolds 1999)

- **Seek:** `desired = v_max · (target − p)/|target − p|`.
- **Arrive:** the same, but inside the slowing radius R the speed ramps down:
  `|desired| = v_max · d/R`.
- **Steering:** `a = (desired − v)/τ`, capped at `maxForce`. Velocity is capped
  at `v_max`.

**No overshoot.** Inside R, write u = p − target and k = v_max/R. Then
`τu'' + u' + ku = 0`, with characteristic equation `τs² + s + k = 0`. The motion
is overdamped, so it never overshoots, when `1 − 4τk ≥ 0`, that is
`τ ≤ R/(4 v_max)`.

_Our numbers:_ R = 40 and v_max = 60 give a limit of 0.167 s. We use τ = 0.1 s.
The tests also show that τ = 1 s overshoots.

TODO: the force cap and the discrete step (dt ≪ τ) are not part of the proof.
The tests cover them empirically.

**Interception.** A winged pet looks for the smallest t with
`|p_star(t) − p_pet| ≤ v_max·t`, the moment the star enters the pet's reach.

- p_star(t) comes from simulating a copy of the star and interpolating its
  samples linearly.
- The search runs on a grid of 64 cells first, then by bisection inside the
  first cell where the condition holds.

_Check:_ for a target moving in a straight line, `|p₀ + ut| = st` has a closed
form. With p₀ = (100, 0), u = (0, 30) and s = 50, `10⁴ + 900t² = 2500t²`, so
t = 2.5 s. The search finds the same value.

## 6. Particles

The pool is a fixed array plus a free list. Spawning pops a slot, or drops the
particle when the pool is full. Death pushes the slot back. Nothing is allocated
after construction. Opacity is `α(t) = 1 − t/T`. Bubbles get a negative `a_y`,
so they float up.

## 7. Rainbow geometry

- **Bands:** `r_i = R − i·w` for i = 0…n−1, with band i covering `(r_i − w, r_i]`.
- **Hues:** equally spaced, `h_i = h₀ + (h₁ − h₀)·i/(n−1)`, from 20° (red,
  outside) to 310° (violet, inside).
- **L and C are constant**, so C is limited by the weakest hue. At L = 0.86, red
  reaches C ≈ 0.076 and blue (≈ 252°) ≈ 0.071. We use C = 0.07, and the code
  refuses a C that some band cannot reach.
- **Secondary bow:** outside the primary, with the colours in reverse order (red
  inside, as in nature) and at lower opacity.
- **Shimmer:** a slow travelling wave on lightness,
  `ΔL_i(t) = a·sin(2πt/T − i·k)`, with a = 0.02, T = 6 s and k = 0.6.

## 8. Fractional device pixel ratio

On a 125 % display, `devicePixelRatio = 1.25`. A sprite pixel asked to be
s = 3 CSS px would cover 3.75 device pixels. That cannot be done: columns come out
3, 4, 4, 4 pixels wide, and the sprite shimmers as it moves. We round the scale
in device pixels instead:

```
k = max(1, round(s·dpr))        CSS size of one art pixel = k/dpr
```

_Our numbers:_ s = 3 at dpr 1.25 gives k = 4 device pixels, which is 3.2 CSS px
(+6.7 %). At dpr 2 we get k = 6, exactly 3 CSS px.

- The canvas backing store is `round(cssWidth·dpr)` pixels.
- The world is `ceil(width/k)` art pixels wide.
- Every draw position is rounded to a whole device pixel.

_Check:_ `deviceScale` in `test/engine/world.test.ts`.

## 9. Parallax

A layer at depth z drifts at speed v/z, with v = 6 art px/s at z = 1. Its x
coordinate wraps around the view, so the clouds loop forever:

```
x(t) = ((x₀ + (v/z)·t + w) mod (W + w)) − w
```

Here W is the view width and w the cloud width.

_Our numbers:_ in `cotton-candy-sky`, the layers at z = 8, 4 and 2 move at
0.75, 1.5 and 3 px/s, so the near clouds glide four times faster than the far
ones. Far layers are drawn first. Under reduced motion t is frozen.

_Check:_ "drifts parallax layers at v/z…" in `test/engine/world.test.ts`.

## 10. Brushing: an exponential moving average

The pointer's speed over a pet, v = distance/dt in art px/s, is smoothed with
time constant τ:

```
r ← r + (v − r)·(1 − e^(−dt/τ))      so with a steady stroke  r(t) = v·(1 − e^(−t/τ))
```

The pet is brushed once r stays above θ = 40 px/s for 0.8 s. With a steady
stroke at v, r first reaches θ at `t* = τ·ln(v/(v − θ))`.

_Our numbers:_ τ = 0.4 s and v = 60 px/s give t* = 0.4·ln 3 = 0.44 s, so the pet
is happy after 0.44 + 0.8 = 1.24 s. A slow hover at 18 px/s never counts.

_Check:_ the "brushing…" tests (r(τ) = 60·(1 − e⁻¹) ≈ 37.9).

## 11. The celebration rainbow

The overlay's opacity is `α(t) = min(1, t/0.5, (T − t)/1)` over T = 4 s: half a
second to fade in, a hold, and one second to fade out. The bands use the
geometry of section 7, and the shimmer moves L by ±0.02.

## Sources

- B. Ottosson, "A perceptual color space for image processing", 2020. https://bottosson.github.io/posts/oklab/
- W3C, CSS Color Module Level 4 (OKLab/OKLCH reference values). https://www.w3.org/TR/css-color-4/
- W3C, WCAG 2.2: relative luminance and contrast ratio. https://www.w3.org/TR/WCAG22/
- IEC 61966-2-1:1999, the sRGB transfer function.
- G. Fiedler, "Fix Your Timestep!", 2004. https://gafferongames.com/post/fix_your_timestep/
- C. W. Reynolds, "Steering Behaviors For Autonomous Characters", GDC 1999. https://www.red3d.com/cwr/steer/
- Renewal–reward theorem: any stochastic processes textbook, e.g. S. Ross, _Introduction to Probability Models_. TODO: pin the edition and chapter.
