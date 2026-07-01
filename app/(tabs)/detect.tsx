import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

export default function DetectScreen() {
  const [image, setImage] = useState<string | null>(null);
  const [objects, setObjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Permission Required", "Camera permission is required.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setImage(uri);
      setObjects([]);
      sendImage(uri);
    }
  };

  const sendImage = async (uri: string) => {
    const formData = new FormData();

    formData.append("image", {
      uri: uri,
      name: "photo.jpg",
      type: "image/jpeg",
    } as any);

    try {
      setLoading(true);

      const response = await fetch("http://10.238.196.248:5000/detect", {
        method: "POST",
        headers: {
          "Content-Type": "multipart/form-data",
        },
        body: formData,
      });

      const data = await response.json();
      console.log("Response:", data);

      setObjects(data.objects || []);

      if (!data.objects || data.objects.length === 0) {
        Alert.alert("Detection Result", "No objects detected.");
      }
    } catch (error) {
      console.log(error);
      Alert.alert("Connection Failed", "Could not connect to detection server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FF" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerCard}>
          <Text style={styles.headerEmoji}>📷</Text>
          <Text style={styles.title}>Object Detection</Text>
          <Text style={styles.subtitle}>
            Capture an image and detect surrounding objects instantly.
          </Text>
        </View>

        {/* Camera Button */}
        <TouchableOpacity style={styles.cameraButton} onPress={takePhoto}>
          <Text style={styles.cameraButtonText}>Take Photo</Text>
        </TouchableOpacity>

        {/* Image Preview */}
        <View style={styles.imageCard}>
          {image ? (
            <Image source={{ uri: image }} style={styles.image} />
          ) : (
            <View style={styles.placeholderBox}>
              <Text style={styles.placeholderEmoji}>🖼️</Text>
              <Text style={styles.placeholderText}>No image captured yet</Text>
            </View>
          )}
        </View>

        {/* Loading */}
        {loading && (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Detecting objects...</Text>
          </View>
        )}

        {/* Detected Objects */}
        <View style={styles.resultCard}>
          <Text style={styles.resultTitle}>Detected Objects</Text>

          {!loading && objects.length === 0 ? (
            <Text style={styles.emptyText}>No objects detected yet</Text>
          ) : (
            <View style={styles.chipContainer}>
              {objects.map((obj, index) => (
                <View key={index} style={styles.chip}>
                  <Text style={styles.chipText}>{obj}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FF",
  },

  scrollContainer: {
    padding: 20,
    paddingBottom: 40,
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

  cameraButton: {
    backgroundColor: "#4F46E5",
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },

  cameraButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  imageCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 4,
    alignItems: "center",
  },

  image: {
    width: "100%",
    height: 320,
    borderRadius: 20,
    resizeMode: "cover",
  },

  placeholderBox: {
    width: "100%",
    height: 280,
    borderRadius: 20,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderStyle: "dashed",
  },

  placeholderEmoji: {
    fontSize: 42,
    marginBottom: 12,
  },

  placeholderText: {
    fontSize: 16,
    color: "#64748B",
    fontWeight: "600",
  },

  loadingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 4,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#475569",
    fontWeight: "600",
  },

  resultCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 4,
  },

  resultTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 16,
  },

  emptyText: {
    fontSize: 16,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 10,
  },

  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  chip: {
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },

  chipText: {
    color: "#4338CA",
    fontSize: 15,
    fontWeight: "700",
  },
});