import { useState, useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useParams,
} from 'react-router-dom';
import Lobby from './components/Lobby';
import Game from './components/Game';
import AIGame from './components/AIGame';
import { roomApi } from './services/api';
import './App.css';

function RoomRoute({ initialRoom, currentPlayer, onLeave }) {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [roomData, setRoomData] = useState(initialRoom);
  const [loading, setLoading] = useState(!initialRoom);

  useEffect(() => {
    if (initialRoom && initialRoom.roomId === roomId) {
      return;
    }
    let active = true;
    roomApi
      .getRoom(roomId)
      .then((data) => {
        if (active) {
          setRoomData(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          sessionStorage.removeItem('caro_active_room');
          navigate('/', { replace: true });
        }
      });
    return () => {
      active = false;
    };
  }, [roomId, initialRoom, navigate]);

  if (loading) {
    return (
      <div className="modern-card reconnect-card">
        Đang kết nối lại phòng <strong>{roomId}</strong>...
      </div>
    );
  }

  if (!roomData) {
    return <Navigate to="/" replace />;
  }

  return (
    <Game
      roomInfo={roomData}
      currentPlayer={
        currentPlayer ||
        sessionStorage.getItem('caro_active_player') ||
        localStorage.getItem('caro_player_name') ||
        'Khách'
      }
      onLeaveRoom={onLeave}
    />
  );
}

function AppContent() {
  const navigate = useNavigate();
  const [roomInfo, setRoomInfo] = useState(() => {
    try {
      const saved = sessionStorage.getItem('caro_active_room');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [aiConfig, setAiConfig] = useState(() => {
    try {
      const saved = sessionStorage.getItem('caro_ai_config');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [currentPlayer, setCurrentPlayer] = useState(
    () =>
      sessionStorage.getItem('caro_active_player') ||
      localStorage.getItem('caro_player_name') ||
      ''
  );

  const handleRoomJoined = (roomData, playerName) => {
    setAiConfig(null);
    sessionStorage.removeItem('caro_ai_config');
    setRoomInfo(roomData);
    setCurrentPlayer(playerName);
    sessionStorage.setItem('caro_active_player', playerName);
    sessionStorage.setItem('caro_active_room', JSON.stringify(roomData));
    navigate(`/room/${roomData.roomId}`);
  };

  const handleStartAI = (config, playerName) => {
    setRoomInfo(null);
    sessionStorage.removeItem('caro_active_room');
    setAiConfig(config);
    setCurrentPlayer(playerName);
    sessionStorage.setItem('caro_active_player', playerName);
    sessionStorage.setItem('caro_ai_config', JSON.stringify(config));
    navigate('/ai');
  };

  const handleBackToLobby = () => {
    setRoomInfo(null);
    setAiConfig(null);
    sessionStorage.removeItem('caro_active_room');
    sessionStorage.removeItem('caro_ai_config');
    sessionStorage.removeItem('caro_active_player');
    navigate('/');
  };

  return (
    <div className="App">
      <Routes>
        <Route
          path="/"
          element={<Lobby onRoomJoined={handleRoomJoined} onStartAI={handleStartAI} />}
        />
        <Route
          path="/room/:roomId"
          element={
            <RoomRoute
              initialRoom={roomInfo}
              currentPlayer={currentPlayer}
              onLeave={handleBackToLobby}
            />
          }
        />
        <Route
          path="/ai"
          element={
            aiConfig ? (
              <AIGame
                config={aiConfig}
                playerName={currentPlayer || 'Người chơi'}
                onLeave={handleBackToLobby}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
