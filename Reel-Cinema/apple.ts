import "react-native-get-random-values";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { pbkdf2Async } from "@noble/hashes/pbkdf2";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";
export const store = {
  get: AsyncStorage.getItem,
  set: AsyncStorage.setItem,
  random: async () => bytesToHex(crypto.getRandomValues(new Uint8Array(16))),
  derive: async (p, s) =>
    bytesToHex(
      await pbkdf2Async(sha256, utf8(p), utf8(s), { c: 600000, dkLen: 32 }),
    ),
};
function utf8(text: string) {
  return Uint8Array.from(unescape(encodeURIComponent(text)), (c) =>
    c.charCodeAt(0),
  );
}
