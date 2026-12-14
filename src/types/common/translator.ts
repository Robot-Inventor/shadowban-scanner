import type enTranslation from "../../_locales/en/messages.json";
import { type } from "arktype";

type TranslationData = typeof enTranslation;
type TranslationKey = keyof TranslationData;
type TranslationFunction = (messageName: TranslationKey, substitutions?: string | string[]) => string;

// oxlint-disable-next-line no-magic-numbers
type TranslationSubstitutions = Parameters<TranslationFunction>[1];

const parseTranslationSubstitutionsSchema = type("string.json.parse").to("string | string[]");

const parseTranslationSubstitutions = (value: string): TranslationSubstitutions => {
    const parsed = parseTranslationSubstitutionsSchema(value);
    if (parsed instanceof type.errors) return;

    return parsed;
};

export { type TranslationData, type TranslationKey, type TranslationFunction, parseTranslationSubstitutions };
