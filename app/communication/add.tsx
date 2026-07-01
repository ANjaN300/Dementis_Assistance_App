import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Image,
  Alert,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import * as Notifications from "expo-notifications";
import * as Speech from "expo-speech";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

export default function AddMedicine() {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState<"High" | "Medium" | "Low">("Medium");
  const [repeat, setRepeat] = useState(false);
  const [time, setTime] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  const [userId, setUserId] = useState<number | null>(null);
  const [patientId, setPatientId] = useState<number | null>(null);

  // ===============================
  // LOAD SESSION
  // ===============================
  useEffect(() => {
    const loadSession = async () => {
      try {
        const stored = await AsyncStorage.getItem("session");

        if (!stored) {
          Alert.alert("Session Expired", "Please login again.");
          return;
        }

        const parsed = JSON.parse(stored);

        setUserId(parsed.userId);
        setPatientId(parsed.patientId);

        console.log("SESSION LOADED:", parsed);
      } catch (err) {
        console.log("Session error:", err);
      }
    };

    loadSession();
  }, []);

  // ===============================
  // IMAGE PICKER
  // ===============================
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  // ===============================
  // SAVE MEDICINE
  // ===============================
  const saveMedicine = async () => {
    if (!name) {
      Alert.alert("Error", "Enter medicine name");
      return;
    }

    if (!userId || !patientId) {
      Alert.alert("Error", "Session not loaded. Login again.");
      return;
    }

    try {
      const res = await fetch("http://10.238.196.248:5000/add_medicine", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          caregiver_id: userId,
          patient_id: patientId,
          name: name,
          notes: notes || "",
          priority,
          repeat,
          time: time.toISOString(),
          image: image || "",
        }),
      });

      const data = await res.json();
      console.log("RESPONSE:", data);

      if (data.status === "success") {
        // 🔔 Notification
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "💊 Medicine Reminder",
            body: `Time to take ${name}`,
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: time,
          },
        });

        // 🔊 Voice
        Speech.speak(`${name} scheduled successfully`);

        Alert.alert("Success", "Medicine added!");

        router.replace("/"); // go back
      } else {
        Alert.alert("Error", data.message || "Something went wrong");
      }
    } catch (err) {
      console.log("ERROR:", err);
      Alert.alert("Error", "Server not reachable");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>💊 Add Medicine</Text>

      <TextInput
        placeholder="Medicine Name"
        value={name}
        onChangeText={setName}
        style={styles.input}
      />

      <TextInput
        placeholder="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        style={styles.input}
      />

      {/* Priority */}
      <View style={styles.priorityRow}>
        {["High", "Medium", "Low"].map((level) => (
          <TouchableOpacity
            key={level}
            style={[
              styles.priorityBtn,
              priority === level && styles.activePriority,
            ]}
            onPress={() =>
              setPriority(level as "High" | "Medium" | "Low")
            }
          >
            <Text style={styles.priorityText}>{level}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Repeat */}
      <View style={styles.row}>
        <Text style={styles.label}>Repeat Daily</Text>
        <Switch value={repeat} onValueChange={setRepeat} />
      </View>

      {/* Time */}
      <TouchableOpacity
        style={styles.timeBtn}
        onPress={() => setShowPicker(true)}
      >
        <Text style={styles.timeText}>
          ⏰ {time.toLocaleTimeString()}
        </Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={time}
          mode="time"
          onChange={(e, selected) => {
            setShowPicker(false);
            if (selected) setTime(selected);
          }}
        />
      )}

      {/* Image */}
      <TouchableOpacity style={styles.imageBtn} onPress={pickImage}>
        <Text style={styles.btnText}>📷 Upload Photo</Text>
      </TouchableOpacity>

      {image && (
        <Image source={{ uri: image }} style={styles.image} />
      )}

      {/* Save */}
      <TouchableOpacity style={styles.saveBtn} onPress={saveMedicine}>
        <Text style={styles.saveText}>Save Medicine</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
    padding: 20,
  },

  header: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
  },

  input: {
    backgroundColor: "#1e293b",
    padding: 15,
    borderRadius: 12,
    color: "#fff",
    marginBottom: 10,
  },

  priorityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 10,
  },

  priorityBtn: {
    flex: 1,
    backgroundColor: "#334155",
    padding: 12,
    marginHorizontal: 5,
    borderRadius: 10,
    alignItems: "center",
  },

  activePriority: {
    backgroundColor: "#22c55e",
  },

  priorityText: {
    color: "#fff",
    fontWeight: "bold",
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 10,
  },

  label: {
    color: "#fff",
    fontSize: 16,
  },

  timeBtn: {
    backgroundColor: "#6366f1",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: 10,
  },

  timeText: {
    color: "#fff",
    fontWeight: "bold",
  },

  imageBtn: {
    backgroundColor: "#16a34a",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: 10,
  },

  btnText: {
    color: "#fff",
    fontWeight: "bold",
  },

  image: {
    width: "100%",
    height: 150,
    borderRadius: 10,
    marginVertical: 10,
  },

  saveBtn: {
    backgroundColor: "#2563eb",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
    marginTop: 20,
  },

  saveText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});