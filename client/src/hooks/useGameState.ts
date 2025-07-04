import { useState } from "react";
import { Game } from "@shared/schema";

export function useGameState() {
  const [currentGame, setCurrentGame] = useState<Game | null>(null);

  const openGame = (game: Game) => {
    console.log("Opening game in useGameState:", game.name);
    setCurrentGame(game);
    console.log("Current game set to:", game);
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
