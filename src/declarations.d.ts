declare module "jpeg-js" {
  export interface DecodedJpeg {
    width: number;
    height: number;
    data: Uint8Array;
  }
  export function decode(
    jpegData: Uint8Array | Buffer,
    opts?: { useTArray?: boolean; formatAsRGBA?: boolean }
  ): DecodedJpeg;
}

declare module "pngjs" {
  export class PNG {
    width: number;
    height: number;
    data: Buffer;
    static sync: {
      read(buffer: Buffer): { width: number; height: number; data: Buffer };
    };
  }
}
