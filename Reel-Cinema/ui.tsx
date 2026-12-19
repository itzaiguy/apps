import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Image,
  Platform,
  StyleSheet as S,
  PanResponder,
  Easing,
  ActivityIndicator,
  TextInput,
  useWindowDimensions,
} from "react-native";
import { art } from "./art";
import { web } from "./platform";
export const bg = "#0e0e12",
  red = "#ff583c",
  white = "#fffaf5",
  gray = "#b8b7be",
  panel = "#201f25",
  line = "#ffffff20";
export const title = Platform.select({
  ios: "AvenirNextCondensed-Heavy",
  default: "Anton",
});
export const s = S.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  card: {
    backgroundColor: "#ffffff0c",
    borderWidth: 1,
    borderColor: line,
    padding: 17,
    borderRadius: 23,
    gap: 13,
  },
  center: { alignItems: "center", justifyContent: "center" },
  button: {
    minHeight: 44,
    paddingHorizontal: 17,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
    backgroundColor: panel,
    borderWidth: 1,
    borderColor: line,
    flexDirection: "row",
    gap: 7,
  },
  primary: { backgroundColor: red, minHeight: 53, borderWidth: 0 },
  circle: {
    width: 44,
    height: 44,
    paddingHorizontal: 0,
    backgroundColor: "#ffffff10",
  },
  input: {
    fontSize: 16,
    color: white,
    paddingHorizontal: 17,
    paddingVertical: 14,
    minHeight: 53,
    backgroundColor: "#ffffff0b",
    borderColor: line,
    borderWidth: 1,
    borderRadius: 17,
  },
  foot: {
    padding: 10,
    backgroundColor: "#242329",
    borderRadius: 36,
    borderColor: line,
    borderWidth: 1,
  },
  h: { fontSize: 21, fontWeight: "800", letterSpacing: -0.7 },
  muted: { fontSize: 14, color: gray, lineHeight: 21 },
  label: {
    fontSize: 11,
    fontWeight: "800",
    color: "#ff9178",
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  hero: {
    fontFamily: title,
    fontSize: 38,
    lineHeight: 48,
    letterSpacing: -0.4,
  },
  big: { fontSize: 30, fontWeight: "900", letterSpacing: -1 },
  thumb: { width: 66, height: 92, borderRadius: 12 },
  fill: { flex: 1 },
  stack: { gap: 15 },
  hr: { height: 1, backgroundColor: line },
});
export function T({ children, style, ...props }: any) {
  return (
    <Text
      style={[
        {
          color: white,
          fontSize: 15,
          fontWeight: "600",
          fontFamily: web ? "Manrope" : undefined,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </Text>
  );
}
export function Icon({ name, size = 21, color = white }: any) {
  return (
    <Image
      source={art[name]}
      style={{ width: size, height: size, tintColor: color }}
    />
  );
}
export function B({
  label,
  on,
  ic,
  active,
  primary,
  style,
  disabled,
  access,
  children,
  busy,
}: any) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={access || label || ic}
      disabled={busy || disabled}
      onPress={on}
      style={({ pressed }) => [
        s.button,
        primary && s.primary,
        !children && !label && s.circle,
        active && { backgroundColor: white },
        style,
        { opacity: disabled ? 0.38 : pressed ? 0.74 : 1 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={white} />
      ) : (
        <>
          {ic && <Icon name={ic} color={active ? bg : white} />}
          {label && (
            <T
              style={{
                color: active ? bg : white,
                fontSize: primary ? 15 : 13,
                fontWeight: "800",
              }}
            >
              {label}
            </T>
          )}
          {children}
        </>
      )}
    </Pressable>
  );
}
export function Logo({ large = false, progress = null }: any) {
  return (
    <View style={s.row}>
      <View style={[s.row, { gap: 3, transform: [{ skewX: "-18deg" }] }]}>
        {[1, 2, 3].map((i) => (
          <Animated.View
            key={i}
            style={{
              height: large ? 43 : 24,
              width: large ? 10 : 6,
              backgroundColor: red,
              transform: [
                {
                  translateY: progress
                    ? progress.interpolate({
                        inputRange: [0, 0.13 * i, 0.45 + 0.11 * i, 1],
                        outputRange: [-86, -86, 0, 0],
                      })
                    : 0,
                },
              ],
            }}
          />
        ))}
      </View>
      <T
        style={{
          fontFamily: title,
          fontWeight: "normal",
          fontSize: large ? 54 : 31,
          letterSpacing: -1,
          transform: [{ skewX: "-9deg" }],
        }}
      >
        REEL
      </T>
    </View>
  );
}
export function Skeleton({ height, width = "100%", radius = 16 }: any) {
  const alpha = useRef(new Animated.Value(0.32)).current;
  useEffect(() => {
    let a = Animated.loop(
      Animated.sequence(
        [0.9, 0.32].map((toValue) =>
          Animated.timing(alpha, {
            toValue,
            duration: 630,
            useNativeDriver: !web,
          }),
        ),
      ),
    );
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor: "#424047",
        opacity: alpha,
      }}
    />
  );
}
export function Poster({ id, style }: any) {
  const [ok, set] = useState(false);
  return (
    <View
      style={[
        { borderRadius: 19, overflow: "hidden", backgroundColor: panel },
        style,
      ]}
    >
      {!ok && <Skeleton height="100%" />}
      <Image
        onLoad={() => set(true)}
        style={S.absoluteFillObject}
        source={art[id]}
      />
    </View>
  );
}
export function Splash() {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(x, {
      toValue: 1,
      duration: 1940,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: !web,
    }).start();
  }, []);
  return (
    <View
      style={[
        S.absoluteFillObject,
        s.center,
        { backgroundColor: bg, zIndex: 100 },
      ]}
    >
      <Image
        source={art.orbit}
        style={[
          S.absoluteFillObject,
          { width: "100%", height: "100%", opacity: 0.55 },
        ]}
      />
      {[0, 1].map((i) => (
        <Animated.View
          key={i}
          style={{
            width: "100%",
            height: "49%",
            position: "absolute",
            ...(i ? { bottom: 0 } : { top: 0 }),
            backgroundColor: "#0e0e12",
            transform: [
              {
                translateY: x.interpolate({
                  inputRange: [0, 0.82, 1],
                  outputRange: [0, i ? 650 : -650, i ? 650 : -650],
                }),
              },
            ],
          }}
        />
      ))}
      <Animated.View
        style={[
          s.center,
          {
            opacity: x.interpolate({
              inputRange: [0, 0.63, 1],
              outputRange: [0, 1, 1],
            }),
            transform: [
              {
                translateY: x.interpolate({
                  inputRange: [0, 1],
                  outputRange: [55, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Logo large progress={x} />
        <View
          style={{
            height: 3,
            width: 160,
            marginTop: 17,
            backgroundColor: line,
            overflow: "hidden",
          }}
        >
          <Animated.View
            style={{
              flex: 1,
              backgroundColor: white,
              transform: [
                {
                  translateX: x.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-160, 0],
                  }),
                },
              ],
            }}
          />
        </View>
      </Animated.View>
      <T
        style={[
          s.label,
          { position: "absolute", bottom: 48, color: white, letterSpacing: 4 },
        ]}
      >
        REEL CINEMA
      </T>
    </View>
  );
}
export function Deck({ movies, idx, shift, open }: any) {
  const { height, width } = useWindowDimensions();
  const w = Math.min(312, (height - (web ? 353 : 382)) * 0.68, width * 0.74),
    card = Math.max(158, w);
  const x = useRef(new Animated.Value(0)).current,
    lock = useRef(false);
  const change = (dir) => {
    if (lock.current) return;
    lock.current = true;
    Animated.timing(x, {
      toValue: -dir * 440,
      duration: 330,
      useNativeDriver: !web,
    }).start(() => {
      shift(dir);
      x.setValue(0);
      lock.current = false;
    });
  };
  const paused = useRef(false);
  useEffect(() => {
    if (paused.current) return;
    const id = setTimeout(() => {
      if (!paused.current) change(1);
    }, 6500);
    return () => clearTimeout(id);
  }, [idx]);
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      Math.abs(g.dx) > 9 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => {
      paused.current = true;
      x.setValue(g.dx);
    },
    onPanResponderRelease: (_, g) =>
      Math.abs(g.dx) > 42 ? change(g.dx < 0 ? 1 : -1) : x.setValue(0),
    onPanResponderTerminate: () => x.setValue(0),
  });
  return (
    <View style={{ alignItems: "center", marginTop: 25 }}>
      <View style={{ width: card, height: card * 1.46 }} {...pan.panHandlers}>
        {[2, 1, 0].map((n) => (
          <Animated.View
            key={n}
            pointerEvents={n ? "none" : "auto"}
            style={[
              S.absoluteFillObject,
              {
                borderRadius: 22,
                overflow: "hidden",
                backgroundColor: bg,
                opacity: n ? 0.7 : 1,
                transform: n
                  ? [
                      { translateY: -n * 13 - card * n * 0.065 },
                      { scale: 1 - 0.09 * n },
                    ]
                  : [
                      { perspective: 900 },
                      { translateX: x },
                      {
                        rotateY: x.interpolate({
                          inputRange: [-400, 400],
                          outputRange: ["-45deg", "45deg"],
                        }),
                      },
                      {
                        rotateZ: x.interpolate({
                          inputRange: [-400, 400],
                          outputRange: ["-12deg", "12deg"],
                        }),
                      },
                    ],
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Movie details"
              onPress={open}
              style={{ flex: 1 }}
            >
              <Poster
                id={movies[(idx + n) % movies.length]}
                style={{ flex: 1 }}
              />
              <View
                style={[
                  S.absoluteFillObject,
                  {
                    borderColor: "#ffffff32",
                    borderWidth: 1,
                    borderRadius: 22,
                  },
                ]}
              />
            </Pressable>
          </Animated.View>
        ))}
      </View>
      <View
        style={[s.between, { position: "absolute", top: "44%", width: "100%" }]}
        pointerEvents="box-none"
      >
        <B
          ic="chevron-left"
          style={{ backgroundColor: "#18161ef0" }}
          access="Previous movie"
          on={() => {
            paused.current = true;
            change(-1);
          }}
        />
        <B
          ic="chevron-right"
          access="Next movie"
          style={{ backgroundColor: "#18161ef0" }}
          on={() => {
            paused.current = true;
            change(1);
          }}
        />
      </View>
    </View>
  );
}
