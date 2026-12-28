/** From trendy/scripts/seed.ts. */
export const PRODUCTS = [
  {
    id: "kurta",
    name: "Anarkali Kurta Set",
    brand: "Biba",
    tags: "ethnic wear cotton festive printed",
    price: 1299,
  },
  {
    id: "sneakers",
    name: "Classic White Sneakers",
    brand: "Puma",
    tags: "footwear casual leather everyday",
    price: 2499,
  },
  {
    id: "chinos",
    name: "Slim Fit Chinos",
    brand: "Marks & Spencer",
    tags: "casual wear stretch office",
    price: 1799,
  },
  {
    id: "dress",
    name: "Floral Maxi Dress",
    brand: "W",
    tags: "casual wear summer rayon",
    price: 1599,
  },
  {
    id: "handbag",
    name: "Leather Handbag",
    brand: "Baggit",
    tags: "accessories vegan office tote",
    price: 1999,
  },
  {
    id: "shoes",
    name: "Sports Running Shoes",
    brand: "Nike",
    tags: "footwear mesh cushioned",
    price: 3499,
  },
  {
    id: "saree",
    name: "Silk Saree",
    brand: "Nalli",
    tags: "ethnic wear wedding traditional",
    price: 8999,
  },
  { id: "yoga", name: "Yoga Pants", brand: "Decathlon", tags: "sportswear flex gym", price: 799 },
] as const;

/** How much each event adds to a product's trending score, from stream.consumer.ts. */
export const WEIGHTS = { product_click: 2, add_to_cart: 5 } as const;
export type ShopEvent = { type: keyof typeof WEIGHTS; productId: string };

/** Edits needed to turn one word into another. A swap of neighbours counts as one. */
export function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** The same allowance as Elasticsearch's fuzziness AUTO. */
const allowance = (word: string) => (word.length < 3 ? 0 : word.length < 6 ? 1 : 2);

const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** Name counts three times, brand twice, everything else once. */
export function search(query: string) {
  const terms = words(query);
  if (!terms.length) return [...PRODUCTS];
  const score = (text: string, weight: number) => {
    let best = 0;
    for (const term of terms) {
      for (const word of words(text)) {
        const edits = distance(term, word);
        if (edits <= allowance(term)) best = Math.max(best, weight / (1 + edits));
        else if (term.length > 1 && word.startsWith(term)) best = Math.max(best, weight * 0.9);
      }
    }
    return best;
  };
  return PRODUCTS.map((product) => ({
    product,
    score: Math.max(score(product.name, 3), score(product.brand, 2), score(product.tags, 1)),
  }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.product);
}

/** A Redis connection answers one command at a time, in order. */
class Connection {
  private tail: Promise<unknown> = Promise.resolve();

  run<T>(command: () => T | Promise<T>): Promise<T> {
    const result = this.tail.then(command);
    this.tail = result.catch(() => undefined);
    return result;
  }
}

/** XREADGROUP ... BLOCK 2000 */
const BLOCK_MS = 2000;

/**
 * The part of StyleSense that had the bug. The consumer waits on the stream
 * with a blocking read. On a shared connection, every other command queues
 * behind that wait, including the write that would have ended it.
 */
export class Backend {
  private readonly main = new Connection();
  private readonly reader: Connection;
  private readonly stream: ShopEvent[] = [];
  private readonly trending = new Map<string, number>();
  private wake: (() => void) | undefined;
  private running = true;

  private readonly onTrending: () => void;
  private readonly blockMs: number;

  constructor(shared: boolean, onTrending: () => void, blockMs = BLOCK_MS) {
    this.onTrending = onTrending;
    this.blockMs = blockMs;
    this.reader = shared ? this.main : new Connection();
    void this.consume();
  }

  /** Reads the trending list, and reports how long Redis took to answer. */
  async readTrending() {
    const startedAt = performance.now();
    const rows = await this.main.run(() =>
      [...this.trending].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score),
    );
    return { rows, ms: performance.now() - startedAt };
  }

  publish(event: ShopEvent) {
    return this.main.run(() => {
      this.stream.push(event);
      this.wake?.();
    });
  }

  stop() {
    this.running = false;
    this.wake?.();
  }

  private async consume() {
    while (this.running) {
      const events = await this.reader.run(() => this.blockingRead());
      if (!events.length) continue;
      await this.main.run(() => {
        for (const { type, productId } of events) {
          this.trending.set(productId, (this.trending.get(productId) ?? 0) + WEIGHTS[type]);
        }
      });
      if (this.running) this.onTrending();
    }
  }

  private async blockingRead() {
    if (!this.stream.length && this.running) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, this.blockMs);
        this.wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
      this.wake = undefined;
    }
    return this.stream.splice(0);
  }
}
