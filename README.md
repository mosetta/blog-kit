# @mosetta/blog-kit

The `@mosetta/blog-kit` tile palette: the blocks a blog needs on top of the ui-kit.

- **articleList** — the list of articles under a route prefix. Its entries are supplied by the
  server before a render (title, description, cover and date from each page's own metadata), so
  a public page never fetches anything from the browser.
- **slider** — a horizontal, snap-scrolling strip of its child blocks (images, usually).
- **script** — an external `<script>` tag in the head with any attributes: where a site's
  analytics snippet goes, once, in the layout every page embeds.

Text, headings, lists, quotes and images come from `@mosetta/ui-kit-react`.

The palette can supply a blog index, an article route, and a reusable introduction. While these
documents stay locked, newer releases can update them. Detach a document in Workbench to edit it
in place, or make an editable copy.

`mosetta build` packages the declaration as `@mosetta/blog-kit@<version>/site-pages.json`.
`mosetta push` includes the bundle with the palette's release.

## Development

Use Node.js 24 and pnpm 9.15.9. All dependencies come from npm. The pinned CLI
supports packaging managed documents. The test harness uses the same SDK versions
as the palette so both code paths share one React and dependency injection context.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build --standalone
```

Testing runs lint, type checking, unit tests, both preview modes for each tile,
and a standalone build in a temporary directory. The last command also produces
a local showcase in `dist/public`.

## Release

Bump the patch version and record the changes before merging to `main`.
In npm, configure this GitHub repository and `publish-npm.yml` as the package's
trusted publisher. Run **Publish npm package** on `main` to publish with OIDC.

After npm lists the release, run **Publish stage palette** on the same commit
once for each target. Each GitHub environment (`stage-cf` and `stage-vps`) needs
its own `MOSETTA_API_TOKEN` with permission to release the shared platform catalog.
The workflow checks the installed npm files against this checkout with `bash tools/checkRelease.sh`,
then builds against that stage's catalog and pushes the new version there.
