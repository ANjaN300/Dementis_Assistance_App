import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const API_URL = "http://10.238.196.248:5000";

export default function CameraScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("Waiting for detection...");
  const cameraRef = useRef<any>(null);

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Camera access is required.</Text>
        <TouchableOpacity onPress={requestPermission} style={styles.btn}>
          <Text style={styles.btnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const captureAndPredict = async () => {
    if (!cameraRef.current || loading) return;

    setLoading(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.4,
        skipProcessing: true,
        shutterSound: false,
      });

      const formData = new FormData();
      formData.append("image", {
        uri: photo.uri,
        name: "photo.jpg",
        type: "image/jpeg",
      } as any);

      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        body: formData,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const data = await response.json();
      console.log("SERVER RESPONSE:", data);

      if (data.status === "success") {
        setResult(
          `Name: ${data.name}\nRelation: ${data.relation}\nNickname: ${data.nickname}`,
        );
      } else {
        setResult("Server Error: " + data.message);
      }
    } catch (error) {
      console.log(error);
      setResult("Connection Error");
    }

    setLoading(false);
    if (scanning) {
      setTimeout(captureAndPredict, 2500);
    }
  };

  const toggleScanning = () => {
    if (scanning) {
      setScanning(false);
      setResult("Stopped.");
    } else {
      setScanning(true);
      setResult("Identifying...");
      captureAndPredict(); // call immediately
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => {
          setScanning(false);
          router.back();
        }}
      >
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <CameraView
        style={styles.camera}
        ref={cameraRef}
        facing="front"
        animateShutter={false}
      />

      <View style={styles.resultBox}>
        {loading && <ActivityIndicator color="#60a5fa" />}
        <Text style={styles.resultText}>{result}</Text>
      </View>

      <TouchableOpacity
        style={[
          styles.scanBtn,
          { backgroundColor: scanning ? "#ff6347" : "#4CAF50" },
        ]}
        onPress={toggleScanning}
      >
        <Text style={styles.scanBtnText}>
          {scanning ? "Stop Recognition" : "Start Recognition"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#071024",
    alignItems: "center",
    padding: 20,
  },
  errorText: { color: "white", textAlign: "center", marginBottom: 20 },
  backBtn: { alignSelf: "flex-start", marginTop: 40 },
  backText: { color: "#60a5fa", fontSize: 18 },
  camera: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 20,
  },
  resultBox: {
    backgroundColor: "#0f1724",
    padding: 20,
    width: "100%",
    borderRadius: 8,
    marginTop: 20,
    borderWidth: 1,
    borderColor: "#60a5fa",
  },
  resultText: {
    color: "#edf2f8",
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },
  scanBtn: {
    padding: 15,
    borderRadius: 25,
    width: "80%",
    alignItems: "center",
    marginTop: 30,
  },
  scanBtnText: { color: "white", fontWeight: "bold", fontSize: 18 },
  btn: { backgroundColor: "#60a5fa", padding: 15, borderRadius: 8 },
  btnText: { color: "#fff", fontWeight: "bold" },
});
