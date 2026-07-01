import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

import * as Location from "expo-location";
import * as Speech from "expo-speech";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Patient() {
  const mapRef = useRef<MapView>(null);
  const locationWatcher = useRef<any>(null);

  const [currentLocation, setCurrentLocation] = useState<any>(null);
  const [homeLocation, setHomeLocation] = useState<any>(null);
  const [route, setRoute] = useState<any[]>([]);
  const [spoken, setSpoken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [routeLoading, setRouteLoading] = useState(false);

  const API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjM3ZDg2YzdmNGQ4NzQ3ZTRiNjUwYzdlMjVmMmFkNzQzIiwiaCI6Im11cm11cjY0In0="; // replace this

  useEffect(() => {
    initialize();

    return () => {
      if (locationWatcher.current) {
        locationWatcher.current.remove();
      }
      Speech.stop();
    };
  }, []);

  const initialize = async () => {
    try {
      setLoading(true);

      let { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert("Permission Required", "Location permission is required.");
        setLoading(false);
        return;
      }

      const savedHome = await AsyncStorage.getItem("HOME_LOCATION");

      if (savedHome === null) {
        Alert.alert("Home Not Found", "Caregiver has not saved home location.");
        setLoading(false);
        return;
      }

      const home = JSON.parse(savedHome);

      if (!home.latitude || !home.longitude) {
        Alert.alert("Invalid Home Location", "Saved home location is invalid.");
        setLoading(false);
        return;
      }

      setHomeLocation(home);

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const patient = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      };

      setCurrentLocation(patient);

      await getRoute(patient, home);

      locationWatcher.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 5,
        },
        (location) => {
          const updatedPatient = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          };

          setCurrentLocation(updatedPatient);

          if (mapRef.current) {
            mapRef.current.animateToRegion({
              latitude: updatedPatient.latitude,
              longitude: updatedPatient.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            });
          }
        }
      );
    } catch (err) {
      console.log(err);
      Alert.alert("Initialization Error", "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const getRoute = async (start: any, end: any) => {
    try {
      setRouteLoading(true);

      const response = await fetch(
        "https://api.openrouteservice.org/v2/directions/foot-walking/geojson",
        {
          method: "POST",
          headers: {
            Authorization: API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            coordinates: [
              [start.longitude, start.latitude],
              [end.longitude, end.latitude],
            ],
            preference: "shortest",
            instructions: true,
          }),
        }
      );

      const data = await response.json();

      if (!data || !data.features || data.features.length === 0) {
        Alert.alert("Route Not Found", "Could not find route to home.");
        return;
      }

      const coords = data.features[0].geometry.coordinates;

      const routePoints = coords.map((point: any) => ({
        latitude: point[1],
        longitude: point[0],
      }));

      setRoute(routePoints);

      if (!spoken) {
        Speech.speak(
          "Navigation started. Following the shortest route to home.",
          { language: "en-US" }
        );
        setSpoken(true);
      }
    } catch (error) {
      console.log(error);
      Alert.alert("Route Loading Failed", "Could not load route.");
    } finally {
      setRouteLoading(false);
    }
  };

  const recenterMap = () => {
    if (mapRef.current && currentLocation) {
      mapRef.current.animateToRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  };

  if (loading || !currentLocation || !homeLocation) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#F4F8FF" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingEmoji}>📍</Text>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingTitle}>Loading Navigation...</Text>
          <Text style={styles.loadingSubtitle}>
            Preparing safe route to home
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F8FF" />

      <View style={styles.container}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation={true}
          showsMyLocationButton={true}
        >
          <Marker coordinate={currentLocation} title="Patient" pinColor="#4F46E5" />
          <Marker coordinate={homeLocation} title="Home" pinColor="#EF4444" />

          {route.length > 0 && (
            <Polyline
              coordinates={route}
              strokeWidth={6}
              strokeColor="#2563EB"
            />
          )}
        </MapView>

        {/* Top Status Card */}
        <View style={styles.topCard}>
          <Text style={styles.topEmoji}>🏠</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.topTitle}>Navigation to Home</Text>
            <Text style={styles.topSubtitle}>
              Safe walking route is active
            </Text>
          </View>
        </View>

        {/* Bottom Info Card */}
        <View style={styles.bottomCard}>
          <Text style={styles.sectionTitle}>Live Navigation Status</Text>

          <View style={styles.infoRow}>
            <View style={styles.infoChip}>
              <Text style={styles.infoChipText}>📍 Patient Live Location</Text>
            </View>

            <View style={[styles.infoChip, { backgroundColor: "#FEE2E2" }]}>
              <Text style={[styles.infoChipText, { color: "#B91C1C" }]}>
                🏠 Home Destination
              </Text>
            </View>
          </View>

          <Text style={styles.routeStatus}>
            {routeLoading
              ? "Loading route..."
              : route.length > 0
              ? "Route loaded successfully"
              : "Route not available"}
          </Text>

          <TouchableOpacity style={styles.recenterButton} onPress={recenterMap}>
            <Text style={styles.recenterButtonText}>Recenter Map</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F8FF",
  },

  container: {
    flex: 1,
  },

  map: {
    flex: 1,
  },

  topCard: {
    position: "absolute",
    top: 18,
    left: 16,
    right: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },

  topEmoji: {
    fontSize: 30,
    marginRight: 14,
  },

  topTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1E293B",
  },

  topSubtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 4,
  },

  bottomCard: {
    position: "absolute",
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 14,
  },

  infoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },

  infoChip: {
    backgroundColor: "#E0E7FF",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },

  infoChipText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#3730A3",
  },

  routeStatus: {
    fontSize: 15,
    color: "#475569",
    marginBottom: 18,
    fontWeight: "600",
  },

  recenterButton: {
    backgroundColor: "#4F46E5",
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  recenterButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  loadingEmoji: {
    fontSize: 52,
    marginBottom: 18,
  },

  loadingTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#1E293B",
    marginTop: 18,
    marginBottom: 8,
  },

  loadingSubtitle: {
    fontSize: 16,
    color: "#64748B",
    textAlign: "center",
  },
});