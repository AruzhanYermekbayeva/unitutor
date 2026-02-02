const jwt = require('jsonwebtoken');
const User = require('../models/User'); 
//это все чтобы ошибки были понятнее
module.exports = async (req, res, next) => {
  console.log('→ Auth middleware triggered');
  console.log('Headers.Authorization:', req.headers.authorization || '(отсутствует)');

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('→ Нет заголовка Authorization или неверный формат');
    return res.status(401).json({ message: 'Нет токена авторизации' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    console.log('→ Токен пустой после Bearer');
    return res.status(401).json({ message: 'Токен не найден' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('→ Токен успешно декодирован:', decoded);

    // ищу пользователя по id из токена
    const user = await User.findById(decoded.id || decoded._id || decoded.userId);

    if (!user) {
      console.log('→ Пользователь не найден в базе по id:', decoded.id || decoded._id);
      return res.status(401).json({ message: 'Пользователь не найден' });
    }

    console.log('→ Пользователь найден:', {
      id: user._id,
      email: user.email,
      role: user.role
    });

    req.user = user; // теперь это полноценный документ mongoose User
    next();

  } catch (err) {
    console.error('→ Ошибка верификации токена:', err.name, err.message);

    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Токен истёк' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Недействительный токен' });
    }

    return res.status(401).json({ message: 'Ошибка авторизации' });
  }
};