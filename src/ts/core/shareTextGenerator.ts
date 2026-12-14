import type { ProfileAnalysisResult, TweetAnalysisResult } from "./propsAnalyzer";
import type { SbsMessageDetails } from "../components/sbsMessage";
import type { TranslationKey } from "../../types/common/translator";

/* oxlint-disable sort-keys */
const TRANSLATIONS = {
    en: {
        accountFlaggedAsSensitiveOrShadowbanned: "🚫Account flagged as sensitive or shadowbanned",
        accountNotFlaggedAsSensitive: "✅Account not flagged as sensitive",
        accountUnderGraduatedAccessShort: "🚫Account is under graduated access restrictions and may have limited reach",
        accountHasGraduatedAccess: "✅Account has graduated access",
        sensitiveFlagOnProfileMedia: "🚫Sensitive flag on profile media",
        noSensitiveFlagOnProfileMedia: "✅No sensitive flag on profile media",
        accountBlockedInSomeCountries: "🚫Account blocked in some countries",
        accountNotBlockedInAnyCountries: "✅Account not blocked in any countries",
        sensitiveFlagOnTweet: "🚫Sensitive flag on post",
        noSensitiveFlagOnTweet: "✅No sensitive flag on post",
        ageLimitOnTweet: "🚫Age limit on post",
        noAgeLimitOnTweet: "✅No age limit on post",
        tweetSearchable: "✅Post searchable",
        tweetMayNotBeSearchable: "🚫Post may not be searchable",
        shadowbanScannerByRoboin: "Shadowban Scanner by roboin",
        siteURL: "https://shadowban-scanner.roboin.io/en/",
        accountStatusFor: "Account status for $1"
    },
    ja: {
        accountFlaggedAsSensitiveOrShadowbanned: "🚫アカウントにセンシティブ判定またはシャドウバンあり",
        accountNotFlaggedAsSensitive: "✅アカウントにセンシティブ判定なし",
        accountUnderGraduatedAccessShort: "🚫アカウントは段階的な利用制限とリーチ制限の対象",
        accountHasGraduatedAccess: "✅アカウントは段階的な利用制限の対象外",
        sensitiveFlagOnProfileMedia: "🚫プロフィールのメディアにセンシティブ判定あり",
        noSensitiveFlagOnProfileMedia: "✅プロフィールのメディアにセンシティブ判定なし",
        accountBlockedInSomeCountries: "🚫アカウントをブロックしている国あり",
        accountNotBlockedInAnyCountries: "✅アカウントをブロックしている国なし",
        sensitiveFlagOnTweet: "🚫ポストにセンシティブ判定あり",
        noSensitiveFlagOnTweet: "✅ポストにセンシティブ判定なし",
        ageLimitOnTweet: "🚫ポストに年齢制限あり",
        noAgeLimitOnTweet: "✅ポストに年齢制限なし",
        tweetSearchable: "✅ポストは検索可能",
        tweetMayNotBeSearchable: "🚫ポストは検索不能",
        shadowbanScannerByRoboin: "Shadowban Scanner by ろぼいん",
        siteURL: "https://shadowban-scanner.roboin.io/ja/",
        accountStatusFor: "$1 のアカウントの状態"
    }
} as const;
/* oxlint-enable sort-keys */

const isJapanese = navigator.language.toLowerCase().startsWith("ja");
const SHORT_TEMPLATE_TRANSLATIONS = TRANSLATIONS[isJapanese ? "ja" : "en"];

const isGraduatedAccessOnlyProfileIssue = (analyzer: ProfileAnalysisResult): boolean =>
    !analyzer.user.hasGraduatedAccess &&
    !analyzer.user.shadowbanned &&
    !analyzer.user.withheldInCountries.length &&
    !analyzer.user.sensitiveMediaInProfile;

const isGraduatedAccessOnlyTweetIssue = (analyzer: TweetAnalysisResult): boolean =>
    !analyzer.user.hasGraduatedAccess &&
    !analyzer.user.shadowbanned &&
    !analyzer.user.withheldInCountries.length &&
    !analyzer.user.sensitiveMediaInProfile &&
    !analyzer.tweet.possiblySensitive &&
    !analyzer.tweet.ageRestriction;

const getLeadingText = (
    accountStatusFor: (typeof TRANSLATIONS)[keyof typeof TRANSLATIONS]["accountStatusFor"],
    screenName: string,
    isLoggedInUser: boolean
): string => accountStatusFor.replace("$1", isLoggedInUser ? `@${screenName}` : `@ ${screenName}`);

const XWEB_SHARE_TEXT: Partial<Record<TranslationKey, string>> = {
    accountDoesNotHaveGraduatedAccess: SHORT_TEMPLATE_TRANSLATIONS.accountUnderGraduatedAccessShort,
    accountHasGraduatedAccess: SHORT_TEMPLATE_TRANSLATIONS.accountHasGraduatedAccess,
    accountIsNotFlaggedAsSensitive: SHORT_TEMPLATE_TRANSLATIONS.accountNotFlaggedAsSensitive,
    accountIsNotWithheldInCountries: SHORT_TEMPLATE_TRANSLATIONS.accountNotBlockedInAnyCountries,
    accountIsShadowbannedOrFlaggedAsSensitive: SHORT_TEMPLATE_TRANSLATIONS.accountFlaggedAsSensitiveOrShadowbanned,
    accountIsWithheldInCountries: SHORT_TEMPLATE_TRANSLATIONS.accountBlockedInSomeCountries,
    profileContainsSensitiveMedia: SHORT_TEMPLATE_TRANSLATIONS.sensitiveFlagOnProfileMedia,
    profileDoesNotContainSensitiveMedia: SHORT_TEMPLATE_TRANSLATIONS.noSensitiveFlagOnProfileMedia,
    tweetIsFlaggedAsSensitive: SHORT_TEMPLATE_TRANSLATIONS.sensitiveFlagOnTweet,
    tweetIsNotFlaggedAsSensitive: SHORT_TEMPLATE_TRANSLATIONS.noSensitiveFlagOnTweet,
    tweetIsNotSearchable: SHORT_TEMPLATE_TRANSLATIONS.tweetMayNotBeSearchable,
    tweetIsSearchable: SHORT_TEMPLATE_TRANSLATIONS.tweetSearchable
};

const getXwebShareTextLines = (details: SbsMessageDetails): string[] =>
    details.map((detail) => XWEB_SHARE_TEXT[typeof detail === "string" ? detail : detail.messageName] ?? "");

const generateShareTextForXwebTweet = (details: SbsMessageDetails): string =>
    [
        ...getXwebShareTextLines(details),
        "",
        SHORT_TEMPLATE_TRANSLATIONS.shadowbanScannerByRoboin,
        SHORT_TEMPLATE_TRANSLATIONS.siteURL
    ].join("\n");

const generateShareTextForXwebProfile = (
    details: SbsMessageDetails,
    screenName: string,
    isLoggedInUser: boolean | undefined
): string =>
    [
        getLeadingText(SHORT_TEMPLATE_TRANSLATIONS.accountStatusFor, screenName, isLoggedInUser === true),
        "",
        ...getXwebShareTextLines(details),
        "",
        SHORT_TEMPLATE_TRANSLATIONS.shadowbanScannerByRoboin,
        SHORT_TEMPLATE_TRANSLATIONS.siteURL
    ].join("\n");

const getTweetSearchStatus = (searchability: TweetAnalysisResult["tweet"]["searchability"]): string =>
    ({
        possiblyUnsearchable: SHORT_TEMPLATE_TRANSLATIONS.tweetMayNotBeSearchable,
        searchable: SHORT_TEMPLATE_TRANSLATIONS.tweetSearchable,
        unsearchable: SHORT_TEMPLATE_TRANSLATIONS.tweetMayNotBeSearchable
    })[searchability];

const generateShortShareTextForTweet = (analyzer: TweetAnalysisResult): string => {
    const tweetSearchStatus = getTweetSearchStatus(analyzer.tweet.searchability);

    return `
${SHORT_TEMPLATE_TRANSLATIONS.accountUnderGraduatedAccessShort}
${SHORT_TEMPLATE_TRANSLATIONS.noSensitiveFlagOnTweet}
${SHORT_TEMPLATE_TRANSLATIONS.noAgeLimitOnTweet}
${tweetSearchStatus}

${SHORT_TEMPLATE_TRANSLATIONS.shadowbanScannerByRoboin}
${SHORT_TEMPLATE_TRANSLATIONS.siteURL}
    `.trim();
};

const generateShortShareTextForProfile = (analyzer: ProfileAnalysisResult): string => {
    const leadingText = getLeadingText(
        SHORT_TEMPLATE_TRANSLATIONS.accountStatusFor,
        analyzer.user.screenName,
        analyzer.user.isLoggedInUser
    );

    return `
${leadingText}

${SHORT_TEMPLATE_TRANSLATIONS.accountUnderGraduatedAccessShort}
${SHORT_TEMPLATE_TRANSLATIONS.accountNotFlaggedAsSensitive}
${SHORT_TEMPLATE_TRANSLATIONS.accountNotBlockedInAnyCountries}

${SHORT_TEMPLATE_TRANSLATIONS.shadowbanScannerByRoboin}
${SHORT_TEMPLATE_TRANSLATIONS.siteURL}
    `.trim();
};

const generateShareTextForTweet = (analyzer: TweetAnalysisResult): string => {
    if (isGraduatedAccessOnlyTweetIssue(analyzer)) return generateShortShareTextForTweet(analyzer);

    const isTweetSearchable = analyzer.tweet.searchability === "searchable";

    const translations = TRANSLATIONS[isJapanese ? "ja" : "en"];

    const accountSensitiveFlag = analyzer.user.shadowbanned
        ? translations.accountFlaggedAsSensitiveOrShadowbanned
        : translations.accountNotFlaggedAsSensitive;

    const profileSensitiveFlag = analyzer.user.sensitiveMediaInProfile
        ? translations.sensitiveFlagOnProfileMedia
        : translations.noSensitiveFlagOnProfileMedia;

    const withheldInCountries = analyzer.user.withheldInCountries.length
        ? translations.accountBlockedInSomeCountries
        : translations.accountNotBlockedInAnyCountries;

    const tweetSensitiveFlag = analyzer.tweet.possiblySensitive
        ? translations.sensitiveFlagOnTweet
        : translations.noSensitiveFlagOnTweet;

    const tweetAgeRestriction = analyzer.tweet.ageRestriction
        ? translations.ageLimitOnTweet
        : translations.noAgeLimitOnTweet;

    const tweetSearchStatus = isTweetSearchable ? translations.tweetSearchable : translations.tweetMayNotBeSearchable;

    return `
${accountSensitiveFlag}
${profileSensitiveFlag}
${withheldInCountries}
${tweetSensitiveFlag}
${tweetAgeRestriction}
${tweetSearchStatus}

${translations.shadowbanScannerByRoboin}
${translations.siteURL}
    `.trim();
};

const generateShareTextForProfile = (analyzer: ProfileAnalysisResult): string => {
    if (isGraduatedAccessOnlyProfileIssue(analyzer)) return generateShortShareTextForProfile(analyzer);

    const translations = TRANSLATIONS[isJapanese ? "ja" : "en"];

    const accountSensitiveFlag = analyzer.user.shadowbanned
        ? translations.accountFlaggedAsSensitiveOrShadowbanned
        : translations.accountNotFlaggedAsSensitive;

    const profileSensitiveFlag = analyzer.user.sensitiveMediaInProfile
        ? translations.sensitiveFlagOnProfileMedia
        : translations.noSensitiveFlagOnProfileMedia;

    const withheldInCountries = analyzer.user.withheldInCountries.length
        ? translations.accountBlockedInSomeCountries
        : translations.accountNotBlockedInAnyCountries;

    const leadingText = getLeadingText(
        translations.accountStatusFor,
        analyzer.user.screenName,
        analyzer.user.isLoggedInUser
    );

    return `
${leadingText}

${accountSensitiveFlag}
${profileSensitiveFlag}
${withheldInCountries}

${translations.shadowbanScannerByRoboin}
${translations.siteURL}
    `.trim();
};

export {
    generateShareTextForTweet,
    generateShareTextForProfile,
    generateShareTextForXwebProfile,
    generateShareTextForXwebTweet
};
