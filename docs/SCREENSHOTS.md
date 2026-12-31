# EduVibe screenshots

Every image below was captured from the live deployment with a headless
browser, not mocked up. The set is published with the repository so the
README, the issue tracker and the submission page can all point at the same
evidence.

- Primary deployment: <https://oumacavin.github.io/eduvibe-ai-learning-platform/>
- Cloudflare Workers mirror: <https://eduvibe-ai-learning-platform.cavin-otieno012.workers.dev/>

The captures were taken against the published site after the typeface was
moved into the repository. The font is served from the application itself,
the offline copy holds the same shell, and the run recorded no console error
outside the request of the configuration file that cannot be answered while
the network is down.

## Landing page

![Landing page with the hero, the transformation preview and the primary calls to action](screenshots/01-landing-hero.png)

![Full length landing page](screenshots/02-landing-full-page.png)

## Upload workflow

The drop zone accepts drag and drop. The control of the zone is the file
input, so the zone is labelled and the keyboard reaches the control that
opens the picker. Files are listed with their size and type, and can be
removed before the analysis starts.

![Upload section](screenshots/03-upload-section.png)

![A file selected and ready to analyse](screenshots/04-file-selected.png)

![The named analysis steps and the progress bar](screenshots/05-analysing-progress.png)

## Generated lesson

![The suggested emphasis with visual, auditory and kinesthetic scores](screenshots/06-learning-profile.png)

![Summary, difficulty, study time and key topics](screenshots/07-results-summary.png)

![The ordered learning path](screenshots/08-results-learning-path.png)

## Quiz with explanations

A wrong answer is marked, the correct option is highlighted and the explanation is
shown, so a mistake teaches instead of only scoring. The answer is recorded in
the progress of the learner and survives the reload.

![A wrong answer marked in red with the explanation below](screenshots/09-results-quiz-wrong.png)

![A correct answer marked in green](screenshots/10-results-quiz-correct.png)

![Applications, prerequisites and the export actions](screenshots/11-results-applications.png)

## Settings dialog

The key is held in the tab, the model list carries the current identifiers, and the
client-side key warning is stated in the product rather than hidden in the docs.

![The Gemini connection dialog](screenshots/12-settings-dialog.png)

## Interactive demo page

![The demo learning path](screenshots/13-demo-learning-path.png)

![The demo quiz](screenshots/14-demo-quiz.png)

![The visual summary](screenshots/15-demo-visual-summary.png)

![The progress tracker after a simulated session](screenshots/16-demo-progress-tracker.png)

## Dark mode and small screens

The dark theme is a theme of its own, not an inverted light theme. The
contrast of the brand colour, of the chips and of the tabs was measured
against the dark surface and raised where it failed.

![The landing page in the operating system dark theme](screenshots/17-dark-mode-landing.png)

![The landing page on a phone](screenshots/18-mobile-landing.png)

![The mobile navigation panel](screenshots/19-mobile-navigation.png)

![The upload section on a phone](screenshots/20-mobile-upload.png)

![The demo page on a phone](screenshots/21-mobile-demo.png)

## Deployments

Both addresses serve the same build and the same typeface.

![The same application served from the Cloudflare Workers deployment](screenshots/22-workers-deployment.png)

![The custom error page served for an unknown path](screenshots/23-custom-404-page.png)

## Library and classrooms

The lesson library keeps the lessons of the learner, and the classroom view
shows the roster a teacher shares with a code.

![The lesson library of the signed in learner](screenshots/24-library.png)

![The classroom view and the shared code](screenshots/25-classrooms.png)

## Offline

The service worker holds the shell and the typeface, so the application opens
and reads the same way when the network is gone.

![The shell served from the cache while the network is down](screenshots/26-offline-shell.png)
