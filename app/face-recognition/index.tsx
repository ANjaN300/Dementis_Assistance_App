import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_URL = "http://10.238.196.248:5000";

export default function RegistrationScreen() {
  const router = useRouter();
  const [images, setImages] = useState<string[]>([]);
  const [form, setForm] = useState({
    name: "",
    relation: "",
    age: "",
    gender: "",
    nickname: "",
  });
  const [loading, setLoading] = useState(false);

  const pickImages = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.5,
    });

    if (!result.canceled) {
      const uris = result.assets.map((asset) => asset.uri);
      setImages([...images, ...uris]);
    }
  };

  const handleSubmit = async () => {
    if (images.length === 0 || !form.name) {
      Alert.alert("Error", "Please provide a name and at least one image.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    images.forEach((uri, index) => {
      formData.append("images[]", {
        uri,
        name: `img_${index}.jpg`,
        type: "image/jpeg",
      } as any);
    });

    Object.entries(form).forEach(([key, value]) => formData.append(key, value));

    try {
      const response = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (response.ok) {
        Alert.alert("Success", "Data saved and system updated!");
        setImages([]);
        setForm({ name: "", relation: "", age: "", gender: "", nickname: "" });
      } else {
        Alert.alert("Error", "Failed to upload.");
      }
    } catch (error) {
      Alert.alert(
        "Connection Error",
        "Check if your laptop is on and the IP is correct.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Add New Face</Text>
        <TouchableOpacity
          onPress={() => router.push("/face-recognition/camera")}
        >
          <Text style={styles.cameraIcon}>📷</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.uploadBtn} onPress={pickImages}>
        <Text style={styles.uploadBtnText}>+ Select Images</Text>
      </TouchableOpacity>

      <ScrollView horizontal style={styles.previewScroll}>
        {images.map((uri, index) => (
          <Image key={index} source={{ uri }} style={styles.previewImage} />
        ))}
      </ScrollView>

      <TextInput
        placeholder="Name"
        placeholderTextColor="#9aa4b2"
        style={styles.input}
        value={form.name}
        onChangeText={(v) => setForm({ ...form, name: v })}
      />

      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={form.relation}
          onValueChange={(v) => setForm({ ...form, relation: v })}
          style={styles.picker}
        >
          <Picker.Item label="Select Relation" value="" color="#9aa4b2" />
          <Picker.Item label="Family: Spouse" value="Family: Spouse" />
          <Picker.Item label="Family: Son" value="Family: Son" />
          <Picker.Item label="Caregiver" value="Caregiver" />
          <Picker.Item label="Family: Wife" value="Family: Wife" />
          <Picker.Item label="Family: Husband" value="Family: Husband" />
          <Picker.Item label="Family: Daughter" value="Family: Daughter" />
          <Picker.Item label="Family: Grandson" value="Family: Grandson" />
          <Picker.Item
            label="Family: Granddaughter"
            value="Family: Granddaughter"
          />
          <Picker.Item label="Family: Brother" value="Family: Brother" />
          <Picker.Item label="Family: Sister" value="Family: Sister" />
          <Picker.Item label="Family: Father" value="Family: Father" />
          <Picker.Item label="Family: Mother" value="Family: Mother" />
          <Picker.Item label="Family: Uncle" value="Family: Uncle" />
          <Picker.Item label="Family: Aunt" value="Family: Aunt" />
          <Picker.Item label="Family: Nephew" value="Family: Nephew" />
          <Picker.Item label="Family: Niece" value="Family: Niece" />

          <Picker.Item
            label="Professional Caregiver"
            value="Professional Caregiver"
          />
          <Picker.Item label="Nurse" value="Nurse" />
          <Picker.Item label="Doctor" value="Doctor" />
          <Picker.Item label="Social Worker" value="Social Worker" />
          <Picker.Item label="Physiotherapist" value="Physiotherapist" />
          <Picker.Item label="Home Health Aide" value="Home Health Aide" />

          <Picker.Item label="Friend" value="Friend" />
          <Picker.Item label="Neighbor" value="Neighbor" />
          <Picker.Item label="Legal Guardian" value="Legal Guardian" />
          <Picker.Item label="Power of Attorney" value="Power of Attorney" />
          <Picker.Item label="Volunteer" value="Volunteer" />
        </Picker>
      </View>

      <TextInput
        placeholder="Nickname"
        placeholderTextColor="#9aa4b2"
        style={styles.input}
        value={form.nickname}
        onChangeText={(v) => setForm({ ...form, nickname: v })}
      />

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitBtnText}>Upload & Save</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#071024", padding: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    marginTop: 40,
  },
  title: { fontSize: 24, fontWeight: "bold", color: "#7c3aed" },
  cameraIcon: { fontSize: 30 },
  input: {
    backgroundColor: "#0f1724",
    color: "#edf2f8",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
  },
  pickerContainer: {
    backgroundColor: "#0f1724",
    borderRadius: 8,
    marginBottom: 15,
  },
  picker: { color: "#edf2f8" },
  uploadBtn: {
    backgroundColor: "#1e293b",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 10,
  },
  uploadBtnText: { color: "#60a5fa", fontWeight: "600" },
  previewScroll: { marginBottom: 20 },
  previewImage: { width: 80, height: 80, borderRadius: 8, marginRight: 10 },
  submitBtn: {
    backgroundColor: "#4CAF50",
    padding: 15,
    borderRadius: 25,
    alignItems: "center",
  },
  submitBtnText: { color: "white", fontWeight: "bold" },
});
