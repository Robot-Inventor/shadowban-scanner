import type { SbsMessageWrapperOptionsForProfiles, SbsMessageWrapperOptionsForTweets } from "./sbsMessageWrapper";
import type { Tweet, XwebProfileData, XwebTweetData, XwebUserProps } from "twi-ext";
import { generateShareTextForXwebProfile, generateShareTextForXwebTweet } from "./shareTextGenerator";
import type { SbsMessageDetails } from "../components/sbsMessage";
import type { Settings } from "../../types/common/settings";
import type { TranslationKey } from "../../types/common/translator";
import { getXwebWithheldDetail } from "./translationKeyProvider";

const isSensitiveProfileMedia = (interstitialType: XwebUserProps["profile_interstitial_type"]): boolean =>
    interstitialType === "sensitive_media" || interstitialType === "offensive_profile_content";

/*
 * Xweb provides fewer fields than rweb. A missing field is unknown and must not
 * be reported as "no problem".
 */
const getXwebAccountDetails = (
    user: XwebUserProps | undefined
): { details: SbsMessageDetails; hasProblem: boolean } => {
    const details: SbsMessageDetails = [];
    let hasProblem = false;

    const addProblem = (detail: SbsMessageDetails[number]): void => {
        details.push(detail);
        hasProblem = true;
    };

    const isAccountSensitive =
        user?.possibly_sensitive === true || isSensitiveProfileMedia(user?.profile_interstitial_type);

    if (isAccountSensitive) {
        addProblem("accountIsShadowbannedOrFlaggedAsSensitive");
    } else if (user?.possibly_sensitive === false && user.profile_interstitial_type === "") {
        details.push("accountIsNotFlaggedAsSensitive");
    }

    if (user?.has_graduated_access === true) {
        details.push("accountHasGraduatedAccess");
    } else if (user?.has_graduated_access === false) {
        addProblem("accountDoesNotHaveGraduatedAccess");
    }

    if (user?.profile_interstitial_type === "") {
        details.push("profileDoesNotContainSensitiveMedia");
    } else if (isSensitiveProfileMedia(user?.profile_interstitial_type)) {
        addProblem("profileContainsSensitiveMedia");
    }

    const withheld = getXwebWithheldDetail(user);
    if (withheld) {
        details.push(withheld);
        hasProblem ||= withheld !== "accountIsNotWithheldInCountries";
    }

    return {
        details,
        hasProblem
    };
};

/*
 * Mirror the rweb summaries with the fields available on xweb.
 */
const getXwebTweetSummary = (isFlagged: boolean, user: XwebUserProps | undefined): TranslationKey => {
    if (user?.withheld_in_countries?.length) return "accountIsBlockedInSomeCountries";

    if (user?.possibly_sensitive === true || isSensitiveProfileMedia(user?.profile_interstitial_type)) {
        return isFlagged ? "accountShadowbannedAndTweetFlaggedAsSensitive" : "accountShadowbanned";
    }

    if (isFlagged) return "tweetFlaggedAsSensitive";
    if (user?.has_graduated_access === false) return "accountMayHaveLimitedReachWhileAuthenticityIsChecked";

    return "tweetNoProblem";
};

const getXwebProfileSummary = (user: XwebUserProps | undefined): TranslationKey => {
    if (user?.possibly_sensitive === true || isSensitiveProfileMedia(user?.profile_interstitial_type)) {
        return "thisUserIsShadowbanned";
    }

    if (user?.withheld_in_countries?.length) return "accountIsBlockedInSomeCountries";
    if (user?.has_graduated_access === false) return "accountMayHaveLimitedReachWhileAuthenticityIsChecked";

    return "thisUserIsNotShadowbanned";
};

// oxlint-disable-next-line max-params
const generateMessageDataForXwebTweet = (
    tweet: Tweet,
    data: XwebTweetData,
    onRenderedCallback: () => void,
    options: Settings
): SbsMessageWrapperOptionsForTweets | null => {
    /*
     * X's new-UI timeline returns null as the sensitive flag of normal posts,
     * so it is treated as clean, matching the rweb analyzer's Boolean().
     */
    const isFlagged = data.props.possibly_sensitive === true;
    const { details, hasProblem } = getXwebAccountDetails(data.props.user);
    const shouldShow = isFlagged || hasProblem || options.showMessagesInUnproblematicTweets;
    if (!shouldShow) return null;

    details.push(isFlagged ? "tweetIsFlaggedAsSensitive" : "tweetIsNotFlaggedAsSensitive");

    /*
     * Xweb does not provide possibly_sensitive_editable, so the search status
     * is derived only from the sensitive flag of the post.
     */
    details.push(isFlagged ? "tweetIsNotSearchable" : "tweetIsSearchable");

    const messageData: SbsMessageWrapperOptionsForTweets = {
        details,

        isAlert: hasProblem || isFlagged,
        isExpanded: options.alwaysDetailedView,
        isFocalMode: data.metadata.isFocalMode ?? false,
        isNoteShown: options.showNotesInMessages,
        isTweetButtonShown: options.showTweetButton,

        notes: ["falsePositivesAndFalseNegativesOccur", "translatedByAI"],
        onRenderedCallback,
        summary: getXwebTweetSummary(isFlagged, data.props.user),
        tweet,
        tweetText: generateShareTextForXwebTweet(details),

        type: "tweet"
    };

    if (options.showWarningWhenDataIsMissing && typeof data.props.user?.possibly_sensitive === "undefined") {
        messageData.warning = "openProfileForDetailedAccountStatus";
    }

    return messageData;
};

const generateMessageDataForXwebProfile = (
    data: XwebProfileData,
    onRenderedCallback: () => void,
    options: Settings
): SbsMessageWrapperOptionsForProfiles | null => {
    const { details, hasProblem } = getXwebAccountDetails(data.props);
    const shouldShow = hasProblem || options.showMessagesInUnproblematicProfiles;
    if (!shouldShow) return null;

    return {
        details,

        isAlert: hasProblem,
        isExpanded: options.alwaysDetailedView,
        isNoteShown: options.showNotesInMessages,
        isTweetButtonShown: options.showTweetButton,

        notes: ["falsePositivesAndFalseNegativesOccur", "translatedByAI"],
        onRenderedCallback,
        summary: getXwebProfileSummary(data.props),
        tweetText: generateShareTextForXwebProfile(details, data.props.screen_name, data.isLoggedInUser),

        type: "profile"
    };
};

export { generateMessageDataForXwebProfile, generateMessageDataForXwebTweet };
