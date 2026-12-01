# Caro Arena — Online Multiplayer & Minimax AI

Ứng dụng web chơi **Cờ Caro (Gomoku / Caro Việt Nam)** thời gian thực hỗ trợ **đấu Online nhiều người chơi (PvP)** qua WebSocket STOMP và **đấu với máy tính (PvE)** sử dụng thuật toán **Minimax + Alpha-Beta Pruning + Transposition Table**.

---

## Tính năng nổi bật

### 1. Chế độ Online Multiplayer (PvP)
- **Tìm trận nhanh (Quick Match)** & **Tạo / Tham gia phòng** với mã phòng 6 ký tự, hỗ trợ **mật khẩu bảo vệ phòng** và danh sách phòng công khai tự động cập nhật.
- **Chế độ 2 người (`X` vs `O`) & 3 người (`X` - `O` - `Y`)** trên cùng bàn cờ.
- **Tùy chỉnh bàn cờ & luật chơi**:
  - Kích thước: `15×15`, `20×20`, `25×25`.
  - Thời gian mỗi lượt: `30s`, `60s`, `90s`, `120s` (đồng hồ đếm ngược chuẩn xác phía **Server** bằng `ScheduledExecutorService`).
  - Luật **Chặn 2 đầu** (Caro Việt Nam) hoặc **5 quân tự do**.
- **Tương tác trong trận đấu**:
  - **Chat trực tiếp** trong phòng đấu kèm các câu chat nhanh và thông báo hệ thống.
  - **Xin đi lại (Undo)**, **Cầu hòa**, **Xin thua**, và **Yêu cầu chơi lại (Rematch)** có xác nhận hai phía.
  - **Chế độ Khán giả (Spectator)** vào xem trận đấu đang diễn ra.
  - **Xem lại trận đấu (Replay)** từng nước đi ngay sau khi kết thúc trận.
  - Tự động xử lý mất kết nối / rời phòng và dọn dẹp phòng treo trên server.

### 2. Chế độ Đấu với AI (PvE)
- **3 mức độ khó**:
  - **Dễ**: Đánh ngẫu nhiên trong vùng lân cận các quân cờ.
  - **Trung bình**: Đánh giá heuristic tấn công / phòng thủ (biết chặn 3, chặn 4 và chớp thời cơ thắng).
  - **Khó**: Thuật toán **Minimax + Alpha-Beta Pruning + Transposition Table**, nhận diện thế cờ đôi (**Fork**: `4-3`, `đôi 3 mở`, `4 mở`) với ngân sách thời gian 320ms.
- Chọn đi trước (`X`) hoặc đi sau (`O`), hỗ trợ **Gợi ý nước đi (Hint)**, **Đi lại (Undo)**, **Xem lại (Replay)**, đồng hồ trận đấu và lưu lịch sử đấu AI.

### 3. Hệ thống Elo, Thống kê & Giao diện chuyên nghiệp
- **Tính điểm Elo chuẩn (`K = 32`)**: Tự động tính xác suất thắng kỳ vọng theo chênh lệch Elo (hỗ trợ cả 2P & 3P) và phân hạng danh hiệu (`Grandmaster`, `Master`, `Diamond`, `Challenger`).
- **Dashboard phân tích**:
  - **KPI Summary Strip**: Tổng trận đấu, Cao thủ xếp hạng, Elo đỉnh cao, Tỉ lệ thắng trung bình.
  - **Biểu đồ Recharts 2 chế độ**: Phân tích *Thắng / Hòa / Thua* (BarChart gradient) và *Tỉ lệ thắng (%)* (AreaChart).
  - **Bảng xếp hạng Elo** với thanh tiến trình tỉ lệ thắng và **Lịch sử trận đấu** (chế độ, số nước đi, thời lượng).
- **UI/UX Neo-Arena**:
  - Quân cờ `X`, `O`, `Y` vẽ bằng **SVG hình học**, điểm sao (Hoshi/Tengen) và hệ tọa độ `A–O` / `1–15`.
  - CSS tách riêng theo từng component (`Lobby.css`, `Board.css`, `ChatBox.css`, `GameArena.css`), 100% icon web `lucide-react`, âm thanh Web Audio API có nút bật/tắt tiếng, hỗ trợ giữ phiên khi tải lại trang (`react-router-dom` + `sessionStorage`).

---

## Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| **Frontend** | React 19, React Router DOM 7, Vite, Axios, `@stomp/stompjs`, `sockjs-client`, `lucide-react`, `recharts`, `react-confetti` |
| **Backend** | Java 21, Spring Boot 4.1, Spring Web, Spring WebSocket (STOMP/SockJS), Spring Data JPA, Spring Scheduling, Lombok |
| **Database** | PostgreSQL |
| **AI Engine** | Minimax + Alpha-Beta Pruning + Transposition Table + Fork Pattern Evaluation |

---

## Cấu trúc thư mục

```text
online-caro/
├── caro-backend/                  # Spring Boot Server (REST API + WebSocket)
│   └── src/
│       ├── main/java/com/carogame/backend/
│       │   ├── config/            # Cấu hình WebSocket STOMP
│       │   ├── controller/        # GameController, RoomController, StatsController
│       │   ├── dto/               # CreateRoomRequest, MoveMessage, ChatMessage, PlayerActionMessage...
│       │   ├── entity/            # Player, MatchHistory (JPA)
│       │   ├── model/             # Room
│       │   ├── repository/        # PlayerRepository, MatchHistoryRepository
│       │   ├── service/           # GameLogicService, RoomService, RoomTimerService, GameHistoryService
│       │   └── websocket/         # WebSocketEventListener
│       └── test/java/...          # Unit Tests (GameLogicServiceTest, RoomServiceTest)
└── caro-frontend/                 # React + Vite Client
    └── src/
        ├── ai/                    # caroAI.js (Minimax + Alpha-Beta + Transposition)
        ├── components/            # Lobby (+Lobby.css), Game, AIGame (+GameArena.css), Board (+Board.css), ChatBox (+ChatBox.css)
        ├── services/              # api.js (Axios)
        ├── utils/                 # sound.js (Web Audio API)
        ├── App.jsx                # Routing (/ , /room/:roomId , /ai)
        └── config.js              # Cấu hình URL Backend / WebSocket
```

---

## Hướng dẫn cài đặt và chạy dự án

### Yêu cầu môi trường
- **Java 21+**
- **Node.js 18+** & **npm**
- **PostgreSQL** (tạo database tên `caro_db`)

### 1. Chạy Backend
```bash
cd caro-backend
```
Cấu hình kết nối PostgreSQL trong `src/main/resources/application.properties` (hoặc đặt biến môi trường `DB_URL`, `DB_USER`, `DB_PASSWORD`):
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/caro_db
spring.datasource.username=postgres
spring.datasource.password=12345
```
Khởi chạy server:
```bash
./mvnw spring-boot:run
```
*(Trên Windows dùng `.\mvnw.cmd spring-boot:run`)* — Server chạy tại `http://localhost:8080`.

### 2. Chạy Frontend
```bash
cd caro-frontend
npm install
npm run dev
```
Truy cập ứng dụng tại `http://localhost:5173`.

### 3. Chạy kiểm thử (Tests & Lint)
```bash
# Backend unit tests
cd caro-backend
.\mvnw.cmd test "-Dtest=GameLogicServiceTest,RoomServiceTest"

# Frontend lint & production build
cd caro-frontend
npm run lint
npm run build
```

---

## Giấy phép
Dự án được phát hành theo giấy phép **GNU General Public License v3.0** — xem chi tiết tại file [LICENSE](LICENSE).
