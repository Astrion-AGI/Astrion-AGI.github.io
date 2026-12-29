import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("E.V.O. Android PWA accepts bounded image evidence shares", async () => {
  const manifest = JSON.parse(await readFile(new URL("./manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(manifest.share_target.method, "POST");
  assert.equal(manifest.share_target.enctype, "multipart/form-data");
  assert.deepEqual(manifest.share_target.params.files, [{ name: "frames", accept: ["image/jpeg", "image/png"] }]);
  const sw = await readFile(new URL("./sw.js", import.meta.url), "utf8");
  assert.match(sw, /form\.getAll\("frames"\)/);
  assert.match(sw, /900000/);
  assert.match(sw, /\.\.\/\?shared=frames/);
  const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
  assert.match(app, /async function sendSharedFrames/);
  assert.match(app, /evo_enqueue_workspace_command/);
  assert.match(app, /frameEvidence/);
  assert.match(app, /queue\(\)\[0\]/);
  assert.match(app, /blob.size>150000/);
});
