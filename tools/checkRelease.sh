# Compare runtime inputs, including managed content, before releasing immutable stage artifacts.
set -eu
name=$(node -p "require('./package.json').name")
version=$(node -p "require('./package.json').version")
dest=$(mktemp -d)
trap 'node -e "require(\"node:fs\").rmSync(process.argv[1], {recursive: true})" "$dest"' EXIT
printf '%s\n' '{"private":true,"packageManager":"pnpm@9.15.9"}' > "$dest/package.json"
pnpm --dir "$dest" add --ignore-scripts --save-exact "$name@$version"
package="$dest/node_modules/$name"
diff -r --exclude='*Showcase' tiles "$package/tiles"
diff -r assets "$package/assets"
if [[ -f site-pages.json || -f "$package/site-pages.json" ]]; then
  cmp site-pages.json "$package/site-pages.json"
fi
node -e 'const {deepStrictEqual} = require("node:assert")
  const local = require("./package.json"), published = require(process.argv[1])
  const withoutShowcase = (val) => val && typeof val === "object" && !Array.isArray(val)
    ? Object.fromEntries(Object.entries(val).filter(([k]) => !k.endsWith("Showcase"))) : val
  for (const field of ["name", "version", "dependencies", "exports", "mosetta"]) {
    const a = field === "exports" ? withoutShowcase(published[field]) : published[field]
    const b = field === "exports" ? withoutShowcase(local[field]) : local[field]
    deepStrictEqual(a, b, field)
  }' "$package/package.json"
