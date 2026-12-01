import { CHECKED_DATA_ATTRIBUTE, TRANSLATION_ATTRIBUTE } from "../common/constants";
import { type Profile, Timeline, type Tweet, getColorScheme, onColorSchemeChange } from "twi-ext";
import { analyzeProfileProps, analyzeTombstoneProps, analyzeTweetProps } from "./propsAnalyzer";
import { generateMessageDataForProfile, generateMessageDataForTweet } from "./messageDataGenerator";
import { generateMessageDataForXwebProfile, generateMessageDataForXwebTweet } from "./xwebMessageDataGenerator";
import { SbsMessageWrapper } from "./sbsMessageWrapper";
import type { Settings } from "../../types/common/settings";
import { TombstoneParser } from "./parser/tombstoneParser";
import { TweetParser } from "./parser/tweetParser";

/**
 * Core of the extension.
 */
class Core {
    private readonly settings: Settings;
    private readonly onMessageCallback: () => void;
    private previousMessageWrapper: SbsMessageWrapper | null = null;

    /**
     * Run the core process.
     * @param settings settings
     * @param onMessageCallback callback function called when the new message is inserted.
     */
    public constructor(settings: Settings, onMessageCallback: () => void) {
        this.settings = settings;
        this.onMessageCallback = onMessageCallback;

        const timeline = new Timeline();
        timeline.onNewTweet((tweet) => {
            if (tweet.data.client === "xweb") {
                this.checkXwebTweet(tweet);

                return;
            }

            this.checkTweet(tweet);
            this.timelineObserverCallback();
        });

        timeline.onNewProfile((profile) => {
            if (profile.data.client === "xweb") {
                this.checkXwebProfile(profile);

                return;
            }

            this.checkProfile(profile);
        });

        const colorScheme = getColorScheme();
        Core.updateColorScheme(colorScheme);
        onColorSchemeChange(Core.updateColorScheme.bind(this));
    }

    private static updateColorScheme(colorScheme: ReturnType<typeof getColorScheme>): void {
        document.body.setAttribute("data-color-scheme", colorScheme === "light" ? "light" : "dark");
    }

    private checkProfile(profile: Profile): void {
        const isCurrentUsersProfile = Boolean(document.querySelector("[data-testid='editProfileButton']"));
        if (!isCurrentUsersProfile && !this.settings.enableForOtherUsersProfiles) return;

        const profileAnalyzer = analyzeProfileProps(profile.props);
        if (!(profileAnalyzer.user.hasAnyProblem || this.settings.showMessagesInUnproblematicProfiles)) return;

        const messageData = generateMessageDataForProfile(profileAnalyzer, this.onMessageCallback, this.settings);
        const sbsMessageWrapper = new SbsMessageWrapper(messageData);

        const bioOrUserName =
            document.querySelector("[data-testid='UserDescription']") ??
            document.querySelector("[data-testid='UserName']");

        if (!bioOrUserName) throw new Error("Failed to get user description of profile");

        /*
         * When navigating directly from one profile page to another,
         * especially if the bio of the previous profile is empty, the inserted message may remain.
         * Therefore, ensure it is removed.
         */
        this.previousMessageWrapper?.remove();
        this.previousMessageWrapper = sbsMessageWrapper;
        const bioOrUserNameGrandParent = (bioOrUserName.parentElement?.parentElement ?? bioOrUserName) as HTMLElement;
        sbsMessageWrapper.insertAdjacentElement(bioOrUserNameGrandParent, "afterend");
    }

    private checkTweet(tweet: Tweet): void {
        const analyzer = analyzeTweetProps(new TweetParser(tweet));

        if (!tweet.metadata.isPostedByCurrentUser && !this.settings.enableForOtherUsersTweets) return;
        if (!(analyzer.tweet.hasAnyProblem || this.settings.showMessagesInUnproblematicTweets)) return;

        if (!tweet.metadata.isFocalMode && this.settings.enableCompactMode) {
            tweet.element.dataset["sbCompactMode"] = analyzer.tweet.hasAnyProblem ? "red" : "green";

            return;
        }

        const messageData = generateMessageDataForTweet(tweet, analyzer, this.onMessageCallback, this.settings);
        const sbsMessageWrapper = new SbsMessageWrapper(messageData);

        const landmarkElement = tweet.metadata.isFocalMode
            ? tweet.element.querySelector<HTMLElement>(
                  "div[dir]:has(a[href^='/'], a[href^='https://x.com/']):has(time)"
              )?.parentElement?.parentElement?.parentElement
            : tweet.element.querySelector<HTMLElement>("div[role='group'][id]");

        if (!landmarkElement) throw new Error("Failed to get landmark element of tweet");

        const insertionPosition = tweet.metadata.isFocalMode ? "afterend" : "beforebegin";
        sbsMessageWrapper.insertAdjacentElement(landmarkElement, insertionPosition);
    }

    private checkXwebTweet(tweet: Tweet): void {
        const { data } = tweet;
        if (data.client !== "xweb") return;
        if (!data.metadata.isPostedByCurrentUser && !this.settings.enableForOtherUsersTweets) return;

        const messageData = generateMessageDataForXwebTweet(tweet, data, this.onMessageCallback, this.settings);
        if (!messageData) return;

        if (!data.metadata.isFocalMode && this.settings.enableCompactMode) {
            tweet.element.dataset["sbCompactMode"] = messageData.isAlert ? "red" : "green";

            return;
        }

        const landmarkElement = data.metadata.isFocalMode
            ? tweet.element.querySelector("[role='group']:has([data-engagement-action])")?.parentElement
            : tweet.element.querySelector(".\\@container");

        const sbsMessageWrapper = new SbsMessageWrapper(messageData);
        if (landmarkElement && landmarkElement !== tweet.element) {
            sbsMessageWrapper.insertAdjacentElement(landmarkElement, "beforebegin");
        } else {
            sbsMessageWrapper.insertAdjacentElement(tweet.element, "beforeend");
        }
    }

    private checkXwebProfile(profile: Profile): void {
        const { data } = profile;
        if (data.client !== "xweb") return;
        if (!data.isLoggedInUser && !this.settings.enableForOtherUsersProfiles) return;

        const messageData = generateMessageDataForXwebProfile(data, this.onMessageCallback, this.settings);
        const container = document.querySelector("main h1")?.parentElement;
        if (!messageData || !container) return;

        const sbsMessageWrapper = new SbsMessageWrapper(messageData);
        this.previousMessageWrapper?.remove();
        this.previousMessageWrapper = sbsMessageWrapper;
        sbsMessageWrapper.insertAdjacentElement(container, "beforeend");
    }

    private necromancer(tombstone: HTMLElement): void {
        tombstone.setAttribute(CHECKED_DATA_ATTRIBUTE, "true");

        const tweetId = analyzeTombstoneProps(new TombstoneParser(tombstone).parse());
        if (!tweetId) return;

        const tweetURL = `https://x.com/i/status/${tweetId}`;
        const link = document.createElement("a");
        link.href = tweetURL;
        link.target = "_blank";
        link.setAttribute(TRANSLATION_ATTRIBUTE, "viewTweet");
        link.classList.add("shadowban-scanner-tombstone-necromancer");

        const helpLink = tombstone.querySelector("a");
        if (!helpLink) throw new Error("Failed to get help link");

        link.style.color = getComputedStyle(helpLink).color;
        helpLink.insertAdjacentElement("afterend", link);
        this.onMessageCallback();
    }

    /**
     * Callback function of the timeline observer.
     */
    private timelineObserverCallback(): void {
        const cellInnerDivs = document.querySelectorAll<HTMLElement>(
            `[data-testid='cellInnerDiv']:has(a[href='https://help.twitter.com/rules-and-policies/notices-on-twitter']):not([${CHECKED_DATA_ATTRIBUTE}])`
        );

        for (const cellInnerDiv of cellInnerDivs) {
            cellInnerDiv.setAttribute(CHECKED_DATA_ATTRIBUTE, "true");
            this.necromancer(cellInnerDiv);
        }
    }
}

export { Core };
