# EduVibe deployment record

**Live site**: <https://oumacavin.github.io/eduvibe-ai-learning-platform/>
**Repository**: <https://github.com/OumaCavin/eduvibe-ai-learning-platform>
**Author**: Cavin Otieno (OumaCavin)

## How the site is published

The repository is public, so GitHub Pages is available under the free plan. A push to
`main` runs the workflow in `.github/workflows/pages.yml`:

1. **Validate** - `node scripts/validate-repo.js` checks the commit format, the naming
   rules, the language rules, the Mermaid files and every internal link.
2. **Build** - `node scripts/build.js` assembles the published surface into `dist/`.
3. **Deploy** - the artifact is uploaded and published to the `github-pages` environment.

```mermaid
flowchart LR
    DEV["Maintainer"] -->|"git push"| BRANCH[("main branch")]
    BRANCH --> VALIDATE["Repository validation workflow"]
    VALIDATE -->|"rule violation"| FAIL["Fail the run and report the file"]
    VALIDATE -->|"clean"| DEPLOY["Static deployment workflow"]
    DEPLOY --> ARTIFACT["Upload the Pages artifact"]
    ARTIFACT --> PAGES["Deploy to GitHub Pages"]
    PAGES --> LIVE["Public site"]
    LIVE -->|"issues reported"| DEV
```

## Published files

```mermaid
flowchart TD
    DIST["dist/ - the published artifact"]
    DIST --> HTML["index.html"]
    DIST --> DEMO["demo.html"]
    DIST --> ERR["404.html"]
    DIST --> STYLES["styles/"]
    DIST --> SCRIPTS["scripts/"]
    DIST --> ASSETS["assets/"]
    DIST --> DOCS["docs/"]
    DIST --> META["manifest.webmanifest, sw.js, robots.txt, sitemap.xml, favicon.svg"]
```

## Live deployments

| Deployment | Address | How it is published |
| --- | --- | --- |
| GitHub Pages (canonical) | <https://oumacavin.github.io/eduvibe-ai-learning-platform/> | The GitHub Actions workflow validates the repository rules, assembles `dist/` and deploys it to the `github-pages` environment |
| Cloudflare Workers (static mirror) | <https://eduvibe-ai-learning-platform.cavin-otieno012.workers.dev/> | The mirror workflow builds the site and publishes it as a worker with static assets, so the edge serves the same build as Pages |
| Cloudflare Workers (service tier) | <https://eduvibe-service.cavin-otieno012.workers.dev/> | The service workflow publishes the worker and checks that `/api/health` answers |

**Interactive demo**: <https://oumacavin.github.io/eduvibe-ai-learning-platform/demo.html>
**Architecture**: <https://oumacavin.github.io/eduvibe-ai-learning-platform/docs/ARCHITECTURE.md>
**Screenshots**: <https://oumacavin.github.io/eduvibe-ai-learning-platform/docs/SCREENSHOTS.md>

The twenty-five captures in `docs/screenshots/` were taken from the published address
with a real browser by `service/test/deployment-check.js`, which checks the live site
while it captures it. The published gallery and the running product therefore cannot
drift apart.

## Manual deployment

To publish by hand from a local clone:

```bash
npm run build
# then push the contents of dist/ to the gh-pages branch, or upload the
# folder as the Pages artifact through the workflow dispatch button
```

## Post deployment checklist

- [x] The repository is public
- [x] The Pages site is enabled with the GitHub Actions source
- [x] The deployment workflow validates before it publishes
- [x] A custom `404.html` is served for unknown paths
- [x] `robots.txt` and `sitemap.xml` point at the published origin
- [x] The service worker caches the shell for offline use

## Next steps

- [ ] Add a server side proxy so the API key never reaches the browser
- [ ] Monitor the deployment workflow for failures
- [ ] Add a build badge to the repository description
