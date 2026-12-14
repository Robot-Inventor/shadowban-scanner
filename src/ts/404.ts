import "../css/style.css";
import "../css/404.css";
import { applyTranslations, initI18next } from "./i18n";
import i18next from "i18next";

const main = async (): Promise<void> => {
    await initI18next();

    applyTranslations();
    i18next.on("languageChanged", applyTranslations);
};

void main();
