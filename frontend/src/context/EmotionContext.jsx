import { createContext, useContext, useMemo, useState } from "react";

const EmotionContext = createContext(null);

function normalizeExpression(value) {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();

  if (["happy", "joy"].includes(normalized)) {
    return "happy";
  }
  if (["neutral", "none"].includes(normalized)) {
    return "neutral";
  }
  if (["thinking"].includes(normalized)) {
    return "thinking";
  }
  if (["excited", "surprised", "surprise"].includes(normalized)) {
    return "excited";
  }
  if (["sad", "depressed"].includes(normalized)) {
    return "sad";
  }
  if (["concerned", "worried", "angry"].includes(normalized)) {
    return "concerned";
  }
  if (["serious", "focused"].includes(normalized)) {
    return "serious";
  }
  if (["speaking"].includes(normalized)) {
    return "speaking";
  }
  if (["listening"].includes(normalized)) {
    return "listening";
  }

  return "neutral";
}

export function EmotionProvider({ children }) {
  const [expression, setExpression] = useState("neutral");

  const applyEmotionResult = (result) => {
    if (!result?.emotion) {
      setExpression("neutral");
      return;
    }

    setExpression(normalizeExpression(result.emotion));
  };

  const resetExpression = () => {
    setExpression("neutral");
  };

  const value = useMemo(
    () => ({
      expression,
      applyEmotionResult,
      resetExpression,
    }),
    [expression]
  );

  return <EmotionContext.Provider value={value}>{children}</EmotionContext.Provider>;
}

export function useEmotionAvatar() {
  const context = useContext(EmotionContext);

  if (!context) {
    throw new Error("useEmotionAvatar must be used within an EmotionProvider");
  }

  return context;
}
