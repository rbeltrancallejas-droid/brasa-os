import http from 'http';
import 'dotenv/config';
import app from './app.js';
import { initWebSocket } from './ws/wsServer.js';

const PORT = process.env.PORT || 4000;
const server = http.createServer(app);

initWebSocket(server);

server.listen(PORT, () => {
  console.log(`BrasaOS API + WS corriendo en http://localhost:${PORT}`);
});