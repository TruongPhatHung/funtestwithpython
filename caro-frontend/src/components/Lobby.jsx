import { useState, useEffect, useCallback } from 'react';
import {
  User,
  Key,
  Users,
  Grid,
  PlusCircle,
  LogIn,
  Trophy,
  Swords,
  BarChart3,
  Clock,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  X,
  Bot,
  RefreshCw,
  Eye,
  Shield,
  Sparkles,
  Lock,
  Zap,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { roomApi, statsApi } from '../services/api';

function Lobby({ onRoomJoined, onStartAI }) {
  const [playerName, setPlayerName] = useState(
    () => localStorage.getItem('caro_player_name') || ''
  );
  const [activeTab, setActiveTab] = useState('pvp'); // 'pvp' | 'ai'

  // PvP state
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [boardSize, setBoardSize] = useState(15);
  const [turnTimeSeconds, setTurnTimeSeconds] = useState(60);
  const [blockTwoEnds, setBlockTwoEnds] = useState(false);
  const [openRooms, setOpenRooms] = useState([]);

  // AI state
  const [aiDifficulty, setAiDifficulty] = useState('hard');
  const [aiBoardSize, setAiBoardSize] = useState(15);
  const [aiSymbol, setAiSymbol] = useState('X');
  const [aiBlockTwoEnds, setAiBlockTwoEnds] = useState(false);

  // Stats state
  const [leaderboard, setLeaderboard] = useState([]);
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'warning') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    localStorage.setItem('caro_player_name', playerName);
  }, [playerName]);

  const fetchOpenRooms = useCallback(async () => {
    try {
      const rooms = await roomApi.listRooms();
      setOpenRooms(rooms);
    } catch {
      // ignore
    }
  }, []);

  const fetchLobbyData = useCallback(async () => {
    try {
      const [lb, hist, rooms] = await Promise.all([
        statsApi.getLeaderboard(),
        statsApi.getHistory(),
        roomApi.listRooms(),
      ]);
      setLeaderboard(lb);
      setHistory(hist);
      setOpenRooms(rooms);
    } catch {
      // Backend có thể chưa chạy nếu người dùng chỉ chơi AI
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLobbyData();
    const interval = setInterval(fetchOpenRooms, 5000);
    return () => clearInterval(interval);
  }, [fetchLobbyData, fetchOpenRooms]);

  const handleCreateRoom = async () => {
    const clean = playerName.trim();
    if (!clean) return showToast('Vui lòng nhập tên của bạn!', 'warning');
    try {
      const room = await roomApi.createRoom({
        playerName: clean,
        maxPlayers,
        boardSize,
        blockTwoEnds,
        turnTimeSeconds,
        password: roomPassword.trim() || null,
      });
      onRoomJoined(room, clean);
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể kết nối máy chủ!', 'error');
    }
  };

  const handleQuickMatch = async () => {
    const clean = playerName.trim();
    if (!clean) return showToast('Vui lòng nhập tên của bạn!', 'warning');
    try {
      const room = await roomApi.quickMatch({ playerName: clean });
      onRoomJoined(room, clean);
    } catch (error) {
      showToast(error.response?.data?.message || 'Không thể tìm trận nhanh!', 'error');
    }
  };

  const handleJoinRoom = async (targetRoomId = roomId, spectator = false, pwd = joinPassword) => {
    const cleanName = playerName.trim();
    const cleanRoom = targetRoomId.trim().toUpperCase();
    if (!cleanName || !cleanRoom) {
      return showToast('Vui lòng nhập tên và mã phòng!', 'warning');
    }
    try {
      const room = await roomApi.joinRoom({
        roomId: cleanRoom,
        playerName: cleanName,
        spectator,
        password: pwd || null,
      });
      onRoomJoined(room, cleanName);
    } catch (error) {
      showToast(
        error.response?.data?.message || 'Không tìm thấy phòng hoặc phòng đã đầy!',
        'error'
      );
    }
  };

  const handleStartAiGame = () => {
    const cleanName = playerName.trim() || 'Người chơi';
    onStartAI(
      {
        difficulty: aiDifficulty,
        boardSize: aiBoardSize,
        playerSymbol: aiSymbol,
        blockTwoEnds: aiBlockTwoEnds,
      },
      cleanName
    );
  };

  const chartData = leaderboard.slice(0, 5).map((p) => ({
    name: p.playerName,
    Thắng: p.wins || 0,
    Hòa: p.draws || 0,
    Thua: p.losses || 0,
  }));

  const calcWinRate = (p) => {
    const total = (p.wins || 0) + (p.draws || 0) + (p.losses || 0);
    if (total === 0) return '0%';
    return `${Math.round(((p.wins || 0) / total) * 100)}%`;
  };

  return (
    <div className="lobby-page">
      {toast && (
        <div className="toast-container">
          <div className={`toast-card ${toast.type}`}>
            <div className="toast-icon">
              {toast.type === 'error' && <AlertCircle size={18} />}
              {toast.type === 'warning' && <AlertTriangle size={18} />}
              {toast.type === 'success' && <CheckCircle2 size={18} />}
            </div>
            <span>{toast.message}</span>
            <button className="toast-close" onClick={() => setToast(null)}>
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <header className="hero-banner">
        <div className="hero-badge">
          <Sparkles size={14} /> REALTIME MULTIPLAYER &amp; MINIMAX AI
        </div>
        <h1 className="hero-title">CARO ARENA</h1>
        <p className="hero-subtitle">
          Đấu trí trực tuyến thời gian thực qua WebSocket hoặc thử thách bản thân với Bot AI
        </p>
      </header>

      <div className="lobby-wrapper">
        {/* CỘT TRÁI: TẠO / VÀO PHÒNG & ĐẤU AI */}
        <div className="lobby-main modern-card">
          <div className="input-group">
            <User size={18} className="input-icon" />
            <input
              type="text"
              placeholder="Nhập tên hiển thị của bạn..."
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={24}
            />
          </div>

          <div className="mode-tabs">
            <button
              type="button"
              className={`mode-tab ${activeTab === 'pvp' ? 'active' : ''}`}
              onClick={() => setActiveTab('pvp')}
            >
              <Swords size={17} /> Chơi Online (PvP)
            </button>
            <button
              type="button"
              className={`mode-tab ${activeTab === 'ai' ? 'active' : ''}`}
              onClick={() => setActiveTab('ai')}
            >
              <Bot size={17} /> Đấu với AI (PvE)
            </button>
          </div>

          {activeTab === 'pvp' ? (
            <div className="tab-panel">
              <button onClick={handleQuickMatch} className="action-btn quick-btn">
                <Zap size={18} /> Tìm Trận Nhanh (2P)
              </button>

              <div className="divider">
                <span>HOẶC TẠO PHÒNG TÙY CHỈNH</span>
              </div>

              <div className="room-settings">
                <div className="select-wrapper">
                  <Users size={15} className="select-icon" />
                  <select
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  >
                    <option value={2}>2 Người chơi</option>
                    <option value={3}>3 Người (X-O-Y)</option>
                  </select>
                </div>

                <div className="select-wrapper">
                  <Grid size={15} className="select-icon" />
                  <select
                    value={boardSize}
                    onChange={(e) => setBoardSize(Number(e.target.value))}
                  >
                    <option value={15}>Bàn 15x15</option>
                    <option value={20}>Bàn 20x20</option>
                    <option value={25}>Bàn 25x25</option>
                  </select>
                </div>
              </div>

              <div className="room-settings">
                <div className="select-wrapper">
                  <Clock size={15} className="select-icon" />
                  <select
                    value={turnTimeSeconds}
                    onChange={(e) => setTurnTimeSeconds(Number(e.target.value))}
                  >
                    <option value={30}>30 giây / lượt</option>
                    <option value={60}>60 giây / lượt</option>
                    <option value={90}>90 giây / lượt</option>
                    <option value={120}>120 giây / lượt</option>
                  </select>
                </div>

                <label className="rule-toggle">
                  <input
                    type="checkbox"
                    checked={blockTwoEnds}
                    onChange={(e) => setBlockTwoEnds(e.target.checked)}
                  />
                  <Shield size={15} />
                  <span>Chặn 2 đầu</span>
                </label>
              </div>

              <div className="input-group">
                <Lock size={17} className="input-icon" />
                <input
                  type="password"
                  placeholder="Mật khẩu phòng (bỏ trống nếu công khai)"
                  value={roomPassword}
                  onChange={(e) => setRoomPassword(e.target.value)}
                  maxLength={20}
                />
              </div>

              <button onClick={handleCreateRoom} className="action-btn create-btn">
                <PlusCircle size={18} /> Tạo Phòng Mới
              </button>

              <div className="divider">
                <span>HOẶC VÀO BẰNG MÃ</span>
              </div>

              <div className="join-group">
                <div className="input-group flex-1">
                  <Key size={17} className="input-icon" />
                  <input
                    type="text"
                    placeholder="Mã phòng (VD: AB12CD)"
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                  />
                </div>
                <button
                  onClick={() => handleJoinRoom(roomId, false, joinPassword)}
                  className="action-btn join-btn"
                >
                  <LogIn size={17} /> Vào
                </button>
              </div>
              <div className="input-group">
                <Lock size={17} className="input-icon" />
                <input
                  type="password"
                  placeholder="Mật khẩu (nếu phòng có khóa)"
                  value={joinPassword}
                  onChange={(e) => setJoinPassword(e.target.value)}
                  maxLength={20}
                />
              </div>

              {/* DANH SÁCH PHÒNG ĐANG MỞ */}
              <div className="open-rooms-box">
                <div className="open-rooms-header">
                  <span>Phòng đang hoạt động ({openRooms.length})</span>
                  <button
                    type="button"
                    className="icon-refresh-btn"
                    onClick={fetchOpenRooms}
                    title="Làm mới danh sách"
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
                {openRooms.length === 0 ? (
                  <div className="empty-rooms">Chưa có phòng nào. Hãy tạo phòng mới!</div>
                ) : (
                  <div className="open-rooms-list">
                    {openRooms.map((r) => (
                      <div key={r.roomId} className="open-room-item">
                        <div>
                          <div className="open-room-id">
                            {r.hasPassword && <Lock size={13} className="text-draw" style={{ marginRight: 4 }} />}
                            <strong>{r.roomId}</strong> • {r.host}
                          </div>
                          <div className="open-room-meta">
                            {r.activePlayers}/{r.maxPlayers} người • {r.boardSize}x{r.boardSize}
                          </div>
                        </div>
                        <div className="open-room-actions">
                          {r.status === 'WAITING' ? (
                            <button
                              type="button"
                              className="mini-btn join-mini"
                              onClick={() => {
                                if (r.hasPassword) {
                                  const pwd = window.prompt(`Nhập mật khẩu phòng ${r.roomId}:`);
                                  if (pwd !== null) handleJoinRoom(r.roomId, false, pwd);
                                } else {
                                  handleJoinRoom(r.roomId, false, '');
                                }
                              }}
                            >
                              Vào
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="mini-btn watch-mini"
                              onClick={() => handleJoinRoom(r.roomId, true)}
                              title="Vào xem trận đấu"
                            >
                              <Eye size={13} /> Xem
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="tab-panel">
              <div className="ai-field">
                <label className="field-label">Độ khó AI</label>
                <div className="pill-group">
                  {[
                    { id: 'easy', label: 'Dễ' },
                    { id: 'medium', label: 'Trung bình' },
                    { id: 'hard', label: 'Khó (Minimax)' },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      className={`pill-btn ${aiDifficulty === lvl.id ? 'active' : ''}`}
                      onClick={() => setAiDifficulty(lvl.id)}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="room-settings">
                <div className="select-wrapper">
                  <Grid size={15} className="select-icon" />
                  <select
                    value={aiBoardSize}
                    onChange={(e) => setAiBoardSize(Number(e.target.value))}
                  >
                    <option value={15}>Bàn 15x15</option>
                    <option value={20}>Bàn 20x20</option>
                    <option value={25}>Bàn 25x25</option>
                  </select>
                </div>

                <div className="select-wrapper">
                  <Swords size={15} className="select-icon" />
                  <select value={aiSymbol} onChange={(e) => setAiSymbol(e.target.value)}>
                    <option value="X">Đi trước (Quân X)</option>
                    <option value="O">Đi sau (Quân O)</option>
                  </select>
                </div>
              </div>

              <label className="rule-toggle full-width">
                <input
                  type="checkbox"
                  checked={aiBlockTwoEnds}
                  onChange={(e) => setAiBlockTwoEnds(e.target.checked)}
                />
                <Shield size={15} />
                <span>Áp dụng luật chặn 2 đầu (Caro VN)</span>
              </label>

              <button onClick={handleStartAiGame} className="action-btn ai-start-btn">
                <Bot size={18} /> Bắt Đầu Đấu Với AI
              </button>
            </div>
          )}
        </div>

        {/* CỘT PHẢI: THỐNG KÊ, BẢNG XẾP HẠNG & LỊCH SỬ */}
        <div className="lobby-stats">
          <div className="stats-section modern-card">
            <h3>
              <BarChart3 size={20} className="text-win" /> Thống Kê Top 5 Cao Thủ
            </h3>
            <div className="chart-container" style={{ width: '100%', height: 220, marginTop: '10px' }}>
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '10px',
                      color: '#fff',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="Thắng" fill="#2ed573" radius={[4, 4, 0, 0]} barSize={20} />
                  <Bar dataKey="Hòa" fill="#ffa502" radius={[4, 4, 0, 0]} barSize={20} />
                  <Bar dataKey="Thua" fill="#ff4757" radius={[4, 4, 0, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="stats-row">
            <div className="stats-section modern-card half-width">
              <h3>
                <Trophy size={20} className="text-win" /> Bảng Xếp Hạng Elo
              </h3>
              <div className="table-scroll">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Top</th>
                      <th>Người chơi</th>
                      <th>Elo</th>
                      <th>Tỉ lệ</th>
                      <th>W/D/L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-muted">
                          Chưa có dữ liệu xếp hạng
                        </td>
                      </tr>
                    ) : (
                      leaderboard.slice(0, 8).map((player, index) => (
                        <tr key={player.playerName}>
                          <td>
                            <span className={`rank-badge rank-${index + 1}`}>#{index + 1}</span>
                          </td>
                          <td className="fw-bold">{player.playerName}</td>
                          <td className="elo-cell">{player.elo ?? 1000}</td>
                          <td>{calcWinRate(player)}</td>
                          <td>
                            <span className="text-win">{player.wins || 0}</span>/
                            <span className="text-draw">{player.draws || 0}</span>/
                            <span className="text-lose">{player.losses || 0}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="stats-section modern-card half-width">
              <h3>
                <Clock size={20} className="text-primary" /> Lịch Sử Trận Đấu
              </h3>
              <div className="table-scroll">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Chế độ</th>
                      <th>Cặp đấu</th>
                      <th>Kết quả</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="text-muted">
                          Chưa có trận đấu nào
                        </td>
                      </tr>
                    ) : (
                      history.slice(0, 8).map((match) => (
                        <tr key={match.id}>
                          <td>
                            <span className="mode-pill">{match.mode || '2P'}</span>
                          </td>
                          <td>
                            {match.playerX} vs {match.playerO}
                            {match.playerY ? ` vs ${match.playerY}` : ''}
                          </td>
                          <td>
                            <span
                              className={
                                match.winner === 'CANCELLED'
                                  ? 'text-lose'
                                  : match.winner === 'DRAW'
                                  ? 'text-draw'
                                  : 'text-win'
                              }
                            >
                              {match.winner === 'CANCELLED'
                                ? 'Hủy'
                                : match.winner === 'DRAW'
                                ? 'Hòa'
                                : match.winner}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Lobby;
