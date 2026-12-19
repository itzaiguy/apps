import { Platform, NativeModules } from "react-native";
import { details, total, now } from "./catalog";
export const web = Platform.OS === "web";
const device = NativeModules.ReelStore;
export const store = web
  ? {
      get: async (k) => localStorage.getItem(k),
      set: async (k, v) => localStorage.setItem(k, v),
    }
  : Platform.OS === "android"
    ? device
    : require("./apple").store;
export const read = async (k, f) =>
  JSON.parse((await store.get(k)) || "null") ?? f;
export const write = (k, v) => store.set(k, JSON.stringify(v));
let member = "",
  guest = "";
export function identify(email) {
  member = email || "";
}
export async function api(action: string, data: any = {}): Promise<any> {
  if (web) {
    if (!guest) {
      guest = await read("key", "");
      if (!guest) {
        guest = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
          x.toString(16).padStart(2, "0"),
        ).join("");
        await write("key", guest);
      }
    }
    const response = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, key: guest, member, ...data }),
    });
    if (!response.headers.get("content-type")?.includes("json"))
      throw Error("Reopen the app when connected.");
    const result = await response.json();
    if (!response.ok) throw Error(result.error);
    return result;
  }
  const email = (data.email || member).toLowerCase().trim();
  const profile = async (email) => ({
    email,
    name: await read("name:" + email, ""),
  });
  if (action === "me") {
    let e = await read("active", "");
    return e ? profile(e) : {};
  }
  if (action === "logout") {
    await write("active", "");
    return {};
  }
  if (action === "login" || action === "signup") {
    const u = await read("auth:" + email, null);
    if (action === "signup") {
      if (u) throw Error("Already registered. Please sign in.");
      const salt = await store.random(),
        hash = await store.derive(data.password, salt);
      await write("auth:" + email, { salt, hash });
      await write("name:" + email, data.name.trim());
    } else if (!u || (await store.derive(data.password, u.salt)) !== u.hash)
      throw Error("Incorrect email or password.");
    await write("active", email);
    return profile(email);
  }
  if (action === "edit") {
    await write("name:" + member, data.name.trim());
    return profile(member);
  }
  const orders = await read("all-orders", []);
  const { show, seats, snacks } = data;
  if (action === "wallet") return orders.filter((o) => o.owner === member);
  if (action === "cancel") {
    const o = orders.find((o) => o.id === data.id && o.owner === member);
    if (!o || o.start <= now()) throw Error("This show has started.");
    o.cancelled = true;
    await write("all-orders", orders);
    return {};
  }
  if (action === "release") return write("hold", null);
  const taken = orders
    .filter((o) => o.show === show && !o.cancelled)
    .flatMap((o) => o.seats);
  if (action === "map") return taken;
  if (seats.some((s) => taken.includes(s)) || details(show).start <= now())
    throw Error("Choose another seat or showtime.");
  if (action === "hold") {
    const h = {
      show,
      seats,
      expires: Math.min(now() + 300, details(show).start),
    };
    await write("hold", h);
    return h;
  }
  const hold = await read("hold", null);
  if (
    !hold ||
    hold.expires <= now() ||
    hold.show !== show ||
    hold.seats.join() !== seats.join()
  )
    throw Error("Seats expired. Select them again.");
  let o = {
    show,
    seats,
    snacks,
    owner: member,
    id: Date.now().toString(36).toUpperCase(),
    start: details(show).start,
    total: total(show, seats, snacks),
  };
  await write("all-orders", [o, ...orders]);
  await write("hold", null);
  return o;
}
