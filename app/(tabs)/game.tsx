import * as Speech from "expo-speech";
import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  StatusBar,
} from "react-native";

type Screen =
  | "memory"
  | "color"
  | "sequence"
  | "category"
  | "location"
  | "routine"
  | "done";

const gameOrder: Screen[] = [
  "memory",
  "color",
  "sequence",
  "category",
  "location",
  "routine",
  "done",
];

export default function GameScreen() {
  const [screen, setScreen] = useState<Screen>("memory");

  const speak = (text: string) => {
    Speech.stop();
    Speech.speak(text, { language: "en-US" });
  };

  useEffect(() => {
    speak("Hello. Welcome to your brain exercise session.");
  }, []);

  useEffect(() => {
    if (screen === "done") {
      speak("All exercises are complete. Have a great day.");
    }
  }, [screen]);

  const currentIndex = gameOrder.indexOf(screen);
  const progress = screen === "done" ? 6 : currentIndex + 1;

  const Wrapper = ({ children, title }: any) => (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F8FF" />
      <View style={styles.screenContainer}>
        <View style={styles.headerCard}>
          <Text style={styles.headerEmoji}>🧠</Text>
          <Text style={styles.mainTitle}>Brain Exercise</Text>
          <Text style={styles.subTitle}>Exercise {progress} of 6</Text>

          {screen !== "done" && (
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${(progress / 6) * 100}%` }]} />
            </View>
          )}
        </View>

        <View style={styles.gameCard}>
          <Text style={styles.gameTitle}>{title}</Text>
          {children}
        </View>
      </View>
    </SafeAreaView>
  );

  if (screen === "memory")
    return (
      <Wrapper title="Memory Match">
        <MemoryGame next={() => setScreen("color")} speak={speak} />
      </Wrapper>
    );

  if (screen === "color")
    return (
      <Wrapper title="Color Thinking">
        <ColorGame next={() => setScreen("sequence")} speak={speak} />
      </Wrapper>
    );

  if (screen === "sequence")
    return (
      <Wrapper title="Sequence Recall">
        <SequenceGame next={() => setScreen("category")} speak={speak} />
      </Wrapper>
    );

  if (screen === "category")
    return (
      <Wrapper title="Category Challenge">
        <CategoryGame next={() => setScreen("location")} speak={speak} />
      </Wrapper>
    );

  if (screen === "location")
    return (
      <Wrapper title="Object Location">
        <LocationGame next={() => setScreen("routine")} speak={speak} />
      </Wrapper>
    );

  if (screen === "routine")
    return (
      <Wrapper title="Daily Routine">
        <RoutineGame next={() => setScreen("done")} speak={speak} />
      </Wrapper>
    );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.screenContainer}>
        <View style={styles.completeCard}>
          <Text style={styles.completeEmoji}>🎉</Text>
          <Text style={styles.completeTitle}>Session Complete</Text>
          <Text style={styles.completeText}>Have a great day!</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

/* MEMORY GAME */
function MemoryGame({ next, speak }: any) {
  const emojis = ["🍎", "🍌", "🍇", "🍊"];
  const [cards, setCards] = useState<string[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);

  useEffect(() => {
    const shuffled = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    speak("First game. Match the same pictures.");
  }, []);

  const choose = (i: number) => {
    if (selected.length === 2 || selected.includes(i)) return;

    const nextSel = [...selected, i];
    setSelected(nextSel);

    if (nextSel.length === 2) {
      if (cards[nextSel[0]] === cards[nextSel[1]]) {
        const newMatched = [...matched, ...nextSel];
        setMatched(newMatched);

        if (newMatched.length === cards.length) {
          speak("Good job. Next exercise.");
          setTimeout(() => next(), 2000);
        }
      } else {
        speak("Try again.");
      }

      setTimeout(() => setSelected([]), 1000);
    }
  };

  return (
    <View style={styles.center}>
      <Text style={styles.instruction}>Tap and match the same emojis</Text>
      <View style={styles.grid}>
        {cards.map((c, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.card, { backgroundColor: "#FF8FA3" }]}
            onPress={() => choose(i)}
          >
            <Text style={styles.cardText}>
              {selected.includes(i) || matched.includes(i) ? c : "❓"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

/* COLOR GAME */
function ColorGame({ next, speak }: any) {
  const colors = ["red", "blue", "green", "yellow"];
  const [word, setWord] = useState("");
  const [textColor, setTextColor] = useState("");

  useEffect(() => {
    let w = colors[Math.floor(Math.random() * colors.length)];
    let c = colors[Math.floor(Math.random() * colors.length)];

    while (w === c) {
      c = colors[Math.floor(Math.random() * colors.length)];
    }

    setWord(w);
    setTextColor(c);
    speak("Tap the color of the word");
  }, []);

  const choose = (c: string) => {
    if (c === textColor) {
      speak("Good job.");
      setTimeout(() => next(), 2000);
    } else {
      speak("Try again.");
    }
  };

  return (
    <View style={styles.center}>
      <Text style={styles.instruction}>Choose the actual text color</Text>
      <Text style={[styles.bigWord, { color: textColor }]}>{word.toUpperCase()}</Text>

      <View style={styles.grid}>
        {colors.map((c, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.card, { backgroundColor: c }]}
            onPress={() => choose(c)}
          />
        ))}
      </View>
    </View>
  );
}

/* SEQUENCE GAME */
function SequenceGame({ next, speak }: any) {
  const emojis = ["🍎", "🍌", "🍇", "🍊", "🍓"];
  const [sequence, setSequence] = useState<string[]>([]);
  const [show, setShow] = useState(true);
  const [user, setUser] = useState<string[]>([]);

  const generate = () => {
    const seq = [
      emojis[Math.floor(Math.random() * emojis.length)],
      emojis[Math.floor(Math.random() * emojis.length)],
      emojis[Math.floor(Math.random() * emojis.length)],
    ];

    setSequence(seq);
    setUser([]);
    setShow(true);

    speak("Watch the sequence");

    setTimeout(() => {
      setShow(false);
      speak("Repeat the sequence");
    }, 3000);
  };

  useEffect(() => generate(), []);

  const choose = (e: string) => {
    if (show) return;

    const nextUser = [...user, e];
    setUser(nextUser);

    if (sequence[nextUser.length - 1] !== e) {
      speak("Watch again");
      setTimeout(generate, 2000);
      return;
    }

    if (nextUser.length === sequence.length) {
      speak("Good job.");
      setTimeout(() => next(), 2000);
    }
  };

  return (
    <View style={styles.center}>
      <Text style={styles.instruction}>Remember and repeat the emoji order</Text>

      <View style={styles.sequenceRow}>
        {show
          ? sequence.map((e, i) => (
              <Text key={i} style={styles.sequenceEmoji}>
                {e}
              </Text>
            ))
          : sequence.map((_, i) => (
              <Text key={i} style={styles.sequenceEmoji}>
                ❓
              </Text>
            ))}
      </View>

      <View style={styles.grid}>
        {emojis.map((e, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.card, { backgroundColor: "#7DB8FF" }]}
            onPress={() => choose(e)}
          >
            <Text style={styles.cardText}>{e}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

/* CATEGORY GAME */
function CategoryGame({ next, speak }: any) {
  const sets = [
    { category: "fruits", items: ["🍎", "🍌", "🍇", "🚗", "🍓"], correct: ["🍎", "🍌", "🍇", "🍓"] },
    { category: "animals", items: ["🐶", "🐱", "🐰", "🍔", "🐻"], correct: ["🐶", "🐱", "🐰", "🐻"] },
    { category: "vehicles", items: ["🚗", "🚌", "🚑", "🍎", "✈️"], correct: ["🚗", "🚌", "🚑", "✈️"] },
  ];

  const [set, setSet] = useState<any>(sets[0]);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    const s = sets[Math.floor(Math.random() * sets.length)];
    setSet(s);
    speak("Select all " + s.category);
  }, []);

  const toggle = (e: string) => {
    if (selected.includes(e)) {
      setSelected(selected.filter((x) => x !== e));
    } else {
      setSelected([...selected, e]);
    }
  };

  const check = () => {
    const correct = [...set.correct].sort().join(",");
    const user = [...selected].sort().join(",");

    if (correct === user) {
      speak("Good job.");
      setTimeout(() => next(), 2000);
    } else {
      speak("Try again.");
      setSelected([]);
    }
  };

  return (
    <View style={styles.center}>
      <Text style={styles.instruction}>Select all {set.category}</Text>

      <View style={styles.grid}>
        {set.items.map((e: any, i: number) => (
          <TouchableOpacity
            key={i}
            style={[
              styles.card,
              { backgroundColor: selected.includes(e) ? "#55E6B0" : "#B3F3D9" },
            ]}
            onPress={() => toggle(e)}
          >
            <Text style={styles.cardText}>{e}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.checkButton} onPress={check}>
        <Text style={styles.checkButtonText}>Check Answer</Text>
      </TouchableOpacity>
    </View>
  );
}

/* LOCATION GAME */
function LocationGame({ next, speak }: any) {
  const cells = [0, 1, 2, 3];
  const [target, setTarget] = useState(0);
  const [show, setShow] = useState(true);

  useEffect(() => {
    const t = Math.floor(Math.random() * 4);
    setTarget(t);

    speak("Remember where the star appears");

    setTimeout(() => {
      setShow(false);
      speak("Where was the star?");
    }, 3000);
  }, []);

  const choose = (i: number) => {
    if (show) return;

    if (i === target) {
      speak("Good job.");
      setTimeout(() => next(), 2000);
    } else {
      speak("Try again.");
    }
  };

  return (
    <View style={styles.center}>
      <Text style={styles.instruction}>Remember the star location</Text>

      <View style={styles.grid}>
        {cells.map((c, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.card, { backgroundColor: "#8DE5C0" }]}
            onPress={() => choose(i)}
          >
            <Text style={styles.cardText}>{show && i === target ? "⭐" : "❓"}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

/* ROUTINE GAME */
function RoutineGame({ next, speak }: any) {
  const routine = [
    { emoji: "🌅", step: "wake" },
    { emoji: "🪥", step: "brush" },
    { emoji: "🍳", step: "breakfast" },
    { emoji: "🚶", step: "walk" },
  ];

  const shuffled = useMemo(() => [...routine].sort(() => Math.random() - 0.5), []);
  const [expected, setExpected] = useState(0);

  useEffect(() => {
    speak("Tap the activities in order");
  }, []);

  const choose = (step: string) => {
    if (step === routine[expected].step) {
      if (expected === routine.length - 1) {
        speak("Excellent work");
        setTimeout(() => next(), 2000);
      } else {
        setExpected(expected + 1);
      }
    } else {
      speak("Try again from beginning");
      setExpected(0);
    }
  };

  return (
    <View style={styles.center}>
      <Text style={styles.instruction}>Tap the daily routine in the correct order</Text>

      <View style={styles.grid}>
        {shuffled.map((i, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.card, { backgroundColor: "#FFD98E" }]}
            onPress={() => choose(i.step)}
          >
            <Text style={styles.cardText}>{i.emoji}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F8FF",
  },

  screenContainer: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
  },

  headerCard: {
    backgroundColor: "#E9EEFF",
    borderRadius: 24,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },

  headerEmoji: {
    fontSize: 38,
    marginBottom: 8,
  },

  mainTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1E293B",
  },

  subTitle: {
    fontSize: 15,
    color: "#64748B",
    marginTop: 6,
    marginBottom: 12,
  },

  progressBarBg: {
    width: "100%",
    height: 10,
    backgroundColor: "#DCE7FF",
    borderRadius: 99,
    overflow: "hidden",
  },

  progressBarFill: {
    height: "100%",
    backgroundColor: "#4F46E5",
    borderRadius: 99,
  },

  gameCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 5,
  },

  gameTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 12,
  },

  instruction: {
    fontSize: 16,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 18,
    lineHeight: 22,
  },

  center: {
    alignItems: "center",
    width: "100%",
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: 280,
    justifyContent: "center",
  },

  card: {
    width: 78,
    height: 78,
    margin: 8,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },

  cardText: {
    fontSize: 30,
    color: "white",
    fontWeight: "700",
  },

  bigWord: {
    fontSize: 42,
    fontWeight: "900",
    marginBottom: 24,
  },

  sequenceRow: {
    flexDirection: "row",
    marginBottom: 24,
  },

  sequenceEmoji: {
    fontSize: 42,
    marginHorizontal: 8,
  },

  checkButton: {
    marginTop: 22,
    backgroundColor: "#4F46E5",
    paddingVertical: 14,
    paddingHorizontal: 26,
    borderRadius: 16,
  },

  checkButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "800",
  },

  completeCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 36,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 5,
  },

  completeEmoji: {
    fontSize: 56,
    marginBottom: 14,
  },

  completeTitle: {
    fontSize: 30,
    fontWeight: "900",
    color: "#1E293B",
    marginBottom: 10,
  },

  completeText: {
    fontSize: 18,
    color: "#64748B",
  },
});