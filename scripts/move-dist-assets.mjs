// Cloudflare Pages uploads via Wrangler exclude any path containing a
// `node_modules` segment (hardcoded `**/node_modules` ignore list), but
// Metro/Expo copies package assets into `dist/assets/node_modules/...`.
// Those files would 404 on PR previews (e.g. the header back icon), while
// production (GitHub Pages) is unaffected. Move them to `assets/packages`
// and rewrite the asset path prefix in the built text files.
import * as fs from "fs"
import * as path from "path"

const distDir = process.argv[2] ?? "dist"
const srcDir = path.join(distDir, "assets", "node_modules")
const dstDir = path.join(distDir, "assets", "packages")
const fromPrefix = "assets/node_modules/"
const toPrefix = "assets/packages/"
const textExts = new Set([".js", ".mjs", ".cjs", ".html", ".css", ".json", ".map", ".txt"])

if (!fs.existsSync(srcDir)) {
  console.log("No " + srcDir + " to move, skipping")
  process.exit(0)
}

fs.renameSync(srcDir, dstDir)
console.log("Moved " + srcDir + " -> " + dstDir)

let rewritten = 0
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full)
    } else if (textExts.has(path.extname(entry.name))) {
      const text = fs.readFileSync(full, "utf8")
      if (text.includes(fromPrefix)) {
        fs.writeFileSync(full, text.split(fromPrefix).join(toPrefix))
        rewritten++
      }
    }
  }
}
walk(distDir)
console.log("Rewrote " + fromPrefix + " in " + rewritten + " file(s)")
