import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { PieChart } from "react-native-chart-kit";

export default function Analytics() {
  const [taken, setTaken] = useState(0);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const data = await AsyncStorage.getItem("medicines");
    if (data) {
      const list = JSON.parse(data);
      const takenCount = list.filter((m: any) => m.taken).length;
      setTaken(takenCount);
      setPending(list.length - takenCount);
    }
  }

  const chartData = [
    {
      name: "Taken",
      population: taken,
      color: "#27AE60",
      legendFontColor: "#000",
      legendFontSize: 14,
    },
    {
      name: "Pending",
      population: pending,
      color: "#E74C3C",
      legendFontColor: "#000",
      legendFontSize: 14,
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.header}>📊 Daily Health Analytics</Text>

      <PieChart
        data={chartData}
        width={Dimensions.get("window").width - 20}
        height={220}
        chartConfig={{
          backgroundColor: "#fff",
          color: () => "#000",
        }}
        accessor={"population"}
        backgroundColor={"transparent"}
        paddingLeft={"10"}
        absolute
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { fontSize: 22, fontWeight: "bold", marginBottom: 20 },
});