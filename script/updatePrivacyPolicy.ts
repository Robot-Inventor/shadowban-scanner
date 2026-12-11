import fs from "node:fs";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const START_MARKER = "<!-- PRIVACY_POLICY_TEXT_START -->";
const END_MARKER = "<!-- PRIVACY_POLICY_TEXT_END -->";

// oxlint-disable-next-line no-console
console.log("Updating privacy policy...");
const files = fs.readdirSync(".").filter((fileName) => fileName.startsWith("README") && fileName.endsWith(".md"));

for (const file of files) {
    const readmeText = fs.readFileSync(file, "utf8");
    const languageCode = file.replace(/README_?/u, "").replace(".md", "") || "en";
    // oxlint-disable-next-line prefer-named-capture-group
    const messagePath = `./src/_locales/${languageCode.replace(/(_\w+)/u, (match) => match.toUpperCase())}/messages.json`;

    const parsedMessages: unknown = JSON.parse(fs.readFileSync(messagePath, "utf8"));
    const privacyPolicyMessage = isRecord(parsedMessages) ? parsedMessages["privacyPolicyText"] : null;
    const privacyPolicyText = isRecord(privacyPolicyMessage) ? privacyPolicyMessage["message"] : null;

    if (typeof privacyPolicyText !== "string") {
        throw new Error(`Privacy policy text not found in ${messagePath}`);
    }

    const newPrivacyPolicySection = `
${START_MARKER}
<!-- THIS SECTION IS GENERATED FROM ${messagePath}. DO NOT EDIT MANUALLY -->

${privacyPolicyText}

${END_MARKER}
`.trim();

    const updatedReadmeText = readmeText.replace(
        new RegExp(`${START_MARKER}[\\s\\S]+${END_MARKER}`, "mu"),
        newPrivacyPolicySection
    );

    fs.writeFileSync(file, updatedReadmeText);
}

// oxlint-disable-next-line no-console
console.log("Updated privacy policy");
