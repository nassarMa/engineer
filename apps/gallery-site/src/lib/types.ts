/** Integer amount in minor units (agorot, cents). Never a float. */
export type Money = number;

export type PaintingStatus = "available" | "reserved" | "sold";

export type Painting = {
  slug: string;
  /** Base name of the files in /public/paintings. */
  file: string;
  title: string;
  year?: number;
  medium: string;
  /** Centimetres. */
  size: { w: number; h: number };
  /** width / height of the image. */
  ratio: number;
  price: Money;
  status: PaintingStatus;
  /** Average colour, used for the canvas edges and the loading tone. */
  tone: string;
  palette: string[];
  /** One sentence shown in the hall. */
  line: string;
  /** Two sentences shown on the work page. */
  story: string;
};

export type Buyer = {
  name: string;
  phone: string;
  city: string;
  note?: string;
};
