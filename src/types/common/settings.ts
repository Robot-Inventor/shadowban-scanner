import { type } from "arktype";

const settingsSchema = type({
    alwaysDetailedView: "boolean",
    enableColorAccessibilityMode: "boolean",
    enableCompactMode: "boolean",
    enableForOtherUsersProfiles: "boolean",
    enableForOtherUsersTweets: "boolean",
    enableOnXPro: "boolean",
    showMessagesInUnproblematicProfiles: "boolean",
    showMessagesInUnproblematicTweets: "boolean",
    showNotesInMessages: "boolean",
    showReleaseNotes: "boolean",
    showTweetButton: "boolean",
    showWarningWhenDataIsMissing: "boolean"
});

type Settings = typeof settingsSchema.infer;
const parseSettingsSchema = type("string.json.parse").to(settingsSchema);

const isSettings = settingsSchema.allows;

const parseSettings = (value: string): Settings | undefined => {
    const parsed = parseSettingsSchema(value);
    if (parsed instanceof type.errors) return;

    return parsed;
};

export { type Settings, isSettings, parseSettings };
