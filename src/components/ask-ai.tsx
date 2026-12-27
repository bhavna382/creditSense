import { createContext, useContext } from "react";

/** Opens the chat with this question typed in. The user can change it before sending. */
export const AskAiContext = createContext<(question: string) => void>(() => {});
export const useAskAi = () => useContext(AskAiContext);
