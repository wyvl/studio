# studio

My portfolio and resume site, plus a wedding invitation and event app I designed and built for my own wedding.

**Live:** [wyvlvivian.web.app](https://wyvlvivian.web.app/)

## Portfolio & Resume

- **Portfolio**: 10 case studies, opened by a scroll-choreographed hero animation.
- **Resume**: a web resume laid out to print cleanly.

## Wedding Invitation & Event App: Live Demo

A mobile-first wedding experience, taken from concept to implementation.

I built it on my own and owned every part: the concept, the UI/UX design, original illustrations drawn in Procreate, and the frontend development.

- **Invitation**: a scrolling invitation with event information, a map, music, and RSVP. [Try it →](https://wyvlvivian.web.app/wedding-invitation?invite=demo)
- **Event app**: real-time photo sharing, a digital check-in board, social interactions (likes, comments, stories), and photo voting. [Try it →](https://wyvlvivian.web.app/wedding-event-app) (sign in as `demo`)

The public version has no backend. It runs entirely in the browser on a built-in demo: a `fetch` interceptor answers every API call from IndexedDB, so you can try every feature and your data stays in your own browser.

## How it was made

I used Claude Code in a spec-driven workflow. For each feature, I first defined the requirements and acceptance criteria. Claude Code then implemented it, and I reviewed and refined the generated code.

## Built with

React · TypeScript · Vite · Tailwind CSS · Motion · Firebase · Claude Code · Procreate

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

---

Designed by **Vivian Lee**, built with Claude Code · [LinkedIn](https://www.linkedin.com/in/wyvl-vivian/)
