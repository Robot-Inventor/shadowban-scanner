/* oxlint-disable max-lines */
// oxlint-disable-next-line import-x/no-unassigned-import
import "@material/web/button/filled-button";
import { LitElement, type PropertyValues, css, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { TranslationKey } from "../../types/common/translator";
import { classMap } from "lit/directives/class-map.js";

const WARNING_TOOLTIP_FLIP_THRESHOLD_PX = 120;
const WARNING_TOOLTIP_VIEWPORT_MARGIN_PX = 8;
const WARNING_TOOLTIP_LIGHT_TEXT_SUM_THRESHOLD = 384;
const RGB_CHANNEL_COUNT = 3;

type SbsMessageDetails = Array<
    | TranslationKey
    | {
          messageName: TranslationKey;
          substitutions: string | string[] | undefined;
      }
>;

@customElement("sbs-message")
class SbsMessage extends LitElement {
    @property({ reflect: true })
    public summary: TranslationKey = "tweetNoProblem";

    @property({ reflect: true, type: Array })
    public details: SbsMessageDetails = [];

    @property({ reflect: true, type: Array })
    public notes: TranslationKey[] = [];

    @property({ reflect: true, type: String })
    public warning?: TranslationKey;

    @property({ reflect: true, type: Boolean })
    public isAlert = false;

    @property({ reflect: true, type: Boolean })
    public isExpanded = false;

    @property({ reflect: true, type: Boolean })
    public isFocalMode = false;

    @property({ reflect: true, type: Boolean })
    public isTweetButtonShown = false;

    @property({ reflect: true, type: Boolean })
    public isNoteShown = false;

    @property({ attribute: false, reflect: true })
    public onRenderedCallback?: undefined | (() => void);

    @property({ reflect: true, type: String })
    public textColor = "white";

    @state()
    private isWarningTooltipOpen = false;

    @state()
    private isWarningTooltipFlipped = false;

    @state()
    private isWarningTooltipDismissed = false;

    @state()
    // oxlint-disable-next-line no-magic-numbers
    private warningTooltipShiftX = 0;

    public static override styles = css`
        * {
            font-family: sans-serif;
        }

        a {
            color: inherit;
        }

        .shadowban-scanner-message {
            --message-background-color: var(--message-background-color-red);

            color: var(--md-sys-color-on-primary);
            padding: 1em;
            border-radius: 0.5em;
            background: var(--message-background-color);
        }

        .shadowban-scanner-message .twemoji {
            height: 1em;
            width: 1em;
            margin-right: 0.25em;
            vertical-align: middle;
        }

        .shadowban-scanner-message-no-problem {
            --message-background-color: var(--message-background-color-green);
        }

        .shadowban-scanner-message button {
            cursor: pointer;
            color: inherit;
            border: none;
            background: none;
        }

        .shadowban-scanner-message .shadowban-scanner-collapsed-content {
            display: none;
        }

        .shadowban-scanner-message ul {
            line-height: inherit;
            margin: 0.75rem 0 0 0;
            padding: 0;
        }

        .shadowban-scanner-message ul li {
            list-style: none;
        }

        .shadowban-scanner-message-warning {
            margin-top: 0.75em;
        }

        .shadowban-scanner-message-note {
            opacity: 0.8;
            font-size: 0.8em;
            margin-top: 0.75em;
        }

        .shadowban-scanner-message-note + .shadowban-scanner-message-note {
            margin-top: 0.5em;
        }

        .shadowban-scanner-message md-filled-button {
            margin-top: 0.5em;
            width: 100%;
            --md-filled-button-container-color: rgb(255 255 255 / 0.2);
            --md-ripple-hover-color: white;
            --md-ripple-pressed-color: white;
            --_container-shadow-color: rgb(0 0 0 / 0.3);
        }

        [data-sb-translation] {
            display: inline-block;
            min-width: 15em;
            min-height: 1em;
            border-radius: 0.25em;
            background-image: linear-gradient(90deg, transparent 40%, rgb(175 175 175 / 0.7) 80%, transparent 100%);
            background-size: 200% 100%;
            animation: loading-animation 1.5s linear infinite;
        }

        .shadowban-scanner-message .shadowban-scanner-warning-wrapper {
            position: relative;
            display: inline-block;
            margin-left: 0.25em;
            vertical-align: middle;
        }

        .shadowban-scanner-message .shadowban-scanner-warning-button {
            display: inline-flex;
            padding: 0.35em;
            line-height: 0;
            border-radius: 50%;
        }

        .shadowban-scanner-warning-icon {
            display: block;
            width: 1em;
            height: 1em;
        }

        .shadowban-scanner-message .shadowban-scanner-message-warning-icon {
            display: inline-block;
            margin-right: 0.25em;
            vertical-align: middle;
        }

        .shadowban-scanner-message .shadowban-scanner-message-summary {
            font-feature-settings: "palt";
        }

        .shadowban-scanner-message .shadowban-scanner-warning-name {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            min-width: 0;
            min-height: 0;
            background: none;
            white-space: nowrap;
        }

        .shadowban-scanner-message .shadowban-scanner-warning-tooltip {
            position: absolute;
            bottom: calc(100% + 0.5em);
            left: 50%;
            z-index: 1;
            width: max-content;
            max-width: min(20rem, 80vw);
            min-width: 0;
            min-height: 0;
            padding: 0.75em;
            border-radius: 0.5em;
            background: var(--md-sys-color-on-primary);
            color: var(--warning-tooltip-text-color);
            box-shadow: 0 0.25em 1em rgb(0 0 0 / 0.3);
            opacity: 0;
            visibility: hidden;
            --warning-tooltip-shift-y: 0.25em;
            transform: translateX(calc(-50% + var(--warning-tooltip-shift-x, 0px)))
                translateY(var(--warning-tooltip-shift-y));
            transition:
                opacity 0.15s,
                transform 0.15s,
                visibility 0s 0.15s;
            pointer-events: none;
        }

        .shadowban-scanner-message .shadowban-scanner-warning-wrapper:hover .shadowban-scanner-warning-tooltip,
        .shadowban-scanner-message .shadowban-scanner-warning-wrapper:focus-within .shadowban-scanner-warning-tooltip,
        .shadowban-scanner-message .shadowban-scanner-warning-wrapper-open .shadowban-scanner-warning-tooltip {
            opacity: 1;
            visibility: visible;
            transform: translateX(calc(-50% + var(--warning-tooltip-shift-x, 0px))) translateY(0);
            transition:
                opacity 0.15s,
                transform 0.15s;
        }

        .shadowban-scanner-message .shadowban-scanner-warning-wrapper-flipped .shadowban-scanner-warning-tooltip {
            top: calc(100% + 0.5em);
            bottom: auto;
            --warning-tooltip-shift-y: -0.25em;
        }

        .shadowban-scanner-message .shadowban-scanner-warning-tooltip::after {
            content: "";
            position: absolute;
            left: calc(50% - var(--warning-tooltip-shift-x, 0px));
            bottom: -0.5em;
            transform: translateX(-50%);
            border: 0.5em solid transparent;
            border-top-color: var(--md-sys-color-on-primary);
            border-bottom: none;
        }

        .shadowban-scanner-message
            .shadowban-scanner-warning-wrapper-flipped
            .shadowban-scanner-warning-tooltip::after {
            top: -0.5em;
            bottom: auto;
            border-top: none;
            border-bottom: 0.5em solid var(--md-sys-color-on-primary);
        }

        .shadowban-scanner-message
            .shadowban-scanner-warning-wrapper-dismissed:hover
            .shadowban-scanner-warning-tooltip,
        .shadowban-scanner-message
            .shadowban-scanner-warning-wrapper-dismissed:focus-within
            .shadowban-scanner-warning-tooltip {
            opacity: 0;
            visibility: hidden;
        }

        @keyframes loading-animation {
            0% {
                background-position: 200% 0%;
                opacity: 1;
            }
            100% {
                background-position: 0% 0%;
                opacity: 1;
            }
        }
    `;

    private expand(): void {
        this.isExpanded = true;
    }

    private getWarningTooltipTextColor(): string {
        const rgbValues = this.textColor.match(/\d+/gu);
        if (!rgbValues || rgbValues.length < RGB_CHANNEL_COUNT) return "black";

        const brightnessSum = rgbValues
            // oxlint-disable-next-line no-magic-numbers
            .slice(0, RGB_CHANNEL_COUNT)
            .map((value) => Number.parseInt(value, 10))
            .reduce((total, value) => total + value);

        return brightnessSum < WARNING_TOOLTIP_LIGHT_TEXT_SUM_THRESHOLD ? "white" : "black";
    }

    private updateWarningTooltipPosition(event: Event): void {
        this.isWarningTooltipDismissed = false;

        const { currentTarget } = event;
        if (!(currentTarget instanceof HTMLElement)) return;

        this.isWarningTooltipFlipped = currentTarget.getBoundingClientRect().top < WARNING_TOOLTIP_FLIP_THRESHOLD_PX;

        const wrapper = currentTarget.closest(".shadowban-scanner-warning-wrapper");
        if (!(wrapper instanceof HTMLElement)) return;

        const tooltip = wrapper.querySelector(".shadowban-scanner-warning-tooltip");
        if (!(tooltip instanceof HTMLElement)) return;

        const wrapperRect = wrapper.getBoundingClientRect();
        const bubbleWidth = tooltip.offsetWidth;
        // oxlint-disable-next-line no-magic-numbers
        const desiredLeft = wrapperRect.left + wrapperRect.width / 2 - bubbleWidth / 2;
        const clampedLeft = Math.min(
            Math.max(desiredLeft, WARNING_TOOLTIP_VIEWPORT_MARGIN_PX),
            Math.max(
                WARNING_TOOLTIP_VIEWPORT_MARGIN_PX,
                window.innerWidth - WARNING_TOOLTIP_VIEWPORT_MARGIN_PX - bubbleWidth
            )
        );

        this.warningTooltipShiftX = Math.round(clampedLeft - desiredLeft);
    }

    private toggleWarningTooltip(event: Event): void {
        event.preventDefault();
        event.stopPropagation();
        this.updateWarningTooltipPosition(event);
        this.isWarningTooltipOpen = !this.isWarningTooltipOpen;
        this.isWarningTooltipDismissed = !this.isWarningTooltipOpen;
    }

    private closeWarningTooltipOnEscape(event: Event): void {
        if (!(event instanceof KeyboardEvent) || event.key !== "Escape") return;

        this.isWarningTooltipOpen = false;
        this.isWarningTooltipDismissed = true;

        const { currentTarget } = event;
        if (currentTarget instanceof HTMLElement) {
            currentTarget.blur();
        }
    }

    private closeWarningTooltipOnFocusOut(): void {
        this.isWarningTooltipOpen = false;
    }

    private tweetButtonClicked(event: Event): void {
        event.preventDefault();
        const newEvent = new Event("tweetButtonClick", { bubbles: true, composed: true });
        this.dispatchEvent(newEvent);
    }

    private tweetButtonTouched(event: Event): void {
        event.preventDefault();
        const newEvent = new Event("tweetButtonTouch", { bubbles: true, composed: true });
        this.dispatchEvent(newEvent);
    }

    public override firstUpdated(_changedProperties: PropertyValues): void {
        if (this.onRenderedCallback) {
            this.onRenderedCallback();
        }

        super.firstUpdated(_changedProperties);
    }

    private getShowMoreButton(): "" | ReturnType<typeof html> {
        if (this.isExpanded) return "";

        return html`<button @click=${this.expand.bind(this)} data-sb-translation="showMore"></button>`;
    }

    private static getAlertIcon(): ReturnType<typeof html> {
        return html`
            <svg
                class="shadowban-scanner-warning-icon"
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
                focusable="false"
                xmlns="http://www.w3.org/2000/svg"
            >
                <circle cx="32.083" cy="32.083" r="28.917" stroke-width="6" stroke="currentColor" fill="none"></circle>
                <path
                    d="M29.9792 35.2661L29.2766 16.5928H34.7706L34.0496 35.2661H29.9792ZM31.9767 49.4072C31.4142 49.4072 30.8907 49.2666 30.4063 48.9853C29.9376 48.7041 29.5547 48.329 29.2578 47.8603C28.9766 47.3759 28.8359 46.8446 28.8359 46.2664C28.8359 45.3757 29.1406 44.6257 29.7501 44.0163C30.3751 43.3912 31.1173 43.0787 31.9767 43.0787C32.8674 43.0787 33.6175 43.3912 34.2269 44.0163C34.8519 44.6257 35.1644 45.3757 35.1644 46.2664C35.1644 47.1258 34.8519 47.8681 34.2269 48.4931C33.6175 49.1025 32.8674 49.4072 31.9767 49.4072Z"
                    fill="currentColor"
                ></path>
            </svg>
        `;
    }

    private getWarningIcon(): "" | ReturnType<typeof html> {
        if (!this.warning || this.isExpanded) return "";

        const wrapperClasses = classMap({
            "shadowban-scanner-warning-wrapper": true,
            "shadowban-scanner-warning-wrapper-dismissed": this.isWarningTooltipDismissed,
            "shadowban-scanner-warning-wrapper-flipped": this.isWarningTooltipFlipped,
            "shadowban-scanner-warning-wrapper-open": this.isWarningTooltipOpen
        });

        return html`
            <span
                class=${wrapperClasses}
                style="--warning-tooltip-shift-x: ${this.warningTooltipShiftX}px;"
                @mouseenter=${this.updateWarningTooltipPosition.bind(this)}
                @focusin=${this.updateWarningTooltipPosition.bind(this)}
            >
                <button
                    type="button"
                    class="shadowban-scanner-warning-button"
                    aria-expanded=${this.isWarningTooltipOpen}
                    @click=${this.toggleWarningTooltip.bind(this)}
                    @keydown=${this.closeWarningTooltipOnEscape.bind(this)}
                    @focusout=${this.closeWarningTooltipOnFocusOut.bind(this)}
                >
                    ${SbsMessage.getAlertIcon()}
                    <span class="shadowban-scanner-warning-name" data-sb-translation=${this.warning}></span>
                </button>
                <span
                    class="shadowban-scanner-warning-tooltip"
                    role="tooltip"
                    data-sb-translation=${this.warning}
                ></span>
            </span>
        `;
    }

    private getWarning(): "" | ReturnType<typeof html> {
        if (!this.warning) return "";

        const warningClasses = classMap({
            "shadowban-scanner-collapsed-content": !this.isExpanded,
            "shadowban-scanner-message-warning": true
        });

        return html`<div class=${warningClasses}>
            <span class="shadowban-scanner-message-warning-icon">${SbsMessage.getAlertIcon()}</span
            ><span data-sb-translation=${this.warning}></span>
        </div>`;
    }

    private getDetails(): "" | ReturnType<typeof html> {
        if (!this.details.length) return "";

        return html`<ul class="${this.isExpanded ? "" : "shadowban-scanner-collapsed-content"}">
            ${this.details.map((detail) => {
                if (typeof detail === "string") {
                    return html` <li data-sb-enable-twemoji data-sb-translation=${detail}></li> `;
                }

                return html`
                    <li
                        data-sb-enable-twemoji
                        data-sb-translation=${detail.messageName}
                        data-sb-translation-substitutions=${JSON.stringify(detail.substitutions)}
                    ></li>
                `;
            })}
        </ul>`;
    }

    private getNotes(): "" | Array<ReturnType<typeof html>> {
        if (!this.notes.length) return "";

        const notesClasses = classMap({
            "shadowban-scanner-collapsed-content": !this.isExpanded,
            "shadowban-scanner-message-note": true
        });

        return this.notes.map((note) => html` <div class=${notesClasses} data-sb-translation=${note}></div> `);
    }

    private getTweetButton(): "" | ReturnType<typeof html> {
        const tweetButtonClasses = classMap({
            "shadowban-scanner-collapsed-content": !this.isExpanded
        });

        return this.isTweetButtonShown
            ? html`<md-filled-button
                  @click=${this.tweetButtonClicked.bind(this)}
                  @touchend=${this.tweetButtonTouched.bind(this)}
                  class=${tweetButtonClasses}
                  data-sb-translation="tweetTheResults"
              ></md-filled-button>`
            : "";
    }

    private static cancelClickEvent(event: Event): void {
        event.stopPropagation();
    }

    protected override render(): ReturnType<typeof html> {
        const outerClasses = classMap({
            "focal-mode": this.isFocalMode,
            "shadowban-scanner-message": true,
            "shadowban-scanner-message-no-problem": !this.isAlert
        });

        return html`
            <div
                class=${outerClasses}
                style="--md-sys-color-on-primary: ${this.textColor}; --warning-tooltip-text-color: ${this.getWarningTooltipTextColor()};"
                @click=${SbsMessage.cancelClickEvent.bind(this)}
            >
                <span class="shadowban-scanner-message-summary" data-sb-translation=${this.summary}></span
                >${this.getWarningIcon()} ${this.getShowMoreButton()} ${this.getDetails()} ${this.getWarning()}
                ${this.getNotes()} ${this.getTweetButton()}
            </div>
        `;
    }
}

declare global {
    interface HTMLElementTagNameMap {
        "sbs-message": SbsMessage;
    }
}

export { type SbsMessageDetails, SbsMessage };
