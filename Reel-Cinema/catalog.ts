export const movies = {
  0: [
    "Nobody 2",
    "Action",
    89,
    "R",
    "A family vacation goes sideways when Hutch crosses paths with a corrupt sheriff and a local crime boss.",
    "Bob Odenkirk, Connie Nielsen, Sharon Stone",
  ],
  1: [
    "F1 The Movie",
    "Action",
    155,
    "PG-13",
    "Once a rising star in Formula 1, Sonny Hayes returns to the grid to save a struggling team alongside a talented rookie.",
    "Brad Pitt, Kerry Condon, Damson Idris",
  ],
  2: [
    "The Naked Gun",
    "Comedy",
    85,
    "PG-13",
    "Frank Drebin Jr. follows in his father’s footsteps as he investigates a death that could spell the end of Police Squad.",
    "Liam Neeson, Pamela Anderson, Paul Walter Hauser",
  ],
  3: [
    "Sketch",
    "Adventure",
    92,
    "PG",
    "When a sketchbook falls into a mysterious pond, a girl and her brother must round up her drawings before they take over town.",
    "Tony Hale, D’Arcy Carden, Bianca Belle",
  ],
  4: [
    "The Bad Guys 2",
    "Animation",
    104,
    "PG",
    "A crew of reformed criminals gets pulled into one more heist by a new team of thieves.",
    "Sam Rockwell, Marc Maron, Awkwafina",
  ],
  5: [
    "Dune: Part Two",
    "Sci-Fi",
    166,
    "PG-13",
    "Paul Atreides joins Chani and the Fremen as he faces a choice between love and the fate of the known universe.",
    "Timothée Chalamet, Zendaya, Rebecca Ferguson",
  ],
  6: [
    "The Wild Robot",
    "Animation",
    102,
    "PG",
    "Stranded on an island, a service robot learns to survive the wilderness and becomes a parent to an orphaned gosling.",
    "Lupita Nyong’o, Pedro Pascal, Kit Connor",
  ],
  7: [
    "Interstellar",
    "Sci-Fi",
    169,
    "PG-13",
    "With Earth running out of food, a former pilot travels through a wormhole in search of a new home for humanity.",
    "Matthew McConaughey, Anne Hathaway, Jessica Chastain",
  ],
  9: [
    "The Fall Guy",
    "Action",
    126,
    "PG-13",
    "A stuntman returns to work on his ex’s first film, only to find himself investigating the disappearance of its leading man.",
    "Ryan Gosling, Emily Blunt, Aaron Taylor-Johnson",
  ],
  11: [
    "Flow",
    "Animation",
    85,
    "PG",
    "As floodwaters rise, a solitary cat finds refuge aboard a boat with a very unlikely crew.",
    "An animated film without dialogue, directed by Gints Zilbalodis",
  ],
};
export const ids = [1, 0, 2, 3, 4, 5, 6, 7, 9, 11],
  venues = [
    ["Riverside", "2D • Dolby 7.1", 10],
    ["Midtown", "Laser • Atmos", 13],
    ["Grand Central", "XL • Recliners", 15],
  ];
export const treats = [
  ["Salted popcorn", "Large tub", 6],
  ["Fountain soda", "20 oz", 4],
  ["Nachos", "With cheese dip", 8],
];

export const meta = (i) =>
  movies[i][1] +
  "　·　" +
  Math.floor(movies[i][2] / 60) +
  "h " +
  (movies[i][2] % 60) +
  "m　·　" +
  movies[i][3];
export const now = () => Math.floor(Date.now() / 1000);
function offset(t: number) {
  const y = new Date(t).getUTCFullYear();
  const sun = (month: number, day: number, h: number) =>
    Date.UTC(
      y,
      month,
      day + ((7 - new Date(Date.UTC(y, month, day)).getUTCDay()) % 7),
      h,
    );
  return t >= sun(2, 8, 7) && t < sun(10, 1, 6) ? 4 : 5;
}
export const iso = (n: number) =>
  new Date(Date.now() - offset(Date.now()) * 3600000 + n * 86400000)
    .toISOString()
    .slice(0, 10);
export function pretty(date: string) {
  const t = new Date(date + "T12:00:00Z");
  return (
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][t.getUTCDay()] +
    ", " +
    [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ][t.getUTCMonth()] +
    " " +
    t.getUTCDate()
  );
}
export function details(id: string) {
  const [film, v, date, k] = id.split("/"),
    hour = 11 + 3 * Number(k),
    mins = 15 * Number(v);
  const utc = Date.parse(date + "T00:00:00Z");
  const start = utc / 1000 + (hour + offset(utc + 43200000)) * 3600 + mins * 60;
  return {
    film: +film,
    v: +v,
    date,
    k: +k,
    start,
    time:
      (hour % 12 || 12) +
      ":" +
      String(mins).padStart(2, "0") +
      (hour >= 12 ? " PM" : " AM"),
    name: venues[v][0],
    format: venues[v][1],
    price: venues[v][2],
  };
}
export const total = (show, seats, snacks) =>
  seats.reduce(
    (x, s) => x + details(show).price + ("FG".includes(s[0]) ? 3 : 0),
    0,
  ) + snacks.reduce((x, n, i) => x + n * Number(treats[i][2]), 0);
