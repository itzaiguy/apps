const fs = require("fs"),
  es = require("esbuild"),
  { Resvg } = require("@resvg/resvg-js");
let icons = [
  "clapperboard",
  "search",
  "ticket",
  "bookmark",
  "user-round",
  "chevron-left",
  "chevron-right",
  "arrow-right",
  "x",
  "check",
  "box",
  "plus",
  "minus",
  "calendar-days",
  "clock",
  "map-pin",
  "log-out",
  "pencil",
  "eye",
  "eye-off",
  "popcorn",
  "play",
  "layers",
  "rotate-3d",
  "film",
  "chevron-down",
];
let sources = [];
for (let i of icons) {
  const svg = fs
    .readFileSync("node_modules/lucide-static/icons/" + i + ".svg", "utf8")
    .replace("currentColor", "white");
  fs.writeFileSync(
    "art/" + i + ".png",
    new Resvg(svg, { fitTo: { mode: "width", value: 80 } }).render().asPng(),
  );
  sources.push(i + ".png");
}
for (let i of [0, 1, 2, 3, 4, 5, 6, 7, 9, 11]) sources.push(i + ".webp");
sources.push("orbit.png");
fs.writeFileSync(
  "art.ts",
  "export const art:Record<string,any>={" +
    sources
      .map(
        (i) => JSON.stringify(i.split(".")[0]) + ":require('./art/" + i + "')",
      )
      .join(",") +
    "}",
);
const js = es.buildSync({
  entryPoints: ["scene.js"],
  bundle: true,
  minify: true,
  write: false,
  target: "es2019",
}).outputFiles[0].text;
const html =
  '<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;overflow:hidden;background:#0b090a;color:white;touch-action:none}</style><script>window.seat="D4";window.art="data:image/png;base64,' +
  fs.readFileSync("art/orbit.png").toString("base64") +
  '";' +
  js.replaceAll("</script>", "<\\/script>") +
  "</script>";
fs.writeFileSync(
  "theater.ts",
  "export const theater=" +
    JSON.stringify(html.replace("<script>", "<body><script>")),
);
