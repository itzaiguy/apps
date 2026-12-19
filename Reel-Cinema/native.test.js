const React = require("react");
const { act, create } = require("react-test-renderer");
const {
  NativeModules,
  Platform,
  Pressable,
  TextInput,
} = require("react-native");
const memory = new Map();
NativeModules.ReelStore = {
  get: async (k) => memory.get(k),
  set: async (k, v) => memory.set(k, v),
  random: async () => "testSalt",
  derive: async (p, s) =>
    require("crypto").pbkdf2Sync(p, s, 500, 32, "sha256").toString("hex"),
};
const App = require("./App").default;
const { pretty, iso } = require("./catalog");
jest.setTimeout(45000);
jest.useFakeTimers({
  doNotFake: ["setImmediate", "nextTick", "queueMicrotask"],
});
test("Android account and reservation flow using in-memory native store", async () => {
  expect(Platform.OS).toBe("android");
  let ui;
  await act(async () => {
    ui = create(<App />);
  });
  const advance = async (ms) =>
    act(async () => {
      jest.advanceTimersByTime(ms);
    });
  await advance(2100);
  const tap = async (name) => {
    const all = ui.root.findAllByType(Pressable);
    const control = all.find((x) => x.props.accessibilityLabel === name);
    if (!control)
      throw Error(
        "Missing " +
          name +
          " in " +
          all.map((x) => x.props.accessibilityLabel).join(","),
      );
    await act(async () => {
      control.props.onPress();
    });
  };
  const fill = async (name, text) =>
    act(async () => {
      ui.root
        .findAllByType(TextInput)
        .find((x) => x.props.accessibilityLabel === name)
        .props.onChangeText(text);
    });
  await tap("Profile");
  await tap("Sign up");
  await fill("Name", "River");
  await fill("Email", "test@example.invalid");
  await fill("Password", "temporary");
  await fill("Confirm password", "temporary");
  await tap("Create account");
  await tap("Sign out");
  await tap("Sign in");
  await fill("Email", "test@example.invalid");
  await fill("Password", "temporary");
  await tap("Sign in");
  await tap("Edit profile");
  await fill("Name", "Sky");
  await tap("Save changes");
  await tap("Movies");
  await tap("Get tickets");
  await tap("Showtimes");
  await tap(pretty(iso(2)));
  await tap("11:00 AM");
  await tap("D5");
  await tap("3D view");
  await tap("Next seat");
  await tap("Select D6");
  await tap("Checkout");
  await tap("Add Nachos");
  await tap("Confirm booking");
  const o = JSON.parse(memory.get("all-orders"))[0];
  expect(o.total).toBe(28);
  expect(o.seats).toEqual(["D5", "D6"]);
  await tap("My tickets");
  await advance(600);
  await tap("Ticket " + o.id);
  await tap("Cancel reservation");
  await tap("Yes, cancel");
  expect(JSON.parse(memory.get("all-orders"))[0].cancelled).toBe(true);
  await act(async () => {
    ui.unmount();
  });
});
