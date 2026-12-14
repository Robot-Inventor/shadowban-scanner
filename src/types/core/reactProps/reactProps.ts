import { type } from "arktype";

const cellInnerDivPropsSchema = type({
    children: {
        "_owner?": type({
            key: "string"
        }).or("undefined")
    }
});

type CellInnerDivProps = typeof cellInnerDivPropsSchema.infer;
const isCellInnerDivProps = cellInnerDivPropsSchema.allows;

const tombstoneGrandchildMainPropsSchema = type({
    props: {
        entry: {
            conversationPosition: {
                /**
                 * If true, the account may be suspended.
                 * If false, the account may exist but the tweet is hidden.
                 */
                "showReplyContext?": "boolean | undefined"
            },
            type: "'tombstone'"
        }
    }
});

const tombstoneGrandchildPropsSchema = type({
    children: tombstoneGrandchildMainPropsSchema.or([tombstoneGrandchildMainPropsSchema, "...", "unknown[]"])
});

/**
 * (tombstones' cell inner div) > div > div  <- This element is the tombstone's grandchild and has detailed information.
 */
type TombstoneGrandchildProps = typeof tombstoneGrandchildPropsSchema.infer;
const isTombstoneGrandchildProps = tombstoneGrandchildPropsSchema.allows;

export { type CellInnerDivProps, isCellInnerDivProps, type TombstoneGrandchildProps, isTombstoneGrandchildProps };
