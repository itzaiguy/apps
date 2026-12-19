import React, { useState, useRef, useEffect } from "react";
import {
  View,
  ScrollView,
  StatusBar,
  StyleSheet as S,
  TextInput,
  BackHandler,
  Pressable,
  Image,
  Platform,
  Animated,
  KeyboardAvoidingView,
  useWindowDimensions,
  Linking,
} from "react-native";
import { web, api, identify, read, write } from "./platform";
import {
  ids,
  movies,
  venues,
  treats,
  details,
  total,
  pretty,
  iso,
  now,
  meta,
} from "./catalog";
import { art } from "./art";
import {
  B,
  T,
  s,
  bg,
  red,
  panel,
  white,
  gray,
  line,
  Logo,
  Icon,
  Poster,
  Deck,
  Splash,
  Skeleton,
} from "./ui";
import Room from "./Room";
import qr from "qrcode-generator";
const tabs = [
  ["home", "clapperboard", "Movies"],
  ["search", "search", "Explore"],
  ["saved", "bookmark", "Saved"],
  ["tickets", "ticket", "Tickets"],
  ["profile", "user-round", "Profile"],
];
const zero = [0, 0, 0],
  wait = (n) => new Promise((r) => setTimeout(r, n));
function Summary({ m, sub }: any) {
  return (
    <View style={s.row}>
      <Poster id={m} style={s.thumb} />
      <View style={[s.fill, { gap: 6 }]}>
        <T style={s.h}>{movies[m][0]}</T>
        <T style={s.muted}>{sub || meta(m)}</T>
      </View>
    </View>
  );
}
function TicketsQR({ id }: any) {
  const q = qr(0, "M");
  q.addData("REEL-TEST-" + id);
  q.make();
  return (
    <Image
      style={{ width: 164, height: 164 }}
      source={{ uri: q.createDataURL(5, 20) }}
    />
  );
}
const stateOf = (o) =>
  o.cancelled ? "Cancelled" : o.start <= now() ? "Past" : "Reserved";
function Input({ label, val, set, secret = false, email = false }: any) {
  return (
    <View style={{ gap: 7 }}>
      <T style={{ fontSize: 13 }}>{label}</T>
      <TextInput
        style={s.input}
        secureTextEntry={secret}
        autoCorrect={false}
        autoCapitalize={secret || email ? "none" : "words"}
        keyboardType={email ? "email-address" : "default"}
        accessibilityLabel={label}
        maxLength={secret ? 128 : email ? 150 : 40}
        value={val}
        onChangeText={set}
        selectionColor={red}
      />
    </View>
  );
}
export default function App() {
  const [page, P] = useState("home"),
    [boot, ready] = useState(true),
    [busy, loading] = useState(false),
    [notice, say] = useState(""),
    [user, U] = useState<any>({}),
    [name, N] = useState(""),
    [email, E] = useState(""),
    [pwd, W] = useState(""),
    [confirm, C] = useState(""),
    [error, fail] = useState(""),
    [idx, I] = useState(0),
    [fav, F] = useState([]),
    [query, Q] = useState(""),
    [genre, G] = useState("All"),
    [date, D] = useState(iso(1)),
    [show, H] = useState(""),
    [seats, A] = useState<string[]>([]),
    [taken, K] = useState<string[] | null>(null),
    [seat, V] = useState("D4"),
    [snacks, X] = useState(zero),
    [expiry, Y] = useState(0),
    [clock, Z] = useState(now()),
    [orders, O] = useState<any[]>([]),
    [ticket, J] = useState<any>(null),
    [fetching, L] = useState(false),
    [cancel, ask] = useState(false);
  const stack = useRef<any[]>([]),
    timer = useRef<any>(),
    scroll = useRef<any>(),
    motion = useRef(new Animated.Value(1)).current;
  const size = useWindowDimensions(),
    m = ids[idx],
    film = movies[m],
    t = show ? details(show) : null,
    member = user.email || "",
    scope = member || "guest";
  const root = tabs.some((v) => page === v[0]),
    auth = ["login", "signup", "edit"].includes(page),
    payload = { show, seats, snacks },
    sum = show ? total(show, seats, snacks) : 0;
  const showToast = (text) => {
    say(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => say(""), 3200);
  };
  const go = (p, reset = false) => {
    if (reset) stack.current = [];
    else {
      stack.current.push([page, idx]);
      if (web) history.pushState({ p }, "", "#" + p);
    }
    P(p);
    fail("");
    ask(false);
  };
  const open = (i) => {
    go("film");
    I(ids.indexOf(i));
  };
  const back = () => {
    if (busy) return true;
    if (cancel) {
      ask(false);
      return true;
    }
    if (page === "checkout") {
      Y(0);
      X(zero);
      api("release").catch(() => {});
    }
    if (page === "pass") {
      go("tickets", true);
      return true;
    }
    const prev = stack.current.pop();
    if (prev) {
      P(prev[0]);
      I(prev[1]);
      fail("");
      W("");
      C("");
      return true;
    }
    if (page !== "home") {
      go("home", true);
      return true;
    }
    return false;
  };
  const run = async (fn) => {
    if (busy) return;
    loading(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e.message);
      if (!auth) showToast(e.message);
    } finally {
      loading(false);
    }
  };
  const session = async (u) => {
    identify(u.email);
    U(u);
    W("");
    C("");
    E("");
    N("");
    J(null);
    O([]);
    await write("profile", u);
    F(await read("fav:" + (u.email || "guest"), []));
  };
  useEffect(() => {
    let ok = true;
    const start = async () => {
      let u;
      try {
        u = await api("me");
      } catch {
        u = await read("profile", {});
      }
      if (ok) await session(u);
    };
    Promise.all([start(), wait(1980)])
      .catch(() => showToast("Could not load account"))
      .finally(() => ready(false));
    return () => {
      ok = false;
    };
  }, []);
  useEffect(() => {
    if (web) {
      const listener = () => {
        if (stack.current.length || page !== "home") back();
      };
      window.addEventListener("popstate", listener);
      return () => window.removeEventListener("popstate", listener);
    }
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  });
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    motion.setValue(0);
    Animated.timing(motion, {
      toValue: 1,
      duration: 270,
      useNativeDriver: !web,
    }).start();
  }, [page]);
  useEffect(() => {
    let alive = true,
      interval;
    if (page === "seats" || page === "room") {
      const check = async () => {
        try {
          const b = await api("map", { show });
          if (alive) {
            K(b);
            A((a) => a.filter((x) => !b.includes(x)));
          }
        } catch (e) {
          if (alive) {
            fail(e.message);
            K(null);
          }
        }
      };
      check();
      interval = setInterval(check, 9000);
    }
    if (page === "checkout") {
      Z(now());
      interval = setInterval(() => {
        Z(now());
        if (now() >= expiry && !busy) {
          back();
          showToast("Hold expired. Select seats again.");
        }
      }, 1000);
    }
    if (page === "tickets") {
      L(true);
      Promise.all([api("wallet"), wait(410)])
        .then(async ([o]) => {
          if (alive) {
            O(o);
            await write("orders:" + scope, o);
          }
        })
        .catch(async () => {
          const o = await read("orders:" + scope, []);
          if (alive) {
            O(o);
            fail("Offline • Saved tickets");
          }
        })
        .finally(() => {
          if (alive) L(false);
        });
    }
    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, [page, show, expiry, busy && page === "checkout"]);
  const toggleSeat = (x) => {
    if (seats.includes(x)) A(seats.filter((a) => a !== x));
    else if (seats.length < 8) A([...seats, x]);
    else showToast("Select up to 8 seats");
  };
  const favToggle = () => {
    const f = fav.includes(m) ? fav.filter((x) => x !== m) : [m, ...fav];
    F(f);
    write("fav:" + scope, f);
    showToast(f.includes(m) ? "Saved to watchlist" : "Removed from watchlist");
  };
  const authenticate = () =>
    run(async () => {
      if (page !== "login" && !name.trim()) throw Error("Enter your name.");
      if (page !== "edit") {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()))
          throw Error("Enter a valid email.");
        if (pwd.length < 8) throw Error("Use at least 8 password characters.");
        if (page === "signup" && pwd !== confirm)
          throw Error("Passwords do not match.");
      }
      const u = await api(page, {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: pwd,
      });
      await session(u);
      go("profile", true);
      showToast(page === "edit" ? "Profile updated" : "Welcome, " + u.name);
    });
  const header = (label, extra = null) => (
    <View style={s.between}>
      <B ic="chevron-left" access="Back" on={back} />
      <T style={{ fontSize: 17, fontWeight: "800" }}>{label}</T>
      {extra || <View style={{ width: 44 }} />}
    </View>
  );
  const summary = t && (
    <Summary
      m={m}
      sub={
        t.name +
        " · " +
        t.format +
        "\n" +
        pretty(t.date) +
        " · " +
        t.time +
        " ET"
      }
    />
  );
  const grid = (list) => (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: 22,
      }}
    >
      {list.map((i) => (
        <Pressable
          key={i}
          accessibilityRole="button"
          accessibilityLabel={movies[i][0]}
          onPress={() => open(i)}
          style={{ width: "48%", gap: 6 }}
        >
          <Poster id={i} style={{ aspectRatio: 0.68, width: "100%" }} />
          <T style={{ fontWeight: "800" }}>{movies[i][0]}</T>
          <T style={s.muted}>
            {movies[i][1]} · {movies[i][3]}
          </T>
        </Pressable>
      ))}
    </View>
  );
  const empty = (ic, label, desc) => (
    <View style={[s.center, { gap: 16, paddingVertical: 57 }]}>
      <Icon name={ic} size={48} color={red} />
      <T style={s.h}>{label}</T>
      <T style={[s.muted, { textAlign: "center" }]}>{desc}</T>
      <B label="Browse movies" primary on={() => go("home", true)} />
    </View>
  );
  let content: any, footer: any;
  const action = (cap, amount, label, on, disabled = false) => (
    <View style={[s.between, s.foot, { paddingLeft: 19 }]}>
      <View>
        <T style={{ fontSize: 11, color: gray }}>{cap}</T>
        <T style={s.h}>{amount}</T>
      </View>
      <B primary busy={busy} disabled={disabled} label={label} on={on}>
        <Icon name="arrow-right" size={17} />
      </B>
    </View>
  );
  if (page === "home") {
    content = (
      <>
        <View style={s.between}>
          <Logo />
          <View style={s.row}>
            <B ic="search" access="Find a film" on={() => go("search", true)} />
            <B
              ic="user-round"
              access="My profile"
              on={() => go("profile", true)}
            />
          </View>
        </View>
        <View style={s.between}>
          <T style={s.hero}>NOW SHOWING</T>
          <T style={{ letterSpacing: 2, fontSize: 13 }}>
            {String(idx + 1).padStart(2, "0")} / 10
          </T>
        </View>
        <Deck
          movies={ids}
          idx={idx}
          shift={(d) => I((idx + d + 10) % 10)}
          open={() => open(m)}
        />
        <View style={[s.center, { gap: 6 }]}>
          <T style={[s.big, { fontSize: 25, textAlign: "center" }]}>
            {film[0]}
          </T>
          <T style={s.muted}>{meta(m)}</T>
        </View>
        <B
          primary
          label="Get tickets"
          style={{ alignSelf: "center", width: "66%" }}
          on={() => open(m)}
        >
          <Icon name="arrow-right" />
        </B>
      </>
    );
  } else if (page === "search" || page === "saved") {
    const list =
      page === "saved"
        ? fav
        : ids.filter(
            (i) =>
              (genre === "All" || genre === movies[i][1]) &&
              (movies[i][0] + " " + movies[i][5])
                .toLowerCase()
                .includes(query.toLowerCase().trim()),
          );
    content = (
      <>
        <T style={s.hero}>{page === "search" ? "EXPLORE" : "SAVED"}</T>
        {page === "search" && (
          <>
            <TextInput
              accessibilityLabel="Search movies"
              style={s.input}
              placeholder="Search titles or cast"
              placeholderTextColor={gray}
              value={query}
              onChangeText={Q}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {[
                "All",
                "Action",
                "Comedy",
                "Adventure",
                "Animation",
                "Sci-Fi",
              ].map((g) => (
                <B key={g} label={g} active={genre === g} on={() => G(g)} />
              ))}
            </ScrollView>
          </>
        )}
        {list.length ? (
          grid(list)
        ) : page === "saved" ? (
          empty(
            "bookmark",
            "Your watchlist is empty",
            "Bookmark a movie to save it here.",
          )
        ) : (
          <T>No matching films.</T>
        )}
      </>
    );
  } else if (page === "film") {
    content = (
      <>
        {header(
          "Movie details",
          <B
            ic="bookmark"
            access="Save movie"
            active={fav.includes(m)}
            on={favToggle}
          />,
        )}
        <Poster
          id={m}
          style={{
            width: Math.min(265, size.height * 0.31),
            aspectRatio: 0.68,
            alignSelf: "center",
          }}
        />
        <T style={s.big}>{film[0]}</T>
        <T style={s.muted}>{meta(m)}</T>
        <T style={{ lineHeight: 23 }}>{film[4]}</T>
        <T style={s.h}>{m === 11 ? "Filmmaker" : "Cast"}</T>
        <T style={s.muted}>{film[5]}</T>
        <T style={s.h}>More to explore</T>
        {grid(ids.filter((i) => i !== m).slice(0, 2))}
      </>
    );
    footer = action("Tickets from", "$10", "Showtimes", () => {
      D(details(m + "/2/" + iso(0) + "/3").start > now() ? iso(0) : iso(1));
      go("shows");
    });
  } else if (page === "shows") {
    content = (
      <>
        {header("Showtimes")}
        <Summary m={m} />
        <T style={s.h}>Choose a date</T>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {Array.from({ length: 7 }, (_, i) => iso(i)).map((d, i) => (
            <B
              key={d}
              access={pretty(d)}
              active={date === d}
              disabled={details(m + "/2/" + d + "/3").start <= now()}
              style={{
                flexDirection: "column",
                padding: 12,
                paddingHorizontal: 12,
                borderRadius: 19,
              }}
              on={() => D(d)}
            >
              <T style={{ fontSize: 12, color: date === d ? bg : white }}>
                {i ? pretty(d).slice(0, 3) : "Today"}
              </T>
              <T style={[s.h, { color: date === d ? bg : white }]}>
                {d.slice(-2)}
              </T>
            </B>
          ))}
        </ScrollView>
        <T style={s.muted}>{pretty(date)} · New York time (ET) · Test cinema</T>
        {venues.map(([v, f, p], j) => (
          <View style={s.card} key={v}>
            <View style={s.between}>
              <T style={s.h}>{v}</T>
              <T>From ${p}</T>
            </View>
            <T style={s.muted}>{f}</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {[0, 1, 2, 3].map((k) => {
                const id = m + "/" + j + "/" + date + "/" + k,
                  slot = details(id);
                return (
                  <B
                    style={{ width: "48%" }}
                    key={k}
                    label={slot.time}
                    disabled={slot.start <= now()}
                    on={() => {
                      H(id);
                      K(null);
                      A([]);
                      X(zero);
                      go("seats");
                    }}
                  />
                );
              })}
            </View>
          </View>
        ))}
      </>
    );
  } else if (page === "seats") {
    content = (
      <>
        {header("Choose seats")}
        {summary}
        <View
          style={[
            s.center,
            {
              height: 43,
              borderTopWidth: 3,
              borderColor: "#fff2d6",
              borderTopLeftRadius: 120,
              borderTopRightRadius: 120,
              backgroundColor: "#ffdfad14",
            },
          ]}
        >
          <T style={[s.label, { color: white, letterSpacing: 4 }]}>Screen</T>
        </View>
        {!taken ? (
          <>
            {error ? <T>{error}</T> : null}
            {Array.from({ length: 7 }, (_, i) => (
              <Skeleton key={i} height={30} />
            ))}
          </>
        ) : (
          <View style={{ gap: 7 }}>
            {"ABCDEFG".split("").map((r, i) => (
              <View key={r} style={[s.row, { gap: 4 }]}>
                <T style={{ fontSize: 11, width: 14, color: gray }}>{r}</T>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                  let id = r + n,
                    selected = seats.includes(id),
                    off = taken.includes(id);
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={id}
                      key={n}
                      disabled={off}
                      onPress={() => toggleSeat(id)}
                      style={[
                        s.fill,
                        s.center,
                        {
                          marginLeft: n === 5 ? 12 : 0,
                          height: Math.max(
                            31,
                            Math.min(size.height * 0.046, 43),
                          ),
                          borderRadius: 9,
                          borderBottomWidth: 5,
                          borderBottomColor: off
                            ? "#24232a"
                            : selected
                              ? "#ae2c17"
                              : i > 4
                                ? "#794723"
                                : "#38373f",
                          backgroundColor: off
                            ? "#303035"
                            : selected
                              ? red
                              : i > 4
                                ? "#976335"
                                : "#585760",
                        },
                      ]}
                    >
                      {selected ? (
                        <Icon name="check" size={15} />
                      ) : (
                        <T style={{ fontSize: 11 }}>{off ? "" : n}</T>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        )}
        <View style={s.between}>
          {[
            "Regular $" + t.price,
            "VIP $" + (t.price + 3),
            "Yours",
            "Taken",
          ].map((v, i) => (
            <View key={i} style={[s.row, { gap: 4 }]}>
              <View
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: 3,
                  backgroundColor: ["#666570", "#976335", red, "#303035"][i],
                }}
              />
              <T style={{ fontSize: 11, color: gray }}>{v}</T>
            </View>
          ))}
        </View>
        <View style={[s.between, s.card]}>
          <View style={s.fill}>
            <T style={s.muted}>{seats.length} of 8 seats</T>
            <T>{seats.join(", ") || "Tap a seat"}</T>
          </View>
          <B
            label="3D view"
            ic="box"
            disabled={!taken}
            on={() => {
              V(seats[seats.length - 1] || "D4");
              go("room");
            }}
          />
        </View>
      </>
    );
    footer = action(
      "Seat total",
      "$" + sum,
      "Checkout",
      () =>
        run(async () => {
          const h = await api("hold", payload);
          Y(h.expires);
          Z(now());
          go("checkout");
        }),
      !seats.length || !taken,
    );
  } else if (page === "checkout") {
    const sec = Math.max(0, expiry - clock);
    content = (
      <>
        {header("Checkout")}
        <View style={s.between}>
          <T style={s.label}>Seats held for you</T>
          <T>
            {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}
          </T>
        </View>
        <View style={s.card}>
          {summary}
          <View style={s.hr} />
          <View style={s.between}>
            <T>{seats.join(", ")}</T>
            <T>${total(show, seats, zero)}</T>
          </View>
        </View>
        <T style={s.h}>Snacks & drinks</T>
        <View style={s.card}>
          {treats.map(([a, b, c], i) => (
            <View key={i} style={s.between}>
              <View style={s.fill}>
                <T>{a}</T>
                <T style={s.muted}>
                  {b} · ${c}
                </T>
              </View>
              <B
                access={"Remove " + a}
                ic="minus"
                disabled={!snacks[i] || busy}
                on={() => X(snacks.map((v, k) => v - (k === i ? 1 : 0)))}
              />
              <T>{snacks[i]}</T>
              <B
                access={"Add " + a}
                ic="plus"
                disabled={snacks[i] >= 8 || busy}
                on={() => X(snacks.map((v, k) => v + (k === i ? 1 : 0)))}
              />
            </View>
          ))}
        </View>
        <View style={s.card}>
          <T>Test booking · {user.name || "Guest"}</T>
          <T style={s.muted}>
            No charge or admission. Cancel before showtime.{" "}
            {member ? "" : "Guest tickets stay in this guest wallet."}
          </T>
        </View>
      </>
    );
    footer = action(
      "Total",
      "$" + sum,
      "Confirm booking",
      () =>
        run(async () => {
          const o = await api("book", payload);
          J(o);
          Y(0);
          const updated = [o, ...(await read("orders:" + scope, []))];
          await write("orders:" + scope, updated);
          go("pass", true);
          showToast("Saved to Tickets");
        }),
      !sec,
    );
  } else if (page === "tickets") {
    content = (
      <>
        <T style={s.hero}>MY TICKETS</T>
        <T style={s.muted}>{error || user.name || "Guest wallet"}</T>
        {fetching
          ? [0, 1, 2].map((i) => <Skeleton key={i} height={120} />)
          : orders.length
            ? orders.map((o) => {
                let info = details(o.show);
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Ticket " + o.id}
                    key={o.id}
                    onPress={() => {
                      J(o);
                      go("pass");
                    }}
                    style={[s.card, s.row]}
                  >
                    <Poster id={info.film} style={s.thumb} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <T style={s.label}>{stateOf(o)}</T>
                      <T>{movies[info.film][0]}</T>
                      <T style={s.muted}>
                        {pretty(info.date)} · {info.time} ET{"\n"}
                        {info.name} · {o.seats.join(", ")}
                      </T>
                    </View>
                    <Icon name="chevron-right" />
                  </Pressable>
                );
              })
            : empty(
                "ticket",
                "No tickets yet",
                "Your reservations will appear here.",
              )}
      </>
    );
  } else if (page === "pass" && ticket) {
    const r = details(ticket.show),
      booked = stateOf(ticket) === "Reserved";
    content = (
      <>
        {header("Your ticket")}
        <View
          style={[s.card, { backgroundColor: "#fef2df", padding: 23, gap: 20 }]}
        >
          <T style={[s.label, { color: "#a53616" }]}>
            {stateOf(ticket)} · TEST TICKET
          </T>
          <View style={s.row}>
            <Poster id={r.film} style={s.thumb} />
            <View style={s.fill}>
              <T style={[s.h, { color: bg }]}>{movies[r.film][0]}</T>
              <T style={{ color: "#554953" }}>
                {r.name} · {r.format}
              </T>
            </View>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 14 }}>
            {[
              ["Date", pretty(r.date)],
              ["Time", r.time + " ET"],
              ["Seats", ticket.seats.join(", ")],
              ["Total", "$" + ticket.total],
            ].map(([a, b]) => (
              <View key={a} style={{ width: "50%" }}>
                <T style={{ fontSize: 12, color: "#655d55" }}>{a}</T>
                <T style={{ color: bg, fontSize: 16, fontWeight: "800" }}>
                  {b}
                </T>
              </View>
            ))}
          </View>
          {ticket.snacks.some(Boolean) && (
            <T style={{ color: bg, fontSize: 13 }}>
              {ticket.snacks
                .map((v, i) => (v ? v + " × " + treats[i][0] : ""))
                .filter(Boolean)
                .join(" · ")}
            </T>
          )}
          <View style={{ height: 1, backgroundColor: "#c5bdae" }} />
          <View style={[s.center, { gap: 8 }]}>
            {booked && <TicketsQR id={ticket.id} />}
            <T style={{ color: bg, letterSpacing: 2 }}>{ticket.id}</T>
          </View>
        </View>
        <B label="My tickets" primary on={back} />
        {booked &&
          (cancel ? (
            <View style={s.card}>
              <T>Release your seats?</T>
              <B
                label="Yes, cancel"
                busy={busy}
                on={() =>
                  run(async () => {
                    await api("cancel", { id: ticket.id });
                    const copy = { ...ticket, cancelled: true };
                    J(copy);
                    const k = "orders:" + scope;
                    await write(
                      k,
                      (await read(k, [])).map((o) =>
                        o.id === copy.id ? copy : o,
                      ),
                    );
                    ask(false);
                    showToast("Reservation cancelled");
                  })
                }
              />
              <B label="Keep ticket" on={() => ask(false)} />
            </View>
          ) : (
            <B label="Cancel reservation" on={() => ask(true)} />
          ))}
      </>
    );
  } else if (page === "profile") {
    content = (
      <>
        <View style={s.between}>
          <T style={s.hero}>PROFILE</T>
          <Logo />
        </View>
        <View
          style={[
            s.card,
            { overflow: "hidden", minHeight: 200, justifyContent: "flex-end" },
          ]}
        >
          <Image
            source={art.orbit}
            style={[
              S.absoluteFillObject,
              { width: "112%", height: "125%", opacity: 0.62 },
            ]}
          />
          <View
            style={[
              s.circle,
              s.center,
              { backgroundColor: red, width: 56, height: 56, borderRadius: 28 },
            ]}
          >
            {member ? (
              <T style={s.h}>{user.name.slice(0, 1).toUpperCase()}</T>
            ) : (
              <Icon name="user-round" size={29} />
            )}
          </View>
          <T style={s.big}>{user.name || "Guest"}</T>
          <T>{member || "Your personal cinema wallet"}</T>
        </View>
        {member ? (
          <B
            label="Edit profile"
            ic="pencil"
            on={() => {
              N(user.name);
              go("edit");
            }}
          />
        ) : (
          <View style={s.row}>
            <B primary label="Sign in" style={s.fill} on={() => go("login")} />
            <B
              label="Sign up"
              style={[s.fill, { minHeight: 53 }]}
              on={() => go("signup")}
            />
          </View>
        )}
        <View style={s.card}>
          {[
            ["ticket", "My tickets", "tickets"],
            ["bookmark", "Saved films  ·  " + fav.length, "saved"],
          ].map(([ic, title, to]) => (
            <Pressable
              key={ic}
              accessibilityRole="button"
              onPress={() => go(to, true)}
              style={[s.between, { paddingVertical: 7 }]}
            >
              <Icon name={ic} />
              <T style={s.fill}>{title}</T>
              <Icon name="chevron-right" color={gray} />
            </Pressable>
          ))}
        </View>
        <T style={s.muted}>
          {web
            ? "Signed-in reservations sync across browsers. Saved films stay on this device."
            : "Offline edition. Accounts, saved films and reservations stay on this device."}{" "}
          Guest tickets are separate. All screenings are for testing.
        </T>
        {member && (
          <B
            label="Sign out"
            ic="log-out"
            busy={busy}
            on={() =>
              run(async () => {
                await api("logout");
                await session({});
                showToast("Signed out");
              })
            }
          />
        )}
        {web && (
          <>
            <T style={s.h}>Install Reel</T>
            <T style={s.muted}>
              On iPhone, open Safari and choose Share → Add to Home Screen. For
              Android, get the standalone app below.
            </T>
            <B
              label="Download Android APK"
              on={() => Linking.openURL(location.origin + "/Reel.apk")}
            />
          </>
        )}
      </>
    );
  } else if (auth) {
    const signup = page === "signup",
      edit = page === "edit",
      label = signup ? "Create account" : edit ? "Save changes" : "Sign in";
    content = (
      <>
        {header(edit ? "Edit profile" : "Reel account")}
        <View
          style={{
            height: Math.min(190, size.height * 0.19),
            overflow: "hidden",
            borderRadius: 24,
          }}
        >
          <Image source={art.orbit} style={{ width: "100%", height: "100%" }} />
        </View>
        <T style={s.big}>
          {edit ? "Your name" : signup ? "Create an account" : "Welcome back"}
        </T>
        {!edit && (
          <T style={s.muted}>
            {web
              ? "Use a test account for your synced bookings."
              : "This test account is saved on this phone only."}{" "}
            Use a unique test password.
          </T>
        )}
        {(signup || edit) && <Input label="Name" val={name} set={N} />}
        {!edit && (
          <>
            <Input label="Email" email val={email} set={E} />
            <Input label="Password" secret val={pwd} set={W} />
            {signup && (
              <Input label="Confirm password" secret val={confirm} set={C} />
            )}
          </>
        )}
        {!!error && <T style={{ color: "#ffa886" }}>{error}</T>}
        <B primary label={label} busy={busy} on={authenticate} />
        {!edit && (
          <B
            label={
              signup ? "Already registered? Sign in" : "New to Reel? Sign up"
            }
            disabled={busy}
            on={() => {
              P(signup ? "login" : "signup");
              W("");
              C("");
              fail("");
            }}
          />
        )}
      </>
    );
  }
  const pad = Platform.OS === "ios" ? 54 : web ? 17 : 28;
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar hidden translucent backgroundColor="transparent" />
      <View
        style={{
          flex: 1,
          maxWidth: 570,
          width: "100%",
          alignSelf: "center",
          paddingTop: pad,
          paddingBottom: Platform.OS === "ios" ? 32 : 14,
        }}
      >
        {["home", "film"].includes(page) && (
          <Image
            blurRadius={30}
            source={art[m]}
            style={{
              position: "absolute",
              width: "100%",
              height: "85%",
              opacity: 0.17,
            }}
          />
        )}
        {page === "room" ? (
          <Room
            seat={seat}
            set={V}
            close={back}
            selected={seats.includes(seat)}
            disabled={!taken || taken.includes(seat)}
            choose={() => {
              if (!seats.includes(seat)) toggleSeat(seat);
              back();
            }}
          />
        ) : (
          <>
            <Animated.View
              style={{
                flex: 1,
                opacity: motion,
                transform: [
                  {
                    translateY: motion.interpolate({
                      inputRange: [0, 1],
                      outputRange: [11, 0],
                    }),
                  },
                ],
              }}
            >
              <ScrollView
                ref={scroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 20,
                  gap: page === "home" ? 12 : 17,
                  paddingBottom: 22,
                }}
              >
                {content}
              </ScrollView>
            </Animated.View>
            {root ? (
              <View
                style={[
                  s.between,
                  s.foot,
                  { padding: 6, marginHorizontal: 13, gap: 0 },
                ]}
              >
                {tabs.map(([p, ic, label]) => (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    onPress={() => go(p, true)}
                    style={[
                      s.fill,
                      s.center,
                      {
                        height: 53,
                        gap: 4,
                        borderRadius: 30,
                        backgroundColor:
                          page === p ? "#ffffff10" : "transparent",
                      },
                    ]}
                  >
                    <Icon name={ic} color={page === p ? red : gray} />
                    <T
                      style={{
                        fontSize: 10,
                        fontWeight: "800",
                        color: page === p ? white : gray,
                      }}
                    >
                      {label}
                    </T>
                  </Pressable>
                ))}
              </View>
            ) : footer ? (
              <View style={{ paddingHorizontal: 13 }}>{footer}</View>
            ) : null}
          </>
        )}
        {!!notice && (
          <View
            pointerEvents="none"
            style={[
              s.card,
              {
                position: "absolute",
                bottom: 105,
                alignSelf: "center",
                maxWidth: "91%",
                backgroundColor: white,
                padding: 13,
              },
            ]}
          >
            <T style={{ color: bg, fontSize: 13 }}>{notice}</T>
          </View>
        )}
      </View>
      {boot && <Splash />}
    </KeyboardAvoidingView>
  );
}
