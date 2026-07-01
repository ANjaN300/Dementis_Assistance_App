import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";

export default function Login() {
  const [password, setPassword] = useState("");

  const login = () => {
    if (password === "1234") {
      router.replace("/");
    } else {
      Alert.alert("Invalid Password");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Caregiver Login</Text>

      <TextInput
        placeholder="Enter Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={styles.input}
      />

      <TouchableOpacity style={styles.button} onPress={login}>
        <Text style={{ color: "white" }}>Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  input: { borderWidth: 1, padding: 15, borderRadius: 10 },
  button: { backgroundColor: "#2E86DE", padding: 15, marginTop: 20, borderRadius: 10, alignItems: "center" },
});