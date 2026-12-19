import React from "react";
import { AppRegistry } from "react-native";
import App from "./App";
AppRegistry.registerComponent("Reel", () => App);
AppRegistry.runApplication("Reel", { rootTag: document.getElementById("app") });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
if (!localStorage.getItem("fav:guest") && localStorage.getItem("favorites"))
  localStorage.setItem("fav:guest", localStorage.getItem("favorites"));
if (!localStorage.getItem("orders:guest") && localStorage.getItem("orders"))
  localStorage.setItem("orders:guest", localStorage.getItem("orders"));
