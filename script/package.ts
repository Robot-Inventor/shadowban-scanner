import { execSync } from "node:child_process";

// oxlint-disable-next-line no-console
console.log("Building...");
execSync("bun run build");

// oxlint-disable-next-line no-console
console.log("Packaging for Chrome...");
execSync(
    `bunx web-ext build --source-dir "./dist/chrome/" --artifacts-dir "./web-ext-artifacts/manifestV3" --filename "{short_name}-{version}-manifestV3.zip"`
);

// oxlint-disable-next-line no-console
console.log("Packaging for Firefox...");
execSync(
    `bunx web-ext build --source-dir "./dist/firefox/" --artifacts-dir "./web-ext-artifacts/manifestV2" --filename "{short_name}-{version}-manifestV2.zip"`
);

// oxlint-disable-next-line no-console
console.log("Done.");
