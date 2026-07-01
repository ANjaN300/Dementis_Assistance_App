import { View, Text, Button, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";

export default function NavigationHome() {

  const navigation = useNavigation<any>();

  return (
    <View style={styles.container}>

      <Text style={styles.title}>
        Dementia Navigation App
      </Text>

      <Button
        title="Caregiver Login"
        onPress={() => navigation.navigate("caregiver")}
      />

      <View style={{height:20}} />

      <Button
        title="Patient Login"
        onPress={() => navigation.navigate("patient")}
      />

    </View>
  );
}

const styles = StyleSheet.create({

  container:{
    flex:1,
    justifyContent:"center",
    padding:30
  },

  title:{
    fontSize:24,
    fontWeight:"bold",
    textAlign:"center",
    marginBottom:40
  }

});