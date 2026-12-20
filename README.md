# Sougato Ghosh · Portfolio

Personal portfolio of a Salesforce Success Guide and former Salesforce Developer, built with open-source [Lightning Web Components](https://lwc.dev).

## Run locally

```sh
npm install
npm run build
npm run preview   # http://localhost:8080
```

Use `npm run watch` to rebuild on every change.

## Edit content

All text (roles, stats, Success Guide cards, skills, journey) lives in the constants at the top of `src/modules/my/portfolio/portfolio.js`. Name, headline, email and LinkedIn are the `@api` defaults in the same file. The photo is `src/assets/profile.jpg`.

## Deploy

Every push to `main` builds the site and publishes it to GitHub Pages via `.github/workflows/deploy.yml`.

## Credits

Icons from the [Salesforce Lightning Design System](https://www.lightningdesignsystem.com/) (CC BY-ND 4.0), extracted by `npm run icons`.
