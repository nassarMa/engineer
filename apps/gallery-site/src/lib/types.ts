/** Integer amount in minor units (agorot, cents). Never a float. */
export type Money = number;

export type PaintingStatus = "available" | "reserved" | "sold";

/** A point of interest on the canvas, in percent from the top-left corner. */
export type Detail = { x: number; y: number; caption: string };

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
  /** Average colour of the canvas, used for its edges. */
  tone: string;
  /** Four colours picked from the painting: the dabs. */
  palette: string[];
  /** The room: a wall colour mixed from the painting, and the text colour that reads on it. */
  wall: string;
  fg: string;
  /** One sentence shown in the room. */
  line: string;
  /** Two sentences shown on the painting's page. */
  story: string;
  /** Three places worth a closer look. */
  details: Detail[];
};

export type Buyer = {
  name: string;
  phone: string;
  city: string;
  note?: string;
};
