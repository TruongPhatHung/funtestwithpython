import { useState } from 'react';
import Lobby from './components/Lobby';
import Game from './components/Game';
import AIGame from './components/AIGame';
import './App.css';

function App() {
  const [roomInfo, setRoomInfo] = useState(null);
  const [aiConfig, setAiConfig] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState('');

  const handleRoomJoined = (roomData, playerName) => {
    setAiConfig(null);
    setRoomInfo(roomData);
    setCurrentPlayer(playerName);
  };

  const handleStartAI = (config, playerName) => {
    setRoomInfo(null);
    setAiConfig(config);
    setCurrentPlayer(playerName);
  };

  const handleBackToLobby = () => {
    setRoomInfo(null);
    setAiConfig(null);
  };

  return (
    <div className="App">
      {roomInfo ? (
        <Game
          roomInfo={roomInfo}
          currentPlayer={currentPlayer}
          onLeaveRoom={handleBackToLobby}
        />
      ) : aiConfig ? (
        <AIGame
          config={aiConfig}
          playerName={currentPlayer}
          onLeave={handleBackToLobby}
        />
      ) : (
        <Lobby onRoomJoined={handleRoomJoined} onStartAI={handleStartAI} />
      )}
    </div>
  );
}

export default App;
