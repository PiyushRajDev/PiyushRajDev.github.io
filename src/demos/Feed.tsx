"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { DRAFT, POSTS } from "./feed";

export function Feed() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const next = useRef<HTMLButtonElement>(null);
  const post = POSTS[index];
  const decided = answers.length > index;
  const done = index >= POSTS.length;

  // The two choices are replaced by one button, so move the focus along.
  useEffect(() => {
    if (answers.length) next.current?.focus({ preventScroll: true });
  }, [answers.length, done]);

  if (done) {
    const agreed = POSTS.filter((one, i) => one.answer === answers[i]).length;
    return (
      <div className="demo feed">
        <div>
          <p className="demo__label" role="status">
            You agreed with OASIX on {agreed} of {POSTS.length} posts. Here is the draft it makes
            from the one it picked:
          </p>
          <p className="feed__decision">{DRAFT.decision}</p>
          <button
            ref={next}
            type="button"
            className="button"
            onClick={() => {
              setIndex(0);
              setAnswers([]);
            }}
          >
            Start again
          </button>
        </div>
        <ol className="feed__shots">
          {DRAFT.shots.map((shot) => (
            <li key={shot.time}>
              <b>{shot.time}</b> {shot.shot}: “{shot.line}”
            </li>
          ))}
          <li>
            <b>Reply</b> “{DRAFT.reply}”
          </li>
        </ol>
      </div>
    );
  }

  const image = "image" in post ? post.image : null;
  const choose = (answer: boolean) => setAnswers((all) => [...all, answer]);

  return (
    <div className="demo feed">
      <div className="feed__post">
        {image ? <Image src={image} alt="" width={240} height={320} /> : null}
        <div>
          <p>
            <b>{post.from}</b> on {post.where}
          </p>
          <p className="feed__text">{post.text}</p>
          <p>{post.likes} likes</p>
        </div>
      </div>
      <div>
        <p className="demo__label">
          Post {index + 1} of {POSTS.length}. You run a spicy ramen brand. Would you answer this?
        </p>
        <p className="feed__verdict" role="status">
          {decided ? `OASIX ${post.answer ? "answers it" : "skips it"}. ${post.reason}` : ""}
        </p>
        <div className="feed__buttons">
          {decided ? (
            <button ref={next} type="button" className="button" onClick={() => setIndex(index + 1)}>
              {index + 1 < POSTS.length ? "Next post" : "See the draft"}
            </button>
          ) : (
            <>
              <button type="button" className="button" onClick={() => choose(true)}>
                Answer it
              </button>
              <button type="button" className="button button--quiet" onClick={() => choose(false)}>
                Skip it
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
