import AsyncStorage from "@react-native-async-storage/async-storage";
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

type EntryType = "MONEY" | "GYM" | "TODO";
type Entry = {
  label: string;
  val: string;
  type: EntryType;
  done?: boolean;
  time: string;
  category?: string;
};
type DayRecord = { date: string; entries: Entry[] };

const FONT = Platform.OS === "ios" ? "Courier New" : "monospace";
const BG = "#ffffff";
const INK = "#1a1612";
const MUTED = "#8a7f6e";
const DASH = "- ".repeat(28);

const todayKey = () => new Date().toLocaleDateString("en-US");

const now = () =>
  new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const CATEGORIES: { keywords: string[]; label: string }[] = [
  {
    keywords: [
      "COFFEE",
      "TIM HORTONS",
      "STARBUCKS",
      "TEA",
      "CAFE",
      "ESPRESSO",
      "LATTE",
    ],
    label: "FOOD",
  },
  {
    keywords: [
      "BREAKFAST",
      "LUNCH",
      "DINNER",
      "MCDONALDS",
      "SUBWAY",
      "PIZZA",
      "BURGER",
      "SUSHI",
      "FOOD",
      "MEAL",
      "SNACK",
      "RESTAURANT",
    ],
    label: "FOOD",
  },
  {
    keywords: [
      "UBER",
      "LYFT",
      "BUS",
      "METRO",
      "GAS",
      "PARKING",
      "TAXI",
      "TRANSIT",
    ],
    label: "TRANSPORT",
  },
  {
    keywords: [
      "RENT",
      "HYDRO",
      "INTERNET",
      "PHONE",
      "INSURANCE",
      "BILLS",
      "ELECTRIC",
      "WATER",
    ],
    label: "BILLS",
  },
  {
    keywords: [
      "NETFLIX",
      "SPOTIFY",
      "APPLE",
      "AMAZON",
      "SUBSCRIPTION",
      "HULU",
      "DISNEY",
    ],
    label: "SUBSCRIPTIONS",
  },
  {
    keywords: [
      "GROCERIES",
      "WALMART",
      "COSTCO",
      "SUPERMARKET",
      "MARKET",
      "LOBLAWS",
    ],
    label: "GROCERIES",
  },
  {
    keywords: [
      "GYM",
      "BENCH",
      "SQUAT",
      "RUN",
      "DEADLIFT",
      "WORKOUT",
      "CARDIO",
      "WEIGHTS",
    ],
    label: "FITNESS",
  },
];

const getCategory = (label: string): string | undefined => {
  const upper = label.toUpperCase();
  for (const cat of CATEGORIES) {
    if (cat.keywords.some((k) => upper.includes(k))) return cat.label;
  }
  return undefined;
};

export default function HomeScreen() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [entryType, setEntryType] = useState<EntryType>("MONEY");
  const [modalVisible, setModalVisible] = useState(false);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [history, setHistory] = useState<DayRecord[]>([]);
  const [viewingRecord, setViewingRecord] = useState<DayRecord | null>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    loadToday();
    loadHistory();
  }, []);
  useEffect(() => {
    saveToday();
  }, [entries]);
  useEffect(() => {
    if (modalVisible) setTimeout(() => inputRef.current?.focus(), 350);
  }, [modalVisible]);

  const loadToday = async () => {
    try {
      const saved = await AsyncStorage.getItem(`entries-${todayKey()}`);
      if (saved) setEntries(JSON.parse(saved));
    } catch {}
  };

  const saveToday = async () => {
    try {
      await AsyncStorage.setItem(
        `entries-${todayKey()}`,
        JSON.stringify(entries),
      );
      const historyRaw = await AsyncStorage.getItem("history-index");
      const index: string[] = historyRaw ? JSON.parse(historyRaw) : [];
      if (!index.includes(todayKey())) {
        index.unshift(todayKey());
        await AsyncStorage.setItem("history-index", JSON.stringify(index));
      }
    } catch {}
  };

  const loadHistory = async () => {
    try {
      const historyRaw = await AsyncStorage.getItem("history-index");
      const index: string[] = historyRaw ? JSON.parse(historyRaw) : [];
      const records: DayRecord[] = [];
      for (const date of index) {
        const raw = await AsyncStorage.getItem(`entries-${date}`);
        if (raw) records.push({ date, entries: JSON.parse(raw) });
      }
      setHistory(records);
    } catch {}
  };

  const deleteEntry = (i: number) => {
    setEntries((prev) => prev.filter((_, idx) => idx !== i));
  };

  const toggleDone = (i: number) => {
    setEntries((prev) =>
      prev.map((e, idx) =>
        idx === i ? { ...e, done: !e.done, val: e.done ? "OPEN" : "DONE" } : e,
      ),
    );
  };

  const addEntry = () => {
    const raw = input.trim().toUpperCase();
    if (!raw) return;

    let label = raw;
    let val = "—";
    let category: string | undefined;

    if (entryType === "MONEY") {
      const match = raw.match(/^(.*?)\s+(\$?[\d]+\.?\d*)$/);
      if (match) {
        label = match[1].trim();
        val = `$${parseFloat(match[2].replace("$", "")).toFixed(2)}`;
      }
      category = getCategory(label);
    } else if (entryType === "GYM") {
      const parts = raw.split(/\s+/);
      label = parts.slice(0, -1).join(" ") || parts[0];
      val = parts.length > 1 ? parts[parts.length - 1] : "—";
      category = "FITNESS";
    } else {
      label = raw;
      val = "OPEN";
    }

    setEntries((prev) => [
      ...prev,
      { label, val, type: entryType, done: false, time: now(), category },
    ]);
    setInput("");
    setModalVisible(false);
  };

  const getMoneyTotal = (e: Entry[]) => {
    const sum = e
      .filter((x) => x.type === "MONEY")
      .reduce((acc, entry) => {
        const m = entry.val.match(/\$?(\d+(\.\d+)?)/);
        return acc + (m ? parseFloat(m[1]) : 0);
      }, 0);
    return `$${sum.toFixed(2)}`;
  };

  const date = new Date().toLocaleDateString("en-US");

  const groupedEntries = (e: Entry[]) => {
    const groups: {
      category: string;
      entries: { entry: Entry; index: number }[];
    }[] = [];
    e.forEach((entry, index) => {
      const cat = entry.category || (entry.type === "TODO" ? "TASKS" : "OTHER");
      const existing = groups.find((g) => g.category === cat);
      if (existing) {
        existing.entries.push({ entry, index });
      } else {
        groups.push({ category: cat, entries: [{ entry, index }] });
      }
    });
    return groups;
  };

  const renderEntries = (e: Entry[], isHistory = false) => {
    if (e.length === 0)
      return <Text style={styles.emptyReceipt}>NO ENTRIES YET</Text>;
    const groups = groupedEntries(e);
    return groups.map((group) => (
      <View key={group.category}>
        <Text style={styles.categoryLabel}>[{group.category}]</Text>
        {group.entries.map(({ entry: item, index: i }) => (
          <View style={styles.row} key={i}>
            <Text style={styles.entryTime}>{item.time}</Text>
            <Text style={[styles.itemText, item.done && styles.itemDone]}>
              {item.label}
            </Text>
            <View style={styles.valueArea}>
              <Text style={[styles.valText, item.done && styles.itemDone]}>
                {item.val}
              </Text>
              {!isHistory && (
                <>
                  {item.type === "TODO" && (
                    <TouchableOpacity
                      onPress={() => toggleDone(i)}
                      style={styles.doneBtn}
                    >
                      <Text style={styles.doneBtnText}>
                        {item.done ? "↩" : "✓"}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => deleteEntry(i)}
                    style={styles.deleteBtn}
                  >
                    <Text style={styles.deleteText}>–</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        ))}
      </View>
    ));
  };

  const renderReceipt = (e: Entry[], d: string, isHistory = false) => (
    <View style={styles.receipt}>
      <Text style={styles.storeName}>LIFERECEIPT</Text>
      <Text style={styles.storeTagline}>YOUR DAILY RECORD</Text>
      <Text style={styles.dashLine}>{DASH}</Text>
      <Text style={styles.meta}>DATE: {d}</Text>
      <Text style={styles.dashLine}>{DASH}</Text>
      <View style={styles.row}>
        <Text style={[styles.colHead, { marginLeft: 40 }]}>ITEM</Text>
        <Text style={styles.colHead}>AMT</Text>
      </View>
      <Text style={styles.dashLine}>{DASH}</Text>
      {renderEntries(e, isHistory)}
      <Text style={styles.dashLine}>{DASH}</Text>
      <View style={styles.row}>
        <Text style={styles.summaryLabel}>TOTAL SPENT</Text>
        <Text style={styles.summaryVal}>{getMoneyTotal(e)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.summaryLabel}>EXERCISES</Text>
        <Text style={styles.summaryVal}>
          {e.filter((x) => x.type === "GYM").length}
        </Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.summaryLabel}>TASKS DONE</Text>
        <Text style={styles.summaryVal}>
          {e.filter((x) => x.type === "TODO" && x.done).length}/
          {e.filter((x) => x.type === "TODO").length}
        </Text>
      </View>
      <View style={styles.boldLine} />
      <Text style={styles.thankYou}>THANK YOU</Text>
      <Text style={styles.dashLine}>{DASH}</Text>
      <View style={styles.qrWrap}>
        <QRCode
          value={`LifeReceipt-${d}`}
          size={100}
          color={INK}
          backgroundColor={BG}
        />
      </View>
      <Text style={styles.footerText}>TRACKED WITH LIFERECEIPT</Text>
      <Text style={styles.zigzag}>vvvvvvvvvvvvvvvvvvvvvvvvvvvvvv</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>LIFERECEIPT</Text>
        <TouchableOpacity
          onPress={() => {
            loadHistory();
            setHistoryVisible(true);
          }}
          style={styles.recordsBtn}
        >
          <Text style={styles.recordsBtnText}>RECORDS</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.zigzag}>^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^</Text>
        {renderReceipt(entries, date)}
        <View style={{ height: 120 }} />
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
            <TouchableOpacity activeOpacity={1}>
              <View style={styles.typePicker}>
                {(["MONEY", "GYM", "TODO"] as EntryType[]).map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.typeBtn,
                      entryType === t && styles.typeBtnActive,
                    ]}
                    onPress={() => setEntryType(t)}
                  >
                    <Text
                      style={[
                        styles.typeBtnText,
                        entryType === t && styles.typeBtnTextActive,
                      ]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                ref={inputRef}
                style={styles.modalInput}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={addEntry}
                placeholder={
                  entryType === "MONEY"
                    ? "BREAKFAST 12.50"
                    : entryType === "GYM"
                      ? "BENCH PRESS 135x8"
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

      <Modal visible={historyVisible} transparent animationType="slide">
        <SafeAreaView style={styles.historyScreen}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyTitle}>RECORDS</Text>
            <TouchableOpacity
              onPress={() => {
                setViewingRecord(null);
                setHistoryVisible(false);
              }}
            >
              <Text style={styles.historyClose}>CLOSE</Text>
            </TouchableOpacity>
          </View>
          {viewingRecord ? (
            <ScrollView
              contentContainerStyle={{
                alignItems: "center",
                paddingVertical: 20,
              }}
            >
              <TouchableOpacity
                onPress={() => setViewingRecord(null)}
                style={styles.backBtn}
              >
                <Text style={styles.backBtnText}>← BACK</Text>
              </TouchableOpacity>
              <Text style={styles.zigzag}>^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^</Text>
              {renderReceipt(viewingRecord.entries, viewingRecord.date, true)}
            </ScrollView>
          ) : (
            <ScrollView contentContainerStyle={{ padding: 20 }}>
              {history.length === 0 && (
                <Text style={styles.emptyText}>NO RECORDS YET</Text>
              )}
              {history.map((record, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.historyRow}
                  onPress={() => setViewingRecord(record)}
                >
                  <Text style={styles.historyDate}>{record.date}</Text>
                  <View style={styles.historyRight}>
                    <Text style={styles.historyAmt}>
                      {getMoneyTotal(record.entries)}
                    </Text>
                    <Text style={styles.historyChevron}>›</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  topBarTitle: {
    fontFamily: FONT,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 3,
    color: INK,
  },
  recordsBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 6,
  },
  recordsBtnText: {
    fontFamily: FONT,
    fontSize: 10,
    fontWeight: "700",
    color: MUTED,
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
  categoryLabel: {
    fontFamily: FONT,
    fontSize: 10,
    color: MUTED,
    letterSpacing: 1,
    marginTop: 10,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 6,
  },
  entryTime: { fontFamily: FONT, fontSize: 10, color: MUTED, width: 38 },
  colHead: { fontFamily: FONT, fontSize: 11, color: MUTED, fontWeight: "700" },
  itemText: { fontFamily: FONT, fontSize: 13, flex: 1 },
  itemDone: { textDecorationLine: "line-through", color: MUTED },
  valText: { fontFamily: FONT, fontSize: 13 },
  valueArea: { flexDirection: "row", alignItems: "center", gap: 6 },
  doneBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#f0f0f0",
    borderRadius: 6,
  },
  doneBtnText: { fontFamily: FONT, fontSize: 14, color: INK },
  deleteBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#f5f5f5",
    borderRadius: 6,
  },
  deleteText: {
    fontFamily: FONT,
    fontSize: 18,
    color: MUTED,
    fontWeight: "700",
  },
  emptyReceipt: {
    fontFamily: FONT,
    fontSize: 11,
    color: "#ccc",
    textAlign: "center",
    paddingVertical: 16,
  },
  summaryLabel: { fontFamily: FONT, fontSize: 12, color: MUTED },
  summaryVal: { fontFamily: FONT, fontSize: 12, fontWeight: "700", color: INK },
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
  bottomBar: {
    alignItems: "center",
    paddingVertical: 10,
    backgroundColor: BG,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  addBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: INK,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { color: "#fff", fontSize: 34, lineHeight: 40 },
  typePicker: { flexDirection: "row", gap: 8, marginBottom: 20 },
  typeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 8,
    alignItems: "center",
  },
  typeBtnActive: { backgroundColor: INK, borderColor: INK },
  typeBtnText: {
    fontFamily: FONT,
    fontSize: 11,
    fontWeight: "700",
    color: MUTED,
  },
  typeBtnTextActive: { color: "#fff" },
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
  historyScreen: { flex: 1, backgroundColor: BG },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  historyTitle: {
    fontFamily: FONT,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 2,
  },
  historyClose: { fontFamily: FONT, fontSize: 12, color: MUTED },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  historyDate: { fontFamily: FONT, fontSize: 13, color: INK },
  historyRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  historyAmt: { fontFamily: FONT, fontSize: 13, fontWeight: "700", color: INK },
  historyChevron: { fontSize: 20, color: MUTED },
  emptyText: {
    fontFamily: FONT,
    fontSize: 12,
    color: MUTED,
    textAlign: "center",
    marginTop: 40,
  },
  backBtn: { alignSelf: "flex-start", padding: 16 },
  backBtnText: { fontFamily: FONT, fontSize: 12, color: MUTED },
});
