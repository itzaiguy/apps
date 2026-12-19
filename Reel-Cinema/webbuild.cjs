const fs = require("fs"),
  es = require("esbuild");
es.build({
  bundle: true,
  entryPoints: ["index.web.tsx"],
  alias: { "react-native": "react-native-web" },
  plugins: [
    {
      name: "static",
      setup(b) {
        b.onResolve({ filter: /apple$|^react-native-webview$/ }, (a) => ({
          path: a.path,
          namespace: "skip",
        }));
        b.onLoad({ filter: /.*/, namespace: "skip" }, () => ({
          contents: "module.exports={}",
          loader: "js",
        }));
        b.onLoad({ filter: /\.(png|webp)$/ }, (a) => {
          const name = require("path").basename(a.path);
          fs.copyFileSync(a.path, "web/" + name);
          return {
            contents: 'module.exports={uri:"/' + name + '"}',
            loader: "js",
          };
        });
      },
    },
  ],
  outfile: "web/app.js",
  minify: true,
  define: {
    global: "globalThis",
    "process.env.NODE_ENV": '"production"',
    __DEV__: "false",
  },
}).then(() => {
  const files = fs
    .readdirSync("web")
    .filter(
      (f) => /\.(ttf|webp|png|webmanifest|html|js)$/.test(f) && f !== "sw.js",
    );
  fs.writeFileSync(
    "web/sw.js",
    fs
      .readFileSync("worker", "utf8")
      .replace("FILES", JSON.stringify(["./", ...files]))
      .replace("VERSION", Date.now()),
  );
});
