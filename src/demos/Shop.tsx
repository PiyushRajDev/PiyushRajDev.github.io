"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Backend, PRODUCTS, search, type ShopEvent } from "./shop";

type Row = { id: string; score: number };

const nameOf = (id: string) => PRODUCTS.find((product) => product.id === id)!.name;
const showMs = (ms: number) =>
  ms < 1 ? "under 1 ms" : `${Math.round(ms).toLocaleString("en-US")} ms`;

export function Shop() {
  const [query, setQuery] = useState("");
  const [shared, setShared] = useState(false);
  const [trending, setTrending] = useState<Row[]>([]);
  const [waiting, setWaiting] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const backend = useRef<Backend | null>(null);

  // Only the read a visitor causes is timed. The refresh after the consumer has
  // caught up would otherwise replace the slow number straight away.
  const read = useCallback(async (timed: boolean) => {
    const source = backend.current;
    if (!source) return;
    if (timed) setWaiting((n) => n + 1);
    const { rows, ms } = await source.readTrending();
    if (source !== backend.current) return;
    setTrending(rows);
    if (!timed) return;
    setWaiting((n) => n - 1);
    setLast(ms);
  }, []);

  useEffect(
    () => () => {
      backend.current?.stop();
      backend.current = null;
    },
    [],
  );

  const act = (type: ShopEvent["type"], productId: string) => {
    backend.current ??= new Backend(shared, () => void read(false));
    void backend.current.publish({ type, productId });
    void read(true);
  };

  const switchConnection = (next: boolean) => {
    backend.current?.stop();
    backend.current = null;
    setShared(next);
    setTrending([]);
    setWaiting(0);
    setLast(null);
  };

  const results = search(query);

  return (
    <div className="demo shop">
      <div>
        <label className="shop__search">
          <span className="demo__label">Search the shop, typos welcome</span>
          <input
            type="search"
            value={query}
            placeholder="Try sneekers"
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <ul className="shop__results">
          {results.slice(0, 4).map((product) => (
            <li key={product.id}>
              <button type="button" onClick={() => act("product_click", product.id)}>
                <b>{product.name}</b>
                <span>
                  {product.brand}, ₹{product.price.toLocaleString("en-IN")}
                </span>
              </button>
              <button
                type="button"
                className="button button--quiet"
                onClick={() => act("add_to_cart", product.id)}
              >
                Add<span className="visually-hidden"> {product.name} to cart</span>
              </button>
            </li>
          ))}
        </ul>
        {results.length === 0 ? <p>Nothing matches “{query}”.</p> : null}
      </div>

      <div>
        <p className="demo__label">Trending now</p>
        <ol className="shop__trending">
          {trending.slice(0, 4).map(({ id, score }) => (
            <li key={id}>
              {nameOf(id)} <b>{score}</b>
            </li>
          ))}
        </ol>
        {trending.length === 0 ? (
          <p>Open or add something. A click counts 2, a cart add counts 5.</p>
        ) : null}
        <p className="demo__label shop__label">Cache read after your last click</p>
        <p
          className="shop__time"
          data-slow={(last !== null && last > 100) || undefined}
          role="status"
        >
          {waiting > 0 && shared ? "Waiting…" : last === null ? "None yet" : showMs(last)}
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={shared}
            onChange={(event) => switchConnection(event.target.checked)}
          />
          Bring back the bug
        </label>
      </div>
    </div>
  );
}
