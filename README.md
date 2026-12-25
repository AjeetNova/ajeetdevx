# AJEET NOVA

A polished, responsive project hub for **Ajeet Vishwakarma**. Built with plain HTML, CSS, and JavaScript; project cards and their preview pages are generated from one data file.

**GitHub Pages URL (after Pages is enabled):** [ajeetnova.github.io/ajeetdevx](https://ajeetnova.github.io/ajeetdevx/)

**GitHub profile:** [github.com/AjeetNova](https://github.com/AjeetNova)

## Add a project

1. Open [`projects.js`](projects.js).
2. Add one object inside the `window.PROJECTS` array. Copy the commented example and replace it with your real project details and URLs.
3. Add images under `assets/projects/<project-slug>/` and reference them with paths such as `assets/projects/my-project/cover.png`.
4. Commit the change. The home page, search, category filter, featured ordering, and unique preview page are generated automatically.

No project cards or detail pages need to be edited by hand. The catalog starts empty on purpose; it does not contain sample projects or invented links.

### Project fields

| Field | Required | Purpose |
| --- | --- | --- |
| `slug` | Yes | Unique lowercase URL key, for example `my-project`. |
| `name` | Yes | Project title. |
| `summary` | Yes | Short description shown on the project card. |
| `description` | Yes | Full description shown on the detail page. |
| `category` | Yes | Category used to build filters, for example `Web`, `Python`, or `AI`. |
| `repoUrl` | Yes | Exact GitHub repository URL used by **CODE**. |
| `status` | Yes | `Live`, `In Progress`, or `Archived`. |
| `logo`, `thumbnail` | Optional | Relative asset paths or public HTTP(S) image URLs. |
| `demoUrl` | Optional | Live project URL; shown on its detail page when supplied. |
| `technologies`, `features`, `screenshots` | Optional | Arrays of strings. |
| `featured` | Optional | `true` puts the project near the top and adds a featured tag. |
| `dateAdded` | Optional | ISO date such as `2026-12-25`; newest projects sort first. |
| `releaseUrl` | Optional | GitHub Releases page for the project. |
| `apk` | Optional | `{ url, version?, size? }`; the APK link appears only when a real URL is supplied. |
| `pwaSupported` | Optional | Set to `true` only when `demoUrl` is an installable PWA. The button opens that app; finish installation using the browser’s own install control. |

`projects.js` contains a commented blank starter record with every supported field. Copy it into the array, replace its required values with real information, and keep optional links omitted until they exist.

Only add `apk` when an APK has actually been published. Use the direct release-asset URL; version and file size are optional. Remove `releaseUrl`, `demoUrl`, or optional assets when they do not exist.

## Run locally

The site is static and has no package dependencies. Serve the repository root over HTTP (rather than opening `index.html` directly):

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Deploy to GitHub Pages

This repository includes a GitHub Actions Pages workflow. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source. If a workflow run happened before Pages was enabled, open **Actions → Deploy to GitHub Pages → Run workflow** once to publish the current version. Future pushes to `main` deploy automatically.

The site uses query-string project routes (for example `?project=my-project`) so project previews work on GitHub Pages without a server or custom rewrite rules. A custom `404.html` is included as a fallback for invalid paths.

## Notes

- The website only renders projects with valid required fields and a direct HTTPS `github.com/owner/repository` URL.
- Missing images use a designed fallback; image URLs are optional.
- The PWA button opens the real project URL. Browsers do not let one site trigger an install prompt for a different origin.
- APK version and size are only shown when entered in the project record; they are not guessed.
- Fonts load from Google Fonts when available and fall back to system fonts.
