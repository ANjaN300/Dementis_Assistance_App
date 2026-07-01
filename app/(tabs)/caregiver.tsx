import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StatusBar,
} from "react-native";

import MapView, { Marker } from "react-native-maps";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Caregiver() {
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [homeLocation, setHomeLocation] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const API_KEY =
    "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjM3ZDg2YzdmNGQ4NzQ3ZTRiNjUwYzdlMjVmMmFkNzQzIiwiaCI6Im11cm11cjY0In0="; // <-- replace this

  const saveHome = async () => {
    if (!address.trim() || !phone.trim()) {
      Alert.alert("Missing Details", "Please enter address and phone number.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `https://api.openrouteservice.org/geocode/search?api_key=${API_KEY}&text=${encodeURIComponent(
          address
        )}`
      );

      const data = await response.json();

      if (!data.features || data.features.length === 0) {
        Alert.alert("Address Not Found", "Please enter a valid home address.");
        setLoading(false);
        return;
      }

      const coords = data.features[0].geometry.coordinates;

      const home = {
        latitude: coords[1],
        longitude: coords[0],
      };

      setHomeLocation(home);

      await AsyncStorage.setItem("HOME_LOCATION", JSON.stringify(home));
      await AsyncStorage.setItem("CAREGIVER_PHONE", phone);

      Alert.alert("Success", "Home address saved successfully ❤️");

      setAddress("");
      setPhone("");
    } catch (err) {
      Alert.alert("Error", "Something went wrong while saving address.");
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7FF" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerCard}>
          <Text style={styles.headerEmoji}>🏡</Text>
          <Text style={styles.title}>Caregiver Setup</Text>
          <Text style={styles.subtitle}>
            Save the patient's home location and emergency contact for safety
            tracking.
          </Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          <Text style={styles.label}>📍 Home Address</Text>
          <TextInput
            placeholder="Enter Home Address"
            placeholderTextColor="#9CA3AF"
            value={address}
            onChangeText={setAddress}
            style={styles.input}
            multiline
          />

          <Text style={styles.label}>📞 Caregiver Phone</Text>
          <TextInput
            placeholder="Enter Phone Number"
            placeholderTextColor="#9CA3AF"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            style={styles.input}
            maxLength={15}
          />

          <TouchableOpacity
            style={[styles.button, loading && { opacity: 0.7 }]}
            onPress={saveHome}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Save Home Address</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Map Section */}
        {homeLocation && (
          <View style={styles.mapCard}>
            <Text style={styles.mapTitle}>📌 Saved Home Location</Text>

            <MapView
              style={styles.map}
              initialRegion={{
                latitude: homeLocation.latitude,
                longitude: homeLocation.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
            >
              <Marker coordinate={homeLocation} title="Home" />
            </MapView>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F7FF",
  },

  scrollContainer: {
    padding: 20,
    paddingBottom: 30,
  },

  headerCard: {
    backgroundColor: "#E9EEFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 5,
  },

  headerEmoji: {
    fontSize: 42,
    marginBottom: 10,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 20,
  },

  label: {
    fontSize: 15,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 8,
    marginTop: 6,
  },

  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: "#0F172A",
    marginBottom: 18,
  },

  button: {
    backgroundColor: "#4F46E5",
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  mapCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 4,
  },

  mapTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 14,
  },

  map: {
    width: "100%",
    height: 300,
    borderRadius: 20,
    overflow: "hidden",
  },
});