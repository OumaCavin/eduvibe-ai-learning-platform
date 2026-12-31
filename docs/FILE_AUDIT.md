# The audit of the files

A check of every tracked file of the repository, what was found in it and what
was done about it.

| File | Finding | What was done |
| --- | --- | --- |
| index.html, demo.html, 404.html | the typeface came from a third party stylesheet that sat on the critical path | the font is served from the repository and preloaded, and the link to the third party is gone |
| scripts/main.js | the handler of the quiz read a variable that was never declared, so every answer threw and no answer was recorded | the parameter is bound and the answers are saved |
| index.html | the drop zone carried the role and the keyboard handler of a button, and the file input had no label | the zone is labelled and the control is the file input |
| index.html, demo.html | the order of the headings and the contrast of the dark theme failed WCAG 2.2 AA | the headings were corrected, and a token of its own was added for the text of the brand colour |
| styles/main.css, styles/components.css, styles/service.css | the result cards arrived all at once | the cards are revealed in stages, and the motion is skipped when the reader asked for less of it |
| scripts/build.js | the artifact carried the documentation and the screenshots with it | both are left out, and the artifact is 683 KB instead of 5 MB |
| sw.js | the cached shell did not hold the new stylesheet and the font | the shell holds them and the cache moved to version 4 |
| package.json | there was no command that served the built artifact | `prestart` builds it and `start` serves it |
| docs/SCREENSHOTS.md | it named a capture of a tunnel that is gone | the entry was removed and the gallery holds the live deployment |
| README.md | the gallery was described as twenty-four captures | it states the number the gallery holds, and the font is listed among the capabilities |
| assets/fonts/ | the typeface was not part of the repository | the variable latin subset of Inter and its licence are published with it |

## What was checked and found to be correct

- Every link of the documentation resolves to a file that exists, and every
  identifier of the HTML is used once.
- Every `.mmd` file starts with a Mermaid keyword and holds no fence and no
  header, so GitHub renders the file directly.
- The service checks and the e2e checks pass.
- The published site answers, serves the typeface from its own origin and holds no
  console error. The check runs against the live address on every deployment.
