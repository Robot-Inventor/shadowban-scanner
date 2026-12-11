import fs from "node:fs";
import { glob } from "glob";
import packagejson from "../package.json" with { type: "json" };
import path from "node:path";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

// oxlint-disable-next-line no-console
console.log("Adding userScript comments...");
const userScriptFiles = glob.sync("./userScript/*.user.js");

for (const userScript of userScriptFiles) {
    const scriptString = fs.readFileSync(userScript, "utf-8");

    const languageCode = path.basename(userScript, ".user.js");
    const formattedLanguageCode = languageCode.toLowerCase().replace("_", "-");
    const languageName =
        new Intl.DisplayNames([formattedLanguageCode], { type: "language" }).of(formattedLanguageCode) ??
        formattedLanguageCode;

    const parsedMessages: unknown = JSON.parse(
        fs.readFileSync(`./src/_locales/${languageCode}/messages.json`, "utf-8")
    );

    const manifestDescription = isRecord(parsedMessages) ? parsedMessages["manifest_description"] : null;
    const description = isRecord(manifestDescription) ? manifestDescription["message"] : null;

    if (typeof description !== "string") {
        throw new Error(`Invalid localized messages for ${languageCode}`);
    }

    const userScriptComment = `
// ==UserScript==
// @name         Shadowban Scanner (${languageName})
// @namespace    https://github.com/Robot-Inventor/shadowban-scanner/
// @version      ${packagejson.version}
// @description  ${description}
// @author       Robot-Inventor (ろぼいん / @keita_roboin)
// @match        https://*.twitter.com/*
// @match        https://*.x.com/*
// @icon         https://raw.githubusercontent.com/Robot-Inventor/shadowban-scanner/main/src/image/icon128.png
// @downloadURL  https://raw.githubusercontent.com/Robot-Inventor/shadowban-scanner/main/${userScript.replaceAll(
        "\\",
        "/"
    )}
// @updateURL    https://raw.githubusercontent.com/Robot-Inventor/shadowban-scanner/main/${userScript.replaceAll(
        "\\",
        "/"
    )}
// @grant        none
// ==/UserScript==
`.trim();

    const newScriptString = `${userScriptComment}\n\n${scriptString}`;
    fs.writeFileSync(userScript, newScriptString);
}

// oxlint-disable-next-line no-console
console.log("Done!");
