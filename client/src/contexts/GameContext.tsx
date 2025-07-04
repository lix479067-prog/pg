import { createContext, useContext, useState, ReactNode } from "react";
import { Game } from "@shared/schema";

interface GameContextType {
  currentGame: Game | null;
  openGame: (game: Game) => void;
  closeGame: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [currentGame, setCurrentGame] = useState<Game | null>(null);

  const openGame = (game: Game) => {
    console.log("Opening game in GameContext:", game.name);
    setCurrentGame(game);
    console.log("Current game set to:", game);
  };

  const closeGame = () => {
    console.log("Closing game in GameContext");
    setCurrentGame(null);
  };

  return (
    <GameContext.Provider value={{ currentGame, openGame, closeGame }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGameState() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error("useGameState must be used within a GameProvider");
  }
  return context;
}