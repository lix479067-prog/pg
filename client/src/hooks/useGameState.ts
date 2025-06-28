import { useState } from "react";
import { Game } from "@shared/schema";

export function useGameState() {
  const [currentGame, setCurrentGame] = useState<Game | null>(null);

  const openGame = (game: Game) => {
    setCurrentGame(game);
  };

  const closeGame = () => {
    setCurrentGame(null);
  };

  return {
    currentGame,
    openGame,
    closeGame,
  };
}
