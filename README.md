# studio

My portfolio and resume site, plus a wedding invitation and event app I designed and built.

**Live:** [wyvlvivian.web.app](https://wyvlvivian.web.app/)



https://github.com/user-attachments/assets/67114608-b780-4ac1-a222-2d8762649b21




## Portfolio & Resume

- **Portfolio**: 10 case studies, opened by a scroll-choreographed hero animation.
- **Resume**: a web resume laid out to print cleanly.

### Portfolio features

- **2.5D orbit interaction**: the hero is a layered stage of orbit rings, aura and glow that tilts in depth as you move the pointer (or hold and drag on touch). An ambient orbit soundtrack fades in while the stage moves and gets louder near its centre.
- **Character companion**: a light spirit follows you down the page. It looks toward your cursor, blinks, smiles when you interact, dozes off when you go idle, and can be grabbed and dragged anywhere before it glides home.
- **Gameplay**: the footer is a small orbit game. Press Space (or tap) to make the dots jump and catch seven icons as they pass the top of the orbit (customer, explore, define, design, validate, engineer, measure), my process from research to shipped product. Catch them all for a celebration.
- **Scroll-choreographed story**: a typed introduction, then a folder of project cards that rises behind "PORTFOLIO" and spills into clickable links under "I believe".
- **"YOU" cursor**: a custom cursor with a name pill that grows and reads each link's label on hover, plus click feedback (a soft glow, or a little bob on buttons).
- **Liquid glass dock**: navigation that refracts what's behind it (a real SVG refraction in Chromium, a drawn approximation in Safari and Firefox), with a glow that glides to the active section.
- **Sound design**: typing, folder, dock and game sounds, spatially panned and opt-in through a sound toggle, unlocked by your first click.
- **Depth in the case studies**: tilted screenshots in the margins slide in as you reach them and scroll at their own depth.
- **Day and night themes** that follow your system setting.
- **Accessible by design**: reduced motion, forced colours and touch each get their own behaviour, and the game is announced to screen readers.

### Performance

The animated hero, sound and liquid-glass effects still score near-perfect in Lighthouse (measured December 2026; [run it yourself on PageSpeed Insights](https://pagespeed.web.dev/analysis?url=https://wyvlvivian.web.app/)).

|         | Performance | Accessibility | Best Practices | SEO | Agentic Browsing |
|---------|:-:|:-:|:-:|:-:|:-:|
| Desktop | 100 | 100 | 96 | 100 | 2/2 |
| Mobile  | 98  | 100 | 96 | 100 | 2/2 |

## Wedding Invitation & Event App: Live Demo

A mobile-first wedding experience, taken from concept to implementation.

I built it on my own and owned every part: the concept, the UI/UX design, original illustrations drawn in Procreate, and the frontend development.

- **Invitation**: a scrolling invitation with event information, a map, music, and RSVP. [Try it →](https://wyvlvivian.web.app/wedding-invitation?invite=demo)
- **Event app**: real-time photo sharing, a digital check-in board, social interactions (likes, comments, stories), and photo voting. [Try it →](https://wyvlvivian.web.app/wedding-event-app) (sign in as `demo`)

The public version has no backend. It runs entirely in the browser on a built-in demo: a `fetch` interceptor answers every API call from IndexedDB, so you can try every feature and your data stays in your own browser.

## How it was made

I used Claude Code in a spec-driven workflow. For each feature, I first defined the requirements and acceptance criteria. Claude Code then implemented it, and I reviewed and refined the generated code.

## Built with

React · TypeScript · Vite · Tailwind CSS · Motion · [React Bits](https://reactbits.dev) · Firebase · Claude Code · Procreate

## Run it locally

```bash
cd frontend
```

```bash
npm install
```

```bash
npm run dev
```

## License & usage

This repo mixes code, my own artwork, and images I don't own, so each has its own terms.

### Code: MIT

All source code is open source under the [MIT License](LICENSE), including the portfolio's scroll-choreographed hero and all its transitions and animations. You're free to use, copy and modify it in your own projects. Just keep the copyright notice.

### Wedding illustrations and designs: CC BY-NC-ND 4.0

<img src="https://mirrors.creativecommons.org/presskit/icons/cc.svg" alt="CC" height="22"> <img src="https://mirrors.creativecommons.org/presskit/icons/by.svg" alt="BY" height="22"> <img src="https://mirrors.creativecommons.org/presskit/icons/nc.svg" alt="NC" height="22"> <img src="https://mirrors.creativecommons.org/presskit/icons/nd.svg" alt="ND" height="22"> **CC BY-NC-ND 4.0**

The illustrations, which I drew in Procreate, and the visual designs of the Wedding Invitation and Wedding Event App are licensed under the [Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International License](https://creativecommons.org/licenses/by-nc-nd/4.0/).

You may copy and share them in any medium or format, as long as you follow these terms:

- <img src="https://mirrors.creativecommons.org/presskit/icons/by.svg" alt="BY" height="20"> **BY (Attribution)**: credit Vivian Lee as the creator.
- <img src="https://mirrors.creativecommons.org/presskit/icons/nc.svg" alt="NC" height="20"> **NC (NonCommercial)**: use them only for non-commercial purposes, meaning not mainly for commercial advantage or payment.
- <img src="https://mirrors.creativecommons.org/presskit/icons/nd.svg" alt="ND" height="20"> **ND (NoDerivatives)**: share them unchanged. You may not distribute edited, remixed or adapted versions.

See the [license deed](https://creativecommons.org/licenses/by-nc-nd/4.0/) for the full terms.

### Third-party assets

- **Game icons:** [Feather](https://feathericons.com) by Cole Bemis, used under the MIT License (full notice below).
- **Device and browser mockups:** the case studies' iPhone frame comes from the [iPhone Mockups](https://www.figma.com/community/file/1245067809749153743/iphone-mockups) Figma Community file, and the browser window frame from the [Browser Frame Mockup](https://www.figma.com/community/file/1151134505891905844/browser-frame-mockup) Figma Community file. Thank you to their creators.
- **Sound effects:** thank you to [Kenney](https://kenney.nl) for the [Interface Sounds](https://kenney.nl/assets/interface-sounds) pack (CC0), used for the portfolio's typing, folder-open and game sounds, and to [oxidvideos](https://pixabay.com/users/oxidvideos-37598254/) on [Pixabay](https://pixabay.com) for the case-study image slide-in and folder fall-out sounds, and to [SoundReality](https://pixabay.com/users/soundreality-31074404/) on Pixabay for [Unknown Orbit](https://pixabay.com/sv/sound-effects/musikalisk-unknown-orbit-143964/), the hero's orbit loop (both Pixabay Content License).

<details>
<summary>Feather license</summary>

```
The MIT License (MIT)

Copyright (c) 2013-2023 Cole Bemis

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
```

</details>

### Portfolio case-study images: not licensed

The screenshots and images in the portfolio case studies show work I did for previous employers and clients. They belong to their respective owners and appear here for portfolio purposes only. They are not covered by either license above and may not be reused. If you own any of this work and would like an image removed, message me on [LinkedIn](https://www.linkedin.com/in/wyvl-vivian/) and I'll take it down.

**Like the illustration style?** I'm available for commissions. Get in touch on [LinkedIn](https://www.linkedin.com/in/wyvl-vivian/).

---

Designed by **Vivian Lee**, built with Claude Code · [LinkedIn](https://www.linkedin.com/in/wyvl-vivian/)
