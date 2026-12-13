# Compare runtime inputs, including managed content, before releasing immutable stage artifacts.
set -eu
name=$(node -p "require('./package.json').name")
version=$(node -p "require('./package.json').version")
dest=$(mktemp -d)
trap 'node -e "require(\"node:fs\").rmSync(process.argv[1], {recursive: true})" "$dest"' EXIT
printf '%s\n' '{"private":true,"packageManager":"pnpm@9.15.9"}' > "$dest/package.json"
pnpm --dir "$dest" add --ignore-scripts --save-exact "$name@$version"
package="$dest/node_modules/$name"
diff -r tiles "$package/tiles"
diff -r assets "$package/assets"
if [[ -f site-pages.json || -f "$package/site-pages.json" ]]; then
  cmp site-pages.json "$package/site-pages.json"
fi
node -e 'const {deepStrictEqual} = require("node:assert")
  const local = require("./package.json"), published = require(process.argv[1])
  for (const field of ["name", "version", "dependencies", "exports", "mosetta"])
    deepStrictEqual(published[field], local[field], field)' "$package/package.json"
