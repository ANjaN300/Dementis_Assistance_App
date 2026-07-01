import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  StatusBar,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";

const { width } = Dimensions.get("window");

type MedicineHistory = {
  id: number;
  name: string;
  time: string;
  taken: number;
  priority?: "High" | "Medium" | "Low";
  repeat_flag?: number;
};

export default function History() {
  const [list, setList] = useState<MedicineHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // =========================
  // LOAD HISTORY FROM DB
  // =========================
  const loadHistory = async () => {
    try {
      setLoading(true);

      const session = await AsyncStorage.getItem("session");

      if (!session) {
        Alert.alert("Error", "Session not found. Please login again.");
        setLoading(false);
        return;
      }

      const parsed = JSON.parse(session);
      console.log("SESSION:", parsed);

      const patientId = parsed.patientId || parsed.userId;

      if (!patientId) {
        Alert.alert("Error", "Patient ID not found.");
        setLoading(false);
        return;
      }

      const res = await fetch(
        `http://10.238.196.248:5000/medicine_history/${patientId}`
      );

      const data = await res.json();
      console.log("History response:", data);

      if (data.status === "success") {
        setList(data.history || []);
      } else {
        Alert.alert("Error", data.message || "Failed to load history");
      }
    } catch (error) {
      console.log("History fetch error:", error);
      Alert.alert("Error", "Server not reachable");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // First load
  useEffect(() => {
    loadHistory();
  }, []);

  // Reload when page opens again
  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHistory();
  };

  // =========================
  // UI HELPERS
  // =========================
  const takenCount = list.filter((item) => item.taken === 1).length;
  const pendingCount = list.length - takenCount;

  const getPriorityStyle = (priority?: string) => {
    switch (priority) {
      case "High":
        return { backgroundColor: "#EF4444" };
      case "Medium":
        return { backgroundColor: "#F59E0B" };
      default:
        return { backgroundColor: "#22C55E" };
    }
  };

  const renderItem = ({ item }: { item: MedicineHistory }) => (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.name}>{item.name}</Text>

        <View style={[styles.priorityBadge, getPriorityStyle(item.priority)]}>
          <Text style={styles.priorityText}>{item.priority || "Low"}</Text>
        </View>
      </View>

      <Text style={styles.info}>⏰ Time: {item.time}</Text>
      <Text style={styles.info}>
        🔁 Repeat: {item.repeat_flag ? "Daily" : "Once"}
      </Text>

      <View
        style={[
          styles.statusBox,
          item.taken === 1 ? styles.takenBox : styles.pendingBox,
        ]}
      >
        <Text
          style={[
            styles.statusText,
            item.taken === 1 ? styles.takenText : styles.pendingText,
          ]}
        >
          {item.taken === 1 ? "✅ Taken" : "❗ Pending"}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#EEF4FF" />

      <View style={styles.container}>
        {/* HEADER */}
        <View style={styles.headerCard}>
          <Text style={styles.headerEmoji}>💊</Text>
          <Text style={styles.title}>Medicine History</Text>
          <Text style={styles.subtitle}>
            View all medicines and check whether they were taken or pending.
          </Text>
        </View>

        {/* STATS */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{list.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#16A34A" }]}>
              {takenCount}
            </Text>
            <Text style={styles.statLabel}>Taken</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#DC2626" }]}>
              {pendingCount}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
        </View>

        {/* REFRESH BUTTON */}
        <TouchableOpacity style={styles.refreshBtn} onPress={loadHistory}>
          <Text style={styles.refreshText}>↻ Refresh History</Text>
        </TouchableOpacity>

        {/* LIST */}
        {loading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Loading medicine history...</Text>
          </View>
        ) : list.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyTitle}>No Medicine History</Text>
            <Text style={styles.emptySubtitle}>
              No medicines have been added yet.
            </Text>
          </View>
        ) : (
          <FlatList
            data={list}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 30 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#EEF4FF",
  },

  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
  },

  headerCard: {
    backgroundColor: "#E0E7FF",
    borderRadius: 26,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: "center",
    marginBottom: 18,
    elevation: 4,
  },

  headerEmoji: {
    fontSize: 42,
    marginBottom: 10,
  },

  title: {
    fontSize: width * 0.07,
    fontWeight: "900",
    color: "#1E293B",
    marginBottom: 8,
    textAlign: "center",
  },

  subtitle: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
  },

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingVertical: 18,
    marginHorizontal: 5,
    borderRadius: 22,
    alignItems: "center",
    elevation: 3,
  },

  statNumber: {
    fontSize: 28,
    fontWeight: "900",
    color: "#4F46E5",
  },

  statLabel: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 4,
    fontWeight: "700",
  },

  refreshBtn: {
    backgroundColor: "#4F46E5",
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: "center",
    marginBottom: 16,
    elevation: 3,
  },

  refreshText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
    elevation: 3,
  },

  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  name: {
    fontSize: 20,
    fontWeight: "900",
    color: "#1E293B",
    flex: 1,
    marginRight: 10,
  },

  info: {
    fontSize: 15,
    color: "#475569",
    marginTop: 8,
    fontWeight: "500",
  },

  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },

  priorityText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  statusBox: {
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: 14,
    alignItems: "center",
  },

  takenBox: {
    backgroundColor: "#DCFCE7",
  },

  pendingBox: {
    backgroundColor: "#FEE2E2",
  },

  statusText: {
    fontSize: 15,
    fontWeight: "800",
  },

  takenText: {
    color: "#15803D",
  },

  pendingText: {
    color: "#B91C1C",
  },

  loaderBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#475569",
    fontWeight: "600",
  },

  emptyBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },

  emptyEmoji: {
    fontSize: 54,
    marginBottom: 14,
  },

  emptyTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#1E293B",
    marginBottom: 8,
  },

  emptySubtitle: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
  },
});