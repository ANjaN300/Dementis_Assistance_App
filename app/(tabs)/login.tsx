// tabs/login.tsx
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }

    try {
      const res = await fetch("http://10.238.196.248:5000/login_user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password: password.trim()
        })
      });

      const data = await res.json();
      console.log("Login response:", data);

      if (data.status === "success") {
        // ✅ Save session permanently
        const sessionData = {
          userId: data.user_id,
          role: data.role,
          patientId: data.patient_id || null,
          username: data.username || "User"
        };

        await AsyncStorage.setItem("session", JSON.stringify(sessionData));

        Alert.alert("Login Successful", `Welcome, ${sessionData.username}!`);

        // Navigate after saving
        router.replace(`/?role=${data.role}`);
      } else {
        Alert.alert(
          "Login Failed",
          data.message || "Invalid credentials",
          [
            { text: "OK" },
            { text: "Register", onPress: () => router.push("/register") }
          ]
        );
      }
    } catch (error) {
      console.log("Login error:", error);
      Alert.alert("Error", "Server not reachable");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>

      <TextInput
        placeholder="Email"
        placeholderTextColor="#aaa"
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />

      <TextInput
        placeholder="Password"
        placeholderTextColor="#aaa"
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Login</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/register")}>
        <Text style={styles.link}>Don't have an account? Register</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#020617"
  },

  title: {
    fontSize: 26,
    color: "#fff",
    textAlign: "center",
    marginBottom: 25,
    fontWeight: "bold"
  },

  input: {
    backgroundColor: "#1e293b",
    color: "#fff",
    padding: 12,
    marginBottom: 15,
    borderRadius: 8
  },

  button: {
    backgroundColor: "#22c55e",
    padding: 15,
    borderRadius: 10,
    alignItems: "center"
  },

  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600"
  },

  link: {
    color: "#60a5fa",
    textAlign: "center",
    marginTop: 15
  }
});