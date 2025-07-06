import { createContext, ReactNode, useContext, useState } from "react";

// Simplified context for external game integration
interface GameContextType {
  currentGameId: string | null;
  openGame: (gameId: string) => void;
  closeGame: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [currentGameId, setCurrentGameId] = useState<string | null>(null);

  const openGame = (gameId: string) => {
    console.log("Opening external game:", gameId);
    setCurrentGameId(gameId);
    // Future: This will trigger iframe loading or redirect to external game
  };

  const closeGame = () => {
    console.log("Closing game");
    setCurrentGameId(null);
  };

  return (
    <GameContext.Provider value={{ currentGameId, openGame, closeGame }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGameState() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGameState must be used within a GameProvider");
  }
  return context;
}