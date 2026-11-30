const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const prisma = require('./config/prisma');

let io;

const initSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: '*', // Adjust to specific frontend URL in production
      methods: ['GET', 'POST']
    }
  });

  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error'));
    
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) return next(new Error('Authentication error'));
      socket.user = decoded;
      next();
    });
  });

  io.on('connection', (socket) => {
    console.log(`User connected to socket: ${socket.user.id}`);
    
    // Join a personal room to receive private messages
    socket.join(socket.user.id);

    socket.on('send_message', async (data) => {
      try {
        const { receiverId, content } = data;
        if (!receiverId || !content || !String(content).trim()) return;

        const cleanContent = String(content).trim();

        // Save to database
        const [message, sender] = await Promise.all([
          prisma.message.create({
            data: { content: cleanContent, senderId: socket.user.id, receiverId }
          }),
          prisma.user.findUnique({
            where: { id: socket.user.id },
            select: { id: true, name: true }
          })
        ]);

        // Create notification for receiver
        if (receiverId !== socket.user.id) {
          const senderName = sender?.name || 'Usuário';
          const preview = cleanContent.length > 60 ? `${cleanContent.slice(0, 60)}...` : cleanContent;
          const notification = await prisma.notification.create({
            data: {
              userId: receiverId,
              content: `Nova mensagem de ${senderName}: "${preview}"`
            }
          });

          io.to(receiverId).emit('new_notification', {
            ...notification,
            senderId: socket.user.id,
            senderName
          });
        }

        // Emit to receiver's room
        io.to(receiverId).emit('receive_message', message);
        
        // Also emit back to sender to confirm and update UI
        socket.emit('message_sent', message);

      } catch (err) {
        console.error('Socket send_message error:', err);
        socket.emit('error', 'Erro ao enviar mensagem');
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected from socket: ${socket.user.id}`);
    });
  });
};

const getIo = () => io;

module.exports = { initSocket, getIo };
