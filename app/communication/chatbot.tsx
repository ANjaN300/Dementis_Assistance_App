import * as Speech from "expo-speech";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Dimensions,
} from "react-native";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width } = Dimensions.get("window");

type Message = {
  id: string;
  text: string;
  sender: "user" | "bot";
};

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [username, setUsername] = useState("User");
  const [userId, setUserId] = useState<number | null>(null);
  const [patientId, setPatientId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const flatListRef = useRef<FlatList>(null);
  const caregiverNumber = "tel:9585754328";

  // 🔥 CHANGE THIS TO YOUR IP
  const BASE_URL = "http://10.238.196.248:5000";

  // ===============================
  // LOAD SESSION
  // ===============================
  const loadSession = async () => {
    try {
      const storedSession = await AsyncStorage.getItem("session");
      if (!storedSession) return null;

      const parsed = JSON.parse(storedSession);

      setUserId(parsed.userId || null);
      setPatientId(parsed.patientId || parsed.userId || null);
      setUsername(parsed.username || "User");

      return parsed;
    } catch {
      return null;
    }
  };

  // ===============================
  // INIT
  // ===============================
  useEffect(() => {
    const init = async () => {
      setLoading(true);

      const session = await loadSession();
      const name = session?.username || "User";

      setUsername(name);

      const welcome = `Hello ${name} 👋  
I’m your AI assistant 🤖  
Ask me anything!`;

      setMessages([{ id: "1", text: welcome, sender: "bot" }]);
      Speech.speak(`Hello ${name}`);

      setLoading(false);
    };

    init();
  }, []);

  const speak = (text: string) => Speech.speak(text);

  // ===============================
  // AI CALL
  // ===============================
  const getAIReply = async (text: string) => {
    try {
      const res = await fetch(`${BASE_URL}/chat_ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json();
      return data.reply || "No response from AI.";
    } catch (error) {
      return "AI is not available right now.";
    }
  };

  // ===============================
  // LOCATION
  // ===============================
  const getLocationName = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return "Location permission denied.";

      const location = await Location.getCurrentPositionAsync({});
      const reverse = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (reverse.length > 0) {
        const place = reverse[0];
        return `You are at ${place.city}, ${place.region}, ${place.country}`;
      }

      return "Location not found.";
    } catch {
      return "Unable to get location.";
    }
  };

  // ===============================
  // MEDICINES
  // ===============================
  const getMedicines = async () => {
    try {
      const id = patientId || userId;
      if (!id) return "Please login again.";

      const res = await fetch(`${BASE_URL}/get_medicines/${id}`);
      const data = await res.json();

      if (data.status === "success" && data.medicines.length > 0) {
        let text = "Your medicines:\n";
        data.medicines.forEach((m: any, i: number) => {
          text += `${i + 1}. ${m.name} at ${m.time}\n`;
        });
        return text;
      }

      return "No medicines found.";
    } catch {
      return "Error fetching medicines.";
    }
  };

  // ===============================
  // SMART HYBRID LOGIC
  // ===============================
  const generateReply = async (text: string) => {
    const lower = text.toLowerCase();

    // 🔴 IMPORTANT FEATURES (RULE-BASED)
    if (lower.includes("medicine") || lower.includes("tablet")) {
      return await getMedicines();
    }

    if (lower.includes("location") || lower.includes("where")) {
      return await getLocationName();
    }

    if (lower.includes("help") || lower.includes("emergency")) {
      Alert.alert("Emergency", "Call caregiver?", [
        { text: "Cancel" },
        { text: "Call", onPress: () => Linking.openURL(caregiverNumber) },
      ]);
      return "Calling caregiver...";
    }

    // 🤖 AI FOR EVERYTHING ELSE
    return await getAIReply(text);
  };

  // ===============================
  // SEND MESSAGE
  // ===============================
  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: input,
      sender: "user",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    const reply = await generateReply(input);

    const botMsg: Message = {
      id: Date.now().toString() + "bot",
      text: reply,
      sender: "bot",
    };

    setMessages((prev) => [...prev, botMsg]);
    speak(reply);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  // ===============================
  // UI
  // ===============================
  const renderItem = ({ item }: { item: Message }) => (
    <View style={[styles.row, item.sender === "user" ? styles.right : styles.left]}>
      <View style={[styles.bubble, item.sender === "user" ? styles.user : styles.bot]}>
        <Text style={{ color: item.sender === "user" ? "#fff" : "#000" }}>
          {item.text}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />

      <View style={styles.container}>
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
        />

        <View style={styles.inputBox}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask anything..."
          />

          <TouchableOpacity onPress={sendMessage} style={styles.btn}>
            <Text style={{ color: "#fff" }}>Send</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f172a" },
  container: { flex: 1, padding: 10 },
  row: { marginVertical: 5, flexDirection: "row" },
  left: { justifyContent: "flex-start" },
  right: { justifyContent: "flex-end" },
  bubble: {
    padding: 12,
    borderRadius: 15,
    maxWidth: "75%",
  },
  user: { backgroundColor: "#2563eb" },
  bot: { backgroundColor: "#e2e8f0" },
  inputBox: {
    flexDirection: "row",
    marginTop: 10,
    backgroundColor: "#fff",
    borderRadius: 10,
  },
  input: { flex: 1, padding: 10 },
  btn: {
    backgroundColor: "#2563eb",
    padding: 12,
    justifyContent: "center",
  },
});