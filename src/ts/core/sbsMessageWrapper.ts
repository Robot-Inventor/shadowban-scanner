// oxlint-disable-next-line import-x/no-unassigned-import
import "../components/sbsMessage";
import { type Tweet, composeNewTweet } from "twi-ext";
import { SHADOW_TRANSLATION_ATTRIBUTE } from "../common/constants";
import type { SbsMessageDetails } from "../components/sbsMessage";
import type { TranslationKey } from "../../types/common/translator";

interface SbsMessageWrapperOptionsBase {
    summary: TranslationKey;
    details: SbsMessageDetails;
    notes: TranslationKey[];
    warning?: TranslationKey;

    isAlert: boolean;
    isExpanded: boolean;
    isTweetButtonShown: boolean;
    isNoteShown: boolean;

    tweetText: string;

    onRenderedCallback?: () => void;
}

interface SbsMessageWrapperOptionsForTweets extends SbsMessageWrapperOptionsBase {
    isFocalMode?: boolean;
    type: "tweet";
    tweet: Tweet;
}

interface SbsMessageWrapperOptionsForProfiles extends SbsMessageWrapperOptionsBase {
    type: "profile";
}

class SbsMessageWrapper {
    private readonly sbsMessage: HTMLElement;
    private readonly tweet: Tweet | null = null;
    private readonly tweetText: string;

    public constructor(options: SbsMessageWrapperOptionsForTweets | SbsMessageWrapperOptionsForProfiles) {
        const sbsMessage = document.createElement("sbs-message");

        sbsMessage.textColor = SbsMessageWrapper.getTextColor();
        sbsMessage.summary = options.summary;
        sbsMessage.isAlert = options.isAlert;
        sbsMessage.onRenderedCallback = options.onRenderedCallback;

        sbsMessage.details = options.details;
        sbsMessage.notes = options.notes;

        if (options.warning) {
            sbsMessage.warning = options.warning;
        }

        sbsMessage.isExpanded = options.isExpanded;
        sbsMessage.isTweetButtonShown = options.isTweetButtonShown;
        sbsMessage.isNoteShown = options.isNoteShown;

        this.tweetText = options.tweetText;

        if (options.type === "tweet") {
            this.tweet = options.tweet;
            sbsMessage.isFocalMode = options.isFocalMode ?? options.tweet.metadata.isFocalMode;
        }

        sbsMessage.setAttribute(SHADOW_TRANSLATION_ATTRIBUTE, "");
        sbsMessage.addEventListener("tweetButtonClick", this.onTweetButtonClick.bind(this));
        sbsMessage.addEventListener("tweetButtonTouch", this.onTweetButtonTouch.bind(this));
        this.sbsMessage = sbsMessage;
    }

    /**
     * Get the text color of the post.
     * @returns text color of the post
     */
    private static getTextColor(): `rgb(${number}, ${number}, ${number})` {
        const TEXT_SELECTOR = [
            "[data-testid='User-Name'] div:first-child span",
            "[data-testid='UserName'] div:first-child span"
        ].join(",");

        const text = document.querySelector(TEXT_SELECTOR) ?? document.querySelector("main") ?? document.body;

        const { color } = getComputedStyle(text);

        return color as `rgb(${number}, ${number}, ${number})`;
    }

    private onTweetButtonClick(): void {
        if (this.tweet) {
            if (!this.tweetText) {
                throw new Error("Post button clicked without source post");
            }

            // oxlint-disable-next-line no-magic-numbers
            void this.tweet.quoteTweet(this.tweetText, 2000);
        } else {
            // oxlint-disable-next-line no-magic-numbers
            void composeNewTweet(this.tweetText, 2000);
        }
    }

    private onTweetButtonTouch(): void {
        if (this.tweet) {
            if (!this.tweetText) {
                throw new Error("Post button clicked without source post");
            }

            // oxlint-disable-next-line no-magic-numbers
            void this.tweet.quoteTweet(this.tweetText, 2000);
        } else {
            // On touch devices, clicking the Post button fails to open the compose screen in the same tab.
            // Therefore, open the compose screen in a new tab.

            // oxlint-disable-next-line no-magic-numbers
            void composeNewTweet(this.tweetText, 2000, true);
        }
    }

    public insertAdjacentElement(target: Element, position: InsertPosition): void {
        target.insertAdjacentElement(position, this.sbsMessage);
    }

    public remove(): void {
        this.sbsMessage.remove();
    }
}

export { type SbsMessageWrapperOptionsForTweets, type SbsMessageWrapperOptionsForProfiles, SbsMessageWrapper };
