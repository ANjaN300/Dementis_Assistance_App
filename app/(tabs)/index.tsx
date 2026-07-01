import { useRouter, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  StatusBar,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Index() {
  const router = useRouter();
  const { role } = useLocalSearchParams();
  const [showSplash, setShowSplash] = useState(true);

  // Splash screen for 2 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem("session");
      router.replace("/login");
    } catch (error) {
      console.log("Logout error:", error);
      Alert.alert("Error", "Unable to logout");
    }
  };

  // --- Splash Screen ---
  if (showSplash) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#4F46E5" />
        <Text style={styles.appName}>Memora</Text>
        <Text style={styles.caption}>Your personal health companion</Text>
      </View>
    );
  }

  // --- If not logged in ---
  if (!role) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#F4F8FF" />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🔐</Text>
          <Text style={styles.emptyTitle}>Please login first</Text>
          <Text style={styles.emptySubtitle}>
            You need to log in to access your health dashboard.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.replace("/login")}
          >
            <Text style={styles.primaryButtonText}>Go to Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const roleText = String(role);
  const isCaregiver = roleText === "caregiver";
  const isPatient = roleText === "patient";

  // --- Dashboard ---
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F8FF" />
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerCard}>
          <Text style={styles.headerEmoji}>💜</Text>
          <Text style={styles.title}>Health Monitoring Dashboard</Text>
          <Text style={styles.subtitle}>
            Manage care, reminders, safety tools, and daily support.
          </Text>

          <View
            style={[
              styles.roleBadge,
              isCaregiver ? styles.caregiverBadge : styles.patientBadge,
            ]}
          >
            <Text style={styles.roleBadgeText}>
              Logged in as: {roleText.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Caregiver Section */}
        {isCaregiver && (
          <>
            <Text style={styles.sectionTitle}>Caregiver Tools</Text>

            <DashboardCard
              emoji="🧭"
              title="Navigation Assistance"
              subtitle="Help guide and support patient movement"
              onPress={() => router.push("/caregiver")}
            />

            <DashboardCard
              emoji="💊"
              title="Add Medicine"
              subtitle="Create and manage medicine schedules"
              onPress={() => router.push("/communication/add")}
            />

            <DashboardCard
              emoji="📋"
              title="View History"
              subtitle="Check medicine and reminder history"
              onPress={() => router.push("/communication/history")}
            />

            <DashboardCard
              emoji="👨‍👩‍👧"
              title="Add Family"
              subtitle="Register and manage known family members"
              onPress={() => router.push("/face-recognition")}
            />
          </>
        )}

        {/* Patient Section */}
        {isPatient && (
          <>
            <Text style={styles.sectionTitle}>Patient Tools</Text>

            <DashboardCard
              emoji="🙂"
              title="Face Recognition"
              subtitle="Identify and recognize known faces"
              onPress={() => router.push("/face-recognition/camera")}
            />

            <DashboardCard
              emoji="💊"
              title="Medicine Reminder"
              subtitle="Check your medicines and reminder schedule"
              onPress={() => router.push("/communication")}
            />

            <DashboardCard
              emoji="📷"
              title="Object Detection"
              subtitle="Detect surrounding objects using camera"
              onPress={() => router.push("/detect")}
            />

            <DashboardCard
              emoji="📍"
              title="Navigation Assistance"
              subtitle="Patient-side support for safer movement"
              onPress={() => router.push("/patient")}
            />

            <DashboardCard
              emoji="🧠"
              title="Memory Games"
              subtitle="Daily brain exercises for cognitive support"
              onPress={() => router.push("/game")}
            />
          </>
        )}

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function DashboardCard({
  emoji,
  title,
  subtitle,
  onPress,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardIconBox}>
        <Text style={styles.cardEmoji}>{emoji}</Text>
      </View>

      <View style={styles.cardTextBox}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>

      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );
}

// --- Styles ---
const styles = StyleSheet.create({
  // Splash screen
  splashContainer: {
    flex: 1,
    backgroundColor: "#4F46E5",
    justifyContent: "center",
    alignItems: "center",
  },
  appName: { fontSize: 48, fontWeight: "900", color: "#FFF", marginBottom: 16 },
  caption: { fontSize: 18, fontWeight: "500", color: "#E0E7FF" },

  safeArea: { flex: 1, backgroundColor: "#F4F8FF" },
  scrollContainer: { padding: 20, paddingBottom: 40 },

  headerCard: {
    backgroundColor: "#E9EEFF",
    borderRadius: 28,
    padding: 24,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 5,
  },
  headerEmoji: { fontSize: 42, marginBottom: 10 },
  title: { fontSize: 28, fontWeight: "800", color: "#1E293B", textAlign: "center", marginBottom: 8 },
  subtitle: { fontSize: 15, color: "#64748B", textAlign: "center", lineHeight: 22, marginBottom: 16 },
  roleBadge: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 },
  caregiverBadge: { backgroundColor: "#DDD6FE" },
  patientBadge: { backgroundColor: "#DBEAFE" },
  roleBadgeText: { fontSize: 13, fontWeight: "800", color: "#1E293B", letterSpacing: 0.4 },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: "#1E293B", marginBottom: 16, marginTop: 6 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 24, padding: 18, marginBottom: 16, flexDirection: "row", alignItems: "center", shadowColor: "#000", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 4 },
  cardIconBox: { width: 58, height: 58, borderRadius: 18, backgroundColor: "#EEF2FF", justifyContent: "center", alignItems: "center", marginRight: 14 },
  cardEmoji: { fontSize: 28 },
  cardTextBox: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: "800", color: "#1E293B", marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: "#64748B", lineHeight: 20 },
  arrow: { fontSize: 28, color: "#94A3B8", fontWeight: "700", marginLeft: 8 },
  logoutButton: { backgroundColor: "#EF4444", paddingVertical: 16, borderRadius: 18, alignItems: "center", justifyContent: "center", marginTop: 14, shadowColor: "#EF4444", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 5 },
  logoutText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  emptyEmoji: { fontSize: 52, marginBottom: 16 },
  emptyTitle: { fontSize: 28, fontWeight: "900", color: "#1E293B", marginBottom: 10 },
  emptySubtitle: { fontSize: 16, color: "#64748B", textAlign: "center", lineHeight: 24, marginBottom: 24 },
  primaryButton: { backgroundColor: "#4F46E5", paddingVertical: 16, paddingHorizontal: 28, borderRadius: 18 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
});