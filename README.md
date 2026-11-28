# 🎮 Caro Arena — Online Multiplayer & Minimax AI

Ứng dụng web chơi **Cờ Caro (Gomoku / Caro Việt Nam)** thời gian thực hỗ trợ **đấu Online nhiều người chơi (PvP)** qua WebSocket STOMP và **đấu với máy tính (PvE)** sử dụng thuật toán **Minimax + Alpha-Beta Pruning**.

---

## ✨ Tính năng nổi bật

### 1. Chế độ Online Multiplayer (PvP)
- **Tạo & Tham gia phòng**: Sinh mã phòng ngẫu nhiên 6 ký tự, danh sách phòng đang hoạt động cập nhật tự động, hỗ trợ sao chép mã phòng nhanh.
- **Chế độ 2 người (`X` vs `O`) & 3 người (`X` - `O` - `Y`)** trên cùng bàn cờ.
- **Tùy chỉnh bàn cờ & luật chơi**:
  - Kích thước: `15×15`, `20×20`, `25×25`.
  - Thời gian mỗi lượt: `30s`, `60s`, `90s`, `120s` (đồng bộ đếm ngược & xử lý hết giờ).
  - Luật **Chặn 2 đầu** (Caro Việt Nam) hoặc **5 quân tự do**.
- **Tương tác trong trận đấu**:
  - **Chat trực tiếp** trong phòng đấu kèm Quick Emoji & thông báo hệ thống.
  - **Yêu cầu chơi lại (Rematch)** có xác nhận đồng ý / từ chối từ đối thủ.
  - **Cầu hòa**, **Xin thua**, và chế độ **Khán giả (Spectator)** vào xem trận đấu đang diễn ra.
  - Tự động xử lý mất kết nối / rời phòng và dọn dẹp tài nguyên trên server.

### 2. Chế độ Đấu với AI (PvE)
- **3 mức độ khó**:
  - **Dễ**: Đánh ngẫu nhiên trong vùng lân cận các quân cờ.
  - **Trung bình**: Đánh giá heuristic tấn công / phòng thủ (biết chặn 3, chặn 4 và chớp thời cơ thắng).
  - **Khó**: Thuật toán **Minimax kết hợp cắt tỉa Alpha-Beta (Alpha-Beta Pruning)**.
- Chọn đi trước (`X`) hoặc đi sau (`O`), hỗ trợ **Đi lại (Undo)**, đồng hồ trận đấu và lưu lịch sử đấu AI.

### 3. Thống kê, Xếp hạng & Trải nghiệm UI/UX
- **Bảng xếp hạng Elo**: Tính điểm Elo, tỉ lệ thắng (`Win Rate %`), số trận Thắng / Hòa / Thua (`W/D/L`).
- **Biểu đồ trực quan** bằng `Recharts` và bảng **Lịch sử trận đấu** gần nhất.
- **Hiệu ứng Neon Cyber-Arena**: Đánh dấu nước đi vừa đánh, xem trước quân cờ khi rê chuột, pháo hoa chiến thắng (`react-confetti`) và âm thanh Web Audio API (có nút bật/tắt tiếng).

---

## 🛠️ Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| **Frontend** | React 19, Vite, Axios, `@stomp/stompjs`, `sockjs-client`, `lucide-react`, `recharts`, `react-confetti` |
| **Backend** | Java 21, Spring Boot 4.1, Spring Web, Spring WebSocket (STOMP/SockJS), Spring Data JPA, Lombok |
| **Database** | PostgreSQL |
| **AI Engine** | Minimax + Alpha-Beta Pruning + Heuristic Evaluation |

---

## 📁 Cấu trúc thư mục

```text
online-caro/
├── caro-backend/                  # Spring Boot Server (REST API + WebSocket)
│   └── src/
│       ├── main/java/com/carogame/backend/
│       │   ├── config/            # Cấu hình WebSocket STOMP
│       │   ├── controller/        # GameController, RoomController, StatsController
│       │   ├── dto/               # CreateRoomRequest, MoveMessage, ChatMessage...
│       │   ├── entity/            # Player, MatchHistory (JPA)
│       │   ├── model/             # Room
│       │   ├── repository/        # PlayerRepository, MatchHistoryRepository
│       │   ├── service/           # GameLogicService, RoomService, GameHistoryService
│       │   └── websocket/         # WebSocketEventListener
│       └── test/java/...          # Unit Tests (GameLogicServiceTest, RoomServiceTest)
└── caro-frontend/                 # React + Vite Client
    └── src/
        ├── ai/                    # caroAI.js (Minimax + Alpha-Beta)
        ├── components/            # Lobby, Game, AIGame, Board, ChatBox
        ├── services/              # api.js (Axios)
        ├── utils/                 # sound.js (Web Audio API)
        └── config.js              # Cấu hình URL Backend / WebSocket
```

---

## 🚀 Hướng dẫn cài đặt và chạy dự án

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

## 📄 Giấy phép
Dự án được phát hành theo giấy phép **GNU General Public License v3.0** — xem chi tiết tại file [LICENSE](LICENSE).
