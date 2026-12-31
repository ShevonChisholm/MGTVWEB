import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { loadModule } from "./load-module.mjs";
const { profileDestination, profileHasRoom } = await loadModule(
  "src/lib/profileFlow.ts",
);
for (const unsafe of [
  null,
  "https://outside.invalid/",
  "//outside.invalid/",
  "/auth/sign-in",
  "/profiles",
  "/profiles/manage",
  "/profiles?returnTo=/movies",
  "/profiles/unlock/example",
  "/\\outside.invalid",
]) {
  assert.equal(profileDestination(unsafe), "/", String(unsafe));
}
for (const safe of [
  "/movies",
  "/watch/episodes/test?preview=1",
  "/account",
  "/shop/orders",
]) {
  assert.equal(profileDestination(safe), safe);
}
for (const limit of [1, 3, 5]) {
  assert.equal(profileHasRoom(limit - 1, limit), true);
  assert.equal(profileHasRoom(limit, limit), false);
  assert.equal(profileHasRoom(limit + 1, limit), false);
}
assert.equal(profileHasRoom(5, 1), false);
assert.equal(profileHasRoom(0, 0), false);
assert.equal(profileHasRoom(5, 9), false);
console.log(
  "Profile flow: safe return destinations, chooser-loop prevention, tier boundaries and retained excess profiles passed.",
);

// Exercise the real shared input. PINs must stay masked, while email codes
// should remain readable and eligible for one-time-code autofill.
const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { SixDigits } = await server.ssrLoadModule(
    "/src/components/auth/SignInFields.tsx",
  );
  for (const masked of [true, false]) {
    for (const value of ["", "019", "019324"]) {
      const html = renderToStaticMarkup(
        createElement(SixDigits, {
          value,
          change() {},
          ...(masked ? { masked, label: "Parental PIN" } : {}),
        }),
      );
      const cells = [...html.matchAll(/<span [^>]*>(.*?)<\/span>/g)].map(
        (match) => match[1],
      );
      assert.equal(cells.length, 6);
      assert.equal(cells.join(""), masked ? "•".repeat(value.length) : value);
      assert.match(html, masked ? /type="password"/ : /type="text"/);
      assert.match(
        html,
        masked ? /autocomplete="off"/i : /autocomplete="one-time-code"/i,
      );
      assert.match(html, /inputmode="numeric"/i);
    }
  }
  console.log(
    "Shared sign-in input passed for masked PINs and visible email codes.",
  );
} finally {
  await server.close();
}
