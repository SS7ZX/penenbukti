import "server-only";
import QRCode from "qrcode";
const options = { errorCorrectionLevel: "M", margin: 2, width: 320 } as const;
export const qrDataUrl = (url: string) => QRCode.toDataURL(url, options);
export const qrBuffer = (url: string) => QRCode.toBuffer(url, options);
