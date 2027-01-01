# Third-party notices

## Inter Variable font

Local font files `src/assets/fonts/inter-cyrillic-wght-normal.woff2` and
`src/assets/fonts/inter-latin-wght-normal.woff2` are taken from
`@fontsource-variable/inter` (Inter by Rasmus Andersson).

SIL Open Font License 1.1 — the full license text is stored in
`src/assets/fonts/Inter-LICENSE.txt`.

## Ripple-cell loader

Adapted from **alexruix**, “fluffy-starfish-52”, Uiverse:
https://uiverse.io/alexruix/fluffy-starfish-52

The original nine-cell layout, delay order, colors and ripple animation are retained;
size is adjusted for full-screen and inline loading, with reduced-motion support.

MIT License

Copyright (c) 2026 alexruix

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Visual references

- User-supplied AusJobix project (`AusJobix/`): the Aurora GLSL shader is reused
  from `components/Aurora.tsx` with the original homepage color stops
  `#475569`, `#64748b`, `#475569`, amplitude 1.2, blend 0.6 and speed 0.8.
  The renderer is adapted to native WebGL2, with reduced-motion and hidden-tab
  handling. Floating pill navigation, white primary buttons, glass panels and
  the amber/blue/emerald icon accents follow the supplied components.
  The reference project's content, API, analytics and Next.js runtime are not imported.

- Nightdesk, public design-system description and preview:
  https://uiverse.io/design/systems/nightdesk
  Graphite surfaces, hairline rules, cobalt emphasis and tabular numbers inform
  the project's own tokens. The gated component kit has not been copied.
- KSAplay, “mean-dolphin-87”:
  https://uiverse.io/KSAplay/mean-dolphin-87
  Inspiration for the two-part clock/date composition. The implementation uses
  real browser time and its own markup and SCSS, with no weather service.
- santhosh_2608, “evil-robin-98”:
  https://uiverse.io/santhosh_2608/evil-robin-98
  Reference for frosted form surfaces. Authentication pages use project-specific SCSS.

Lucide, React, React Router and other packages retain their own
licenses distributed with those packages. Existing project brand assets are retained.
