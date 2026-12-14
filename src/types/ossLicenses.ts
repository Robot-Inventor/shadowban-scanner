import { type } from "arktype";

const OSSLicensesSchema = type({
    license: "string",
    licenseText: "string",
    name: "string",
    repository: "string",
    "source?": "string | undefined",
    "version?": "string | undefined"
}).array();

type OSSLicenses = typeof OSSLicensesSchema.infer;
const isOSSLicenses = OSSLicensesSchema.allows;

export { type OSSLicenses, isOSSLicenses };
