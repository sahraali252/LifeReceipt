import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { SafeAreaView } from "react-native-safe-area-context";

type Mode = "MONEY" | "GYM" | "TODO";
type Entry = { label: string; val: string };

const DASH = "- ".repeat(28);

const defaultEntries: Record<Mode, Entry[]> = {
  MONEY: [
    { label: "BREAKFAST", val: "$8.00" },
    { label: "COFFEE", val: "$4.00" },
    { label: "LUNCH", val: "$12.00" },
  ],
  GYM: [
    { label: "BENCH PRESS", val: "135x8" },
    { label: "SQUAT", val: "185x5" },
    { label: "RUN", val: "2 MILES" },
  ],
  TODO: [
    { label: "HOMEWORK", val: "OPEN" },
    { label: "LAUNDRY", val: "OPEN" },
  ],
};

export default function HomeScreen() {
  const [mode, setMode] = useState<Mode>("MONEY");
  const [entries, setEntries] = useState(defaultEntries);
  const [input, setInput] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (modalVisible) {
      setTimeout(() => inputRef.current?.focus(), 350);
    }
  }, [modalVisible]);

  const deleteEntry = (indexToDelete: number) => {
    setEntries((prev) => ({
      ...prev,
      [mode]: prev[mode].filter((_, index) => index !== indexToDelete),
    }));
  };

  const addEntry = () => {
    const raw = input.trim().toUpperCase();
    if (!raw) return;

    let label = raw;
    let val = "—";

    if (mode === "MONEY" || mode === "GYM") {
      const parts = raw.split(/\s+/);
      label = parts[0];
      val = parts.slice(1).join(" ") || "—";
    }

    if (mode === "TODO") {
      label = raw;
      val = "OPEN";
    }

    setEntries((prev) => ({
      ...prev,
      [mode]: [...prev[mode], { label, val }],
    }));

    setInput("");
    setModalVisible(false);
  };

  const getTotal = () => {
    const sum = entries.MONEY.reduce((acc, e) => {
      const m = e.val.match(/\$?(\d+(\.\d+)?)/);
      return acc + (m ? parseFloat(m[1]) : 0);
    }, 0);

    return `$${sum.toFixed(2)}`;
  };

  const date = new Date().toLocaleDateString("en-US");
  const time = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

      <View style={styles.tabBar}>
        {(["MONEY", "GYM", "TODO"] as Mode[]).map((m) => (
          <TouchableOpacity
            key={m}
            style={styles.tab}
            onPress={() => setMode(m)}
          >
            <Text style={[styles.tabText, mode === m && styles.tabActive]}>
              {m}
            </Text>
            {mode === m && <View style={styles.tabUnderline} />}
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.zigzag}>^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^</Text>

        <View style={styles.receipt}>
          <Text style={styles.storeName}>LIFERECEIPT</Text>
          <Text style={styles.storeTagline}>TRANSACTION RECORD</Text>

          <Text style={styles.dashLine}>{DASH}</Text>

          <Text style={styles.meta}>DATE: {date}</Text>
          <Text style={styles.meta}>TIME: {time}</Text>
          <Text style={styles.meta}>
            TYPE:{" "}
            {mode === "MONEY"
              ? "EXPENSES"
              : mode === "GYM"
                ? "WORKOUT"
                : "TODO"}
          </Text>

          <Text style={styles.dashLine}>{DASH}</Text>

          <View style={styles.row}>
            <Text style={styles.colHead}>ITEM</Text>
            <Text style={styles.colHead}>
              {mode === "MONEY" ? "PRICE" : mode === "GYM" ? "SET" : "STATUS"}
            </Text>
          </View>

          <Text style={styles.dashLine}>{DASH}</Text>

          {entries[mode].map((item, i) => (
            <View style={styles.row} key={`${item.label}-${i}`}>
              <Text style={styles.itemText}>{item.label}</Text>
              <View style={styles.valueArea}>
                <Text style={styles.valText}>{item.val}</Text>
                <TouchableOpacity onPress={() => deleteEntry(i)}>
                  <Text style={styles.deleteText}>–</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <Text style={styles.dashLine}>{DASH}</Text>

          <View style={styles.row}>
            <Text style={styles.totalText}>
              {mode === "MONEY"
                ? "TOTAL"
                : mode === "GYM"
                  ? "TOTAL EXERCISES"
                  : "TOTAL TASKS"}
            </Text>
            <Text style={styles.totalText}>
              {mode === "MONEY" ? getTotal() : entries[mode].length}
            </Text>
          </View>

          <View style={styles.boldLine} />

          <Text style={styles.thankYou}>THANK YOU</Text>

          <Text style={styles.dashLine}>{DASH}</Text>

          <View style={styles.qrWrap}>
            <QRCode
              value={`LifeReceipt-${mode}-${date}-${time}`}
              size={120}
              color={INK}
              backgroundColor={BG}
            />
          </View>

          <Text style={styles.footerText}>TRACKED WITH LIFERECEIPT</Text>
          <Text style={styles.zigzag}>vvvvvvvvvvvvvvvvvvvvvvvvvvvvvv</Text>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addBtnText}>+</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={modalVisible} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalBox}
          >
            <TouchableOpacity>
              <Text style={styles.modalLabel}>
                {mode === "MONEY"
                  ? "ADD EXPENSE"
                  : mode === "GYM"
                    ? "ADD EXERCISE"
                    : "ADD TASK"}
              </Text>

              <TextInput
                ref={inputRef}
                style={styles.modalInput}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={addEntry}
                placeholder={
                  mode === "MONEY"
                    ? "DINNER $18"
                    : mode === "GYM"
                      ? "DEADLIFT 225x3"
                      : "HOMEWORK"
                }
                placeholderTextColor="#777"
                autoCapitalize="characters"
                returnKeyType="done"
              />

              <TouchableOpacity style={styles.modalSubmit} onPress={addEntry}>
                <Text style={styles.modalSubmitText}>ADD TO RECEIPT</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const FONT = Platform.OS === "ios" ? "Courier New" : "monospace";
const BG = "#ffffff";
const INK = "#1a1612";
const MUTED = "#8a7f6e";

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  tabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  tab: { flex: 1, alignItems: "center", paddingVertical: 12 },
  tabText: { fontFamily: FONT, fontSize: 13, fontWeight: "700", color: MUTED },
  tabActive: { color: INK },
  tabUnderline: {
    position: "absolute",
    bottom: 0,
    height: 2,
    width: "60%",
    backgroundColor: INK,
  },
  scroll: { flex: 1 },
  scrollContent: { alignItems: "center", paddingTop: 24 },
  receipt: {
    width: 320,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderColor: INK,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
  },
  zigzag: {
    fontFamily: FONT,
    fontSize: 10,
    color: "#ccc",
    width: 320,
    textAlign: "center",
  },
  storeName: {
    fontFamily: FONT,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: 6,
    textAlign: "center",
  },
  storeTagline: {
    fontFamily: FONT,
    fontSize: 10,
    color: MUTED,
    letterSpacing: 2,
    textAlign: "center",
  },
  dashLine: {
    width: "100%",
    fontFamily: FONT,
    fontSize: 12,
    color: "#bbb",
    marginVertical: 10,
  },
  boldLine: {
    width: "100%",
    height: 3,
    backgroundColor: INK,
    marginVertical: 12,
  },
  meta: { fontFamily: FONT, fontSize: 11, color: MUTED },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  colHead: { fontFamily: FONT, fontSize: 11, color: MUTED, fontWeight: "700" },
  itemText: { fontFamily: FONT, fontSize: 13, flex: 1 },
  valText: { fontFamily: FONT, fontSize: 13 },
  valueArea: { flexDirection: "row", alignItems: "center", gap: 12 },
  deleteText: {
    fontFamily: FONT,
    fontSize: 18,
    color: MUTED,
    fontWeight: "700",
  },
  totalText: { fontFamily: FONT, fontSize: 15, fontWeight: "700" },
  thankYou: {
    fontFamily: FONT,
    fontSize: 13,
    textAlign: "center",
    marginVertical: 6,
  },
  qrWrap: { alignItems: "center", marginTop: 16 },
  footerText: {
    fontFamily: FONT,
    fontSize: 10,
    color: MUTED,
    textAlign: "center",
  },
  bottomBar: { alignItems: "center", padding: 16 },
  addBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: INK,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { color: "#fff", fontSize: 34 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  modalBox: {
    backgroundColor: "#fff",
    padding: 30,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalLabel: {
    fontFamily: FONT,
    fontSize: 13,
    color: MUTED,
    marginBottom: 18,
  },
  modalInput: {
    fontFamily: FONT,
    fontSize: 22,
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
    marginBottom: 24,
  },
  modalSubmit: {
    backgroundColor: INK,
    padding: 16,
    alignItems: "center",
    borderRadius: 10,
  },
  modalSubmitText: {
    color: "#fff",
    fontFamily: FONT,
    fontSize: 13,
    fontWeight: "700",
  },
});
