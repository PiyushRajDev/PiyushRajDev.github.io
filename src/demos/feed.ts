/** The sample case from OASIX's site. Every person, number and brand is made up. */
export const POSTS = [
  {
    id: "cat",
    from: "biscuit.the.menace",
    where: "Reels",
    text: "he pays zero rent",
    likes: "640K",
    answer: false,
    reason: "A cat in a hat. We wish.",
    image: "/oasix/cat.jpg",
  },
  {
    id: "sale",
    from: "Noodle Planet",
    where: "X",
    text: "BUY 4 GET 4. ENDS TONIGHT. THIS IS NOT A DRILL",
    likes: "380",
    answer: false,
    reason: "A rival’s sale. Replying starts a price war.",
  },
  {
    id: "ramen",
    from: "maahi.eats",
    where: "Reels comments",
    text: "strawberry ice cream. in spicy ramen. trust me",
    likes: "9,204",
    answer: true,
    reason: "9,204 people liked the dare. No brand has done it.",
    image: "/oasix/ramen.jpg",
  },
  {
    id: "water",
    from: "aarav.tries",
    where: "Threads",
    text: "day 4 of learning to cook. today i burnt water",
    likes: "9",
    answer: false,
    reason: "Close, but nine likes. Not yet.",
  },
  {
    id: "visor",
    from: "nightshift.fm",
    where: "Shorts",
    text: "me opening my laptop at 9:01",
    likes: "256K",
    answer: false,
    reason: "That trend peaked last week.",
  },
] as const;

export const DRAFT = {
  decision: "Put ice cream in it. On camera.",
  shots: [
    { time: "0 to 2 s", shot: "Dead stare at the bowl", line: "you said ice cream. in ramen." },
    { time: "2 to 5 s", shot: "Strawberry scoop, way too close", line: "fine." },
    { time: "5 to 8 s", shot: "Noodles up, blow once", line: "it’s 2:14am. nobody stop us." },
    { time: "8 to 12 s", shot: "First bite, no cutaway", line: "wait. why is it good." },
  ],
  reply: "we did it. it’s on our page. please don’t call the police.",
} as const;
