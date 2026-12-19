import React, { useEffect, useRef, useMemo } from "react";
import {
  View,
  NativeModules,
  Platform,
  useWindowDimensions,
} from "react-native";
import { B, T, s, red, gray, line, bg } from "./ui";
import { web } from "./platform";
import { theater } from "./theater";
const Stage: any = web
  ? "iframe"
  : Platform.OS === "android"
    ? require("react-native").requireNativeComponent("ReelTheater")
    : require("react-native-webview").WebView;
export default function Room({
  seat,
  set,
  choose,
  disabled,
  selected,
  close,
}: any) {
  const frame = useRef(null);
  const html = useMemo(
    () => theater.replace('window.seat="D4"', 'window.seat="' + seat + '"'),
    [],
  );
  const size = useWindowDimensions();
  useEffect(() => {
    if (web) frame.current?.contentWindow.postMessage(seat, "*");
    else if (Platform.OS === "ios")
      frame.current?.injectJavaScript("window.move?.('" + seat + "');true;");
  }, [seat]);
  const row = seat.charCodeAt(0),
    col = +seat[1];
  return (
    <View style={[s.stack, { flex: 1, paddingHorizontal: 17 }]}>
      <View style={s.between}>
        <T style={s.h}>View from {seat}</T>
        <B ic="x" access="Close view" on={close} />
      </View>
      <View
        style={{
          flex: 1,
          borderRadius: 24,
          overflow: "hidden",
          backgroundColor: "#050507",
        }}
      >
        {web ? (
          <Stage
            ref={frame}
            title="3D auditorium"
            srcDoc={html}
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        ) : Platform.OS === "android" ? (
          <Stage scene={html} position={seat} style={{ flex: 1 }} />
        ) : (
          <Stage
            ref={frame}
            style={{ flex: 1 }}
            source={{ html }}
            scrollEnabled={false}
            originWhitelist={["*"]}
          />
        )}
      </View>
      <T style={[s.muted, { textAlign: "center" }]}>
        Drag to look around the auditorium
      </T>
      <View style={s.between}>
        {[true, false].map((r) => (
          <View key={String(r)} style={[s.between, { flex: 1 }]}>
            <B
              style={{ width: 38 }}
              ic="chevron-left"
              access={r ? "Previous row" : "Previous seat"}
              disabled={r ? row === 65 : col === 1}
              on={() =>
                set(
                  r ? String.fromCharCode(row - 1) + col : seat[0] + (col - 1),
                )
              }
            />
            <T style={{ fontSize: 13 }}>
              {r ? "Row " + seat[0] : "Seat " + col}
            </T>
            <B
              style={{ width: 38 }}
              ic="chevron-right"
              access={r ? "Next row" : "Next seat"}
              disabled={r ? row === 71 : col === 8}
              on={() =>
                set(
                  r ? String.fromCharCode(row + 1) + col : seat[0] + (col + 1),
                )
              }
            />
          </View>
        ))}
      </View>
      <B
        primary
        label={
          disabled
            ? "Seat taken"
            : selected
              ? "Keep selection"
              : "Select " + seat
        }
        on={choose}
        disabled={disabled}
      />
    </View>
  );
}
