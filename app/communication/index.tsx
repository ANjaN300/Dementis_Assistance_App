import { router } from "expo-router";
import * as Speech from "expo-speech";
import React, { useEffect, useRef, useState } from "react";

import {
  Alert,
  Animated,
  FlatList,
  Linking,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import { Audio } from "expo-av";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

type Medicine = {
  id: number;
  name: string;
  time: string;
  taken: number;
  priority?: "High" | "Medium" | "Low";
  repeat_flag?: number;
};

type SessionData = {
  userId: number;
  role: string;
  patientId: number | null;
  username: string;
};

export default function MedicineReminderScreen() {
  const [medList, setMedList] = useState<Medicine[]>([]);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [emergencyActive, setEmergencyActive] = useState(false);

  const flashAnim = useRef(new Animated.Value(0)).current;

  // 👉 change these if needed
  const emergencyCallNumber = "tel:9585754328";
  const emergencySmsNumber = "9585754328";

  useEffect(() => {
    loadSessionAndMedicines();
  }, []);

  // ===============================
  // LOAD SESSION + MEDICINES
  // ===============================
  const loadSessionAndMedicines = async () => {
    try {
      setLoading(true);

      const storedSession = await AsyncStorage.getItem("session");

      if (!storedSession) {
        Alert.alert("Error", "Please login first");
        router.replace("/login");
        return;
      }

      const parsedSession: SessionData = JSON.parse(storedSession);
      console.log("Loaded session:", parsedSession);

      setSessionData(parsedSession);

      const patientId = parsedSession.patientId || parsedSession.userId;

      if (!patientId) {
        Alert.alert("Error", "Patient ID not found");
        return;
      }

      const res = await fetch(
        `http://10.238.196.248:5000/get_medicines/${patientId}`
      );

      const data = await res.json();
      console.log("Medicine response:", data);

      if (data.status === "success") {
        setMedList(data.medicines || []);
      } else {
        Alert.alert("Error", data.message || "Failed to load medicines");
      }
    } catch (err) {
      console.log("SESSION/FETCH ERROR:", err);
      Alert.alert("Error", "Failed to load session or medicines");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ===============================
  // PULL TO REFRESH
  // ===============================
  const onRefresh = async () => {
    setRefreshing(true);
    await loadSessionAndMedicines();
  };

  // ===============================
  // MARK AS TAKEN
  // ===============================
  const confirmTaken = async (id: number, name: string) => {
    try {
      const res = await fetch("http://10.238.196.248:5000/mark_taken", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();

      if (data.status === "success") {
        Speech.speak(`${name} marked as taken`);
        loadSessionAndMedicines();
      } else {
        Alert.alert("Error", data.message || "Unable to update medicine");
      }
    } catch (err) {
      console.log("Mark taken error:", err);
      Alert.alert("Error", "Server issue");
    }
  };

  // ===============================
  // EMERGENCY ALARM SOUND
  // ===============================
  const playAlarm = async () => {
    try {
      const { sound } = await Audio.Sound.createAsync(
        require("../../assets/emergency.mp3")
      );
      await sound.playAsync();

      setTimeout(async () => {
        await sound.stopAsync();
        await sound.unloadAsync();
      }, 5000);
    } catch (error) {
      console.log("Alarm file missing:", error);
    }
  };

  // ===============================
  // FLASHING BACKGROUND
  // ===============================
  const startFlashing = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(flashAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: false,
        }),
        Animated.timing(flashAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: false,
        }),
      ])
    ).start();
  };

  // ===============================
  // EMERGENCY SOS
  // ===============================
  const handleSOS = async () => {
    setEmergencyActive(true);

    Speech.speak(
      "Emergency activated. Sending your location and calling caregiver."
    );

    startFlashing();
    playAlarm();

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert("Location permission denied");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const link = `https://maps.google.com/?q=${location.coords.latitude},${location.coords.longitude}`;

      const message = encodeURIComponent(
        `Emergency! My location: ${link}`
      );

      Linking.openURL(`sms:${emergencySmsNumber}?body=${message}`);
      Linking.openURL(emergencyCallNumber);
    } catch (error) {
      console.log("Location error:", error);
      Alert.alert("Error", "Could not fetch location");
    }
  };

  // ===============================
  // LOGOUT
  // ===============================
  const handleLogout = async () => {
    await AsyncStorage.removeItem("session");
    router.replace("/login");
  };

  // ===============================
  // STATS
  // ===============================
  const takenCount = medList.filter((m) => m.taken === 1).length;
  const pendingCount = medList.length - takenCount;

  const getPriorityStyle = (priority?: string) => {
    switch (priority) {
      case "High":
        return { backgroundColor: "#EF4444" };
      case "Medium":
        return { backgroundColor: "#F59E0B" };
      default:
        return { backgroundColor: "#10B981" };
    }
  };

  const flashColor = flashAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#F8FAFC", "#FEE2E2"],
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading medicines...</Text>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.container, { backgroundColor: flashColor }]}>
      <StatusBar barStyle="dark-content" />

      <SafeAreaView style={{ flex: 1 }}>
        {/* Emergency Banner */}
        {emergencyActive && (
          <View style={styles.emergencyBanner}>
            <Text style={styles.emergencyText}>🚨 EMERGENCY ACTIVE</Text>
          </View>
        )}

        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.header}>Medicine Reminder</Text>
            <Text style={styles.welcomeText}>
              Welcome, {sessionData?.username || "User"}
            </Text>
            <Text style={styles.date}>{new Date().toDateString()}</Text>
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{takenCount}</Text>
            <Text style={styles.statLabel}>Taken</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{pendingCount}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
        </View>

        {/* AI Assistant */}
        <TouchableOpacity
          style={styles.aiButton}
          onPress={() => router.push("/communication/chatbot")}
        >
          <Text style={styles.buttonText}>🤖 AI Assistant</Text>
        </TouchableOpacity>

        {/* Medicines */}
        <Text style={styles.sectionTitle}>Today’s Medicines</Text>

        <FlatList
          data={medList}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingBottom: 180 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No medicines added yet</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.medicineCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.medName}>{item.name}</Text>

                <Text
                  style={[
                    styles.priorityBadge,
                    getPriorityStyle(item.priority),
                  ]}
                >
                  {item.priority || "Low"}
                </Text>
              </View>

              <Text style={styles.medInfo}>
                ⏰ {item.time}   •   🔁 {item.repeat_flag ? "Daily" : "Once"}
              </Text>

              <View style={[styles.rowBetween, { marginTop: 12 }]}>
                <Text style={styles.statusText}>
                  {item.taken === 1 ? "✅ Taken" : "❗ Pending"}
                </Text>

                {item.taken === 0 && (
                  <TouchableOpacity
                    style={styles.takeNowBtn}
                    onPress={() => confirmTaken(item.id, item.name)}
                  >
                    <Text style={styles.takeNowText}>Take Now</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />

        {/* SOS Button */}
        <TouchableOpacity style={styles.sosButton} onPress={handleSOS}>
          <Text style={styles.sosText}>🚨 EMERGENCY SOS</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
  },

  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#475569",
  },

  emergencyBanner: {
    backgroundColor: "#DC2626",
    paddingVertical: 12,
    borderRadius: 14,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },

  emergencyText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 16,
    letterSpacing: 0.5,
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },

  header: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#0F172A",
  },

  welcomeText: {
    fontSize: 16,
    color: "#475569",
    marginTop: 4,
  },

  date: {
    fontSize: 14,
    color: "#94A3B8",
    marginTop: 4,
  },

  logoutBtn: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },

  logoutText: {
    color: "#0F172A",
    fontWeight: "600",
  },

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 20,
    marginHorizontal: 5,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },

  statNumber: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2563EB",
  },

  statLabel: {
    fontSize: 15,
    color: "#64748B",
    marginTop: 4,
  },

  aiButton: {
    backgroundColor: "#7C3AED",
    padding: 16,
    borderRadius: 18,
    alignItems: "center",
    marginBottom: 18,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },

  buttonText: {
    color: "white",
    fontSize: 17,
    fontWeight: "bold",
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 10,
  },

  medicineCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 20,
    marginVertical: 8,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },

  medName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    flex: 1,
    paddingRight: 10,
  },

  medInfo: {
    marginTop: 8,
    color: "#64748B",
    fontSize: 15,
  },

  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  priorityBadge: {
    color: "white",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    fontWeight: "bold",
    fontSize: 12,
    overflow: "hidden",
  },

  statusText: {
    fontSize: 15,
    color: "#334155",
    fontWeight: "500",
  },

  takeNowBtn: {
    backgroundColor: "#16A34A",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },

  takeNowText: {
    color: "white",
    fontWeight: "bold",
  },

  emptyBox: {
    marginTop: 30,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 25,
    borderRadius: 18,
  },

  emptyText: {
    color: "#64748B",
    fontSize: 16,
  },

  sosButton: {
    position: "absolute",
    bottom: 20,
    left: 0,
    right: 0,
    backgroundColor: "#DC2626",
    paddingVertical: 20,
    borderRadius: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 8,
    marginHorizontal: 18,
  },

  sosText: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
});