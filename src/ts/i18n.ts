import i18next, { t as translate } from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { isNonEmptyArray } from "@robot-inventor/ts-utils";
import translationEn from "../translations/en.json";
import translationEs from "../translations/es.json";
import translationHi from "../translations/hi.json";
import translationId from "../translations/id.json";
import translationJa from "../translations/ja.json";
import translationPt from "../translations/pt.json";
import translationTh from "../translations/th.json";
// oxlint-disable-next-line import/max-dependencies
import translationTr from "../translations/tr.json";

const isCrawler = (): boolean => {
    const crawlerUserAgents = ["googlebot", "bingbot", "google-inspectiontool", "y!j", "yahoo!"] as const;
    const result = crawlerUserAgents.some((crawlerUserAgent) =>
        navigator.userAgent.toLowerCase().includes(crawlerUserAgent)
    );

    return result;
};

const translations = {
    en: translationEn,
    es: translationEs,
    hi: translationHi,
    id: translationId,
    ja: translationJa,
    pt: translationPt,
    th: translationTh,
    tr: translationTr
} as const;

const initI18next = async (): Promise<void> => {
    // i18next expects a mutable array
    // oxlint-disable-next-line roboin/require-as-const
    const languageDetectionOrderDefault = [
        "querystring",
        "cookie",
        "localStorage",
        "sessionStorage",
        "navigator",
        "htmlTag",
        "path",
        "subdomain"
    ];

    // i18next expects a mutable array
    // oxlint-disable-next-line roboin/require-as-const
    const languageDetectionOrderCrawler = [
        "querystring",
        "path",
        "cookie",
        "localStorage",
        "sessionStorage",
        "navigator",
        "htmlTag",
        "subdomain",
        "cookie",
        "localStorage",
        "sessionStorage"
    ];

    // oxlint-disable-next-line import-x/no-named-as-default-member
    await i18next.use(LanguageDetector).init({
        detection: {
            convertDetectedLanguage: (lng) => {
                const splitLng = lng.split("-");

                return isNonEmptyArray(splitLng) ? splitLng[0] : lng;
            },
            order: isCrawler() ? languageDetectionOrderCrawler : languageDetectionOrderDefault
        },
        fallbackLng: "en",
        resources: Object.fromEntries(
            Object.entries(translations).map(([languageCode, translation]) => [
                languageCode,
                {
                    translation: { ...translation }
                }
            ])
        ),
        supportedLngs: Object.keys(translations)
    });
};

const applyTranslations = (): void => {
    document.documentElement.lang = i18next.language;

    const translationTargets = document.querySelectorAll("[data-translation]");
    translationTargets.forEach((target) => {
        const key = target.getAttribute("data-translation");
        if (!key) {
            throw new Error("data-translation attribute is not set.");
        }

        const targetAttribute = target.getAttribute("data-translation-attribute");
        if (targetAttribute) {
            target.setAttribute(targetAttribute, translate(key));
        } else {
            target.innerHTML = translate(key);
        }
    });
};

export { applyTranslations, initI18next, isCrawler };
