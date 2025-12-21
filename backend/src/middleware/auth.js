import { verifyToken, extractTokenFromHeader } from '../utils/jwt.js';

export const authenticateToken = (req, res, next) => {
  try {
    // Логируем только для офлайн постов для отладки
    const isOfflinePost = req.path?.includes('/offline-posts');
    if (isOfflinePost) {
      console.log('🔐 Middleware authenticateToken для /offline-posts');
      console.log('🔐 Headers:', Object.keys(req.headers));
      console.log('🔐 Authorization header:', req.headers['authorization'] ? 'present' : 'missing');
    }
    
    const authHeader = req.headers['authorization'];
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      if (isOfflinePost) {
        console.error('❌ Токен не предоставлен');
      }
      return res.status(401).json({ 
        message: 'Токен доступа не предоставлен' 
      });
    }

    if (isOfflinePost) {
      console.log('🔐 Токен извлечен, проверяем валидность...');
    }
    
    const decoded = verifyToken(token);
    
    if (!decoded) {
      if (isOfflinePost) {
        console.error('❌ Токен недействителен');
      }
      return res.status(403).json({ 
        message: 'Недействительный токен' 
      });
    }

    if (isOfflinePost) {
      console.log('✅ Токен валиден, user:', decoded.id);
    }
    
    req.user = decoded;
    next();
  } catch (error) {
    console.error('❌ Ошибка в authenticateToken middleware:', error);
    return res.status(500).json({ 
      message: 'Ошибка проверки авторизации',
      error: error.message 
    });
  }
};

export const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        message: 'Требуется авторизация' 
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Недостаточно прав' 
      });
    }

    next();
  };
};
