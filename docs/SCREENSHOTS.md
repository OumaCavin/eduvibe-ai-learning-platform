# EduVibe screenshots

Every image below was captured from the live deployment with a real browser, not
mocked up. The captures are produced by `service/test/deployment-check.js`, which
also checks that the published address loads and behaves, so the gallery and the
health of the deployment are verified together.

- Primary deployment: <https://oumacavin.github.io/eduvibe-ai-learning-platform/>
- Interactive demo: <https://oumacavin.github.io/eduvibe-ai-learning-platform/demo.html>

Regenerate the whole set with:

```bash
node service/test/deployment-check.js https://oumacavin.github.io/eduvibe-ai-learning-platform/ docs/screenshots
```

## Landing page

![Landing page with the hero, the transformation preview and the primary calls to action](screenshots/01-landing-hero.png)

![Full length landing page](screenshots/02-landing-full-page.png)

## Upload workflow

The drop zone accepts drag and drop. The control of the zone is the file
input, so the zone is labelled and the keyboard reaches the control that
opens the picker. When no Gemini key is connected, the page says so before a
file is chosen, and offers the one action that changes it.

![The upload section with the demo mode notice](screenshots/03-upload-section.png)

![A file selected and ready to analyse](screenshots/04-file-selected.png)

![The named analysis steps and the progress bar](screenshots/05-analysing-progress.png)

## Generated lesson

The lesson opens directly under the navigation, and the reading position moves
onto its heading so a keyboard user and a screen reader both land on it.

![The suggested emphasis with visual, auditory and kinesthetic scores](screenshots/06-learning-emphasis.png)

![Summary, difficulty, study time and key topics](screenshots/07-results-summary.png)

![The ordered learning path](screenshots/08-results-learning-path.png)

## Quiz with explanations

A wrong answer is marked, the correct option is highlighted and the explanation is
shown, so a mistake teaches instead of only scoring. The answer is recorded in
the progress of the learner and survives the reload.

![A wrong answer marked in red with the explanation below](screenshots/09-results-quiz-wrong.png)

![A correct answer marked in green](screenshots/10-results-quiz-correct.png)

![Applications, prerequisites and the export actions](screenshots/11-results-applications.png)

## Dialogs

The key is held in the tab, the model list carries the current identifiers, and the
client-side key warning is stated in the product rather than hidden in the docs.
The account dialog explains what an account adds and what it needs.

![The Gemini connection dialog](screenshots/12-settings-dialog.png)

![The account dialog](screenshots/13-account-dialog.png)

## Library and classrooms

The lesson library keeps the lessons of the learner, and the classroom view
shows the roster a teacher shares with a code.

![The lesson library](screenshots/14-library-section.png)

![The classroom view and the shared code](screenshots/15-classrooms-section.png)

## Interactive demo page

The sample lesson runs with no key and no network, and every tab is interactive.

![The whole demo page](screenshots/16-demo-page.png)

![The interactive quiz tab of the demo](screenshots/23-demo-interactive-quiz.png)

## Dark mode and small screens

The dark theme is a theme of its own, not an inverted light theme. The
contrast of the brand colour, of the chips and of the tabs was measured
against the dark surface and raised where it failed.

![The landing page in the operating system dark theme](screenshots/17-dark-mode-landing.png)

![The landing page on a phone](screenshots/18-mobile-landing.png)

![The mobile navigation panel](screenshots/19-mobile-navigation.png)

![The upload section on a phone](screenshots/20-mobile-upload.png)

## Print and offline

Printing keeps only the lesson, so the browser print dialog produces a clean
study sheet rather than the whole marketing page.

![The print view with only the generated lesson](screenshots/21-print-study-sheet.png)

The service worker holds the shell and the typeface, so the application opens
and reads the same way when the network is gone.

![The shell served from the cache while the network is down](screenshots/25-offline-shell.png)

## Deployment and error handling

![The published address](screenshots/22-deployment-address.png)

![The custom error page served for an unknown path](screenshots/24-custom-404-page.png)