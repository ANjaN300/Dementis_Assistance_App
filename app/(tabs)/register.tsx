import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView
} from "react-native";
import { useRouter } from "expo-router";

export default function Register() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("patient");
  const [patientEmail, setPatientEmail] = useState("");

  const handleRegister = async () => {
    // 🔴 Validation
    if (!username || !email || !password) {
      Alert.alert("Error", "All fields are required");
      return;
    }

    if (role === "caregiver" && !patientEmail) {
      Alert.alert("Error", "Please enter patient email");
      return;
    }

    try {
      const res = await fetch("http://10.238.196.248:5000/register_user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username,
          email,
          password,
          role,
          patientEmail
        })
      });

      const data = await res.json();

      if (data.status === "success") {
        Alert.alert("Success", "Registered successfully");
        router.push("./login");
      } else {
        Alert.alert("Error", data.message || "Registration failed");
      }
    } catch (err) {
      Alert.alert("Error", "Server not reachable");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Register</Text>

      {/* Username */}
      <TextInput
        placeholder="Username"
        style={styles.input}
        placeholderTextColor="#aaa"
        value={username}
        onChangeText={setUsername}
      />

      {/* Email */}
      <TextInput
        placeholder="Email"
        style={styles.input}
        placeholderTextColor="#aaa"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />

      {/* Password */}
      <TextInput
        placeholder="Password"
        secureTextEntry
        style={styles.input}
        placeholderTextColor="#aaa"
        value={password}
        onChangeText={setPassword}
      />

      {/* Role Selection */}
      <View style={styles.roleContainer}>
        <TouchableOpacity
          style={[
            styles.roleBtn,
            role === "patient" && styles.activePatient
          ]}
          onPress={() => setRole("patient")}
        >
          <Text style={styles.roleText}>Patient</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.roleBtn,
            role === "caregiver" && styles.activeCaregiver
          ]}
          onPress={() => setRole("caregiver")}
        >
          <Text style={styles.roleText}>Caregiver</Text>
        </TouchableOpacity>
      </View>

      {/* Patient Email (only for caregiver) */}
      {role === "caregiver" && (
        <TextInput
          placeholder="Enter Patient Email"
          style={styles.input}
          placeholderTextColor="#aaa"
          value={patientEmail}
          onChangeText={setPatientEmail}
        />
      )}

      {/* Register Button */}
      <TouchableOpacity style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Register</Text>
      </TouchableOpacity>

      {/* Login Link */}
      <TouchableOpacity onPress={() => router.push("./login")}>
        <Text style={styles.link}>Already have account? Login</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#0f172a"
  },
  title: {
    fontSize: 28,
    color: "#fff",
    textAlign: "center",
    marginBottom: 25,
    fontWeight: "bold"
  },
  input: {
    backgroundColor: "#1e293b",
    color: "#fff",
    padding: 14,
    marginBottom: 14,
    borderRadius: 10
  },
  roleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20
  },
  roleBtn: {
    flex: 1,
    padding: 12,
    backgroundColor: "#334155",
    borderRadius: 10,
    alignItems: "center",
    marginHorizontal: 5
  },
  activePatient: {
    backgroundColor: "#22c55e"
  },
  activeCaregiver: {
    backgroundColor: "#f97316"
  },
  roleText: {
    color: "#fff",
    fontWeight: "bold"
  },
  button: {
    backgroundColor: "#3b82f6",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold"
  },
  link: {
    color: "#60a5fa",
    textAlign: "center",
    marginTop: 18
  }
});