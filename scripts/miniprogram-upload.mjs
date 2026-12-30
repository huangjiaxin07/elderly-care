import { readFileSync } from "node:fs";
import path from "node:path";
import ci from "miniprogram-ci";

const m = {};
for (const l of readFileSync(".secret", "utf8").split(/\r?\n/)) {
  const i = l.indexOf("=");
  if (i > 0) m[l.slice(0, i).trim()] = l.slice(i + 1).trim();
}
const appid = (m.WX_APP_ID || "").trim();
const privateKeyPath = path.resolve("docs/privatewx.key");

const project = new ci.Project({
  appid,
  type: "miniProgram",
  projectPath: path.resolve("miniprogram"),
  privateKeyPath,
  ignores: ["node_modules/**/*"],
});

const version = process.env.MP_VERSION || "1.0.0";
const desc = process.env.MP_DESC || "银龄无诈 · 微信小程序（首页+webview接入新版页面）";

try {
  const result = await ci.upload({
    project,
    version,
    desc,
    setting: { es6: true, es7: true, minify: true, autoPrefixWXSS: true },
    onProgressUpdate: (info) => {
      if (info && info._msg) console.log("[upload]", info._msg);
    },
  });
  console.log("upload done:", JSON.stringify(result).slice(0, 400));
} catch (e) {
  console.log("upload failed:", e && e.message ? e.message.slice(0, 600) : e);
  process.exitCode = 1;
}
