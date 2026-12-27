/* qrcode-generator 1.5.2 by Kazuhiko Arase, MIT licence (see the header of qrcode.js). Only what we use is typed here. */
type QRCode = { addData(data: string): void; make(): void; getModuleCount(): number; isDark(row: number, col: number): boolean };
declare const qrcode: (typeNumber: 0, errorCorrectionLevel: "L" | "M" | "Q" | "H") => QRCode;
export default qrcode;
