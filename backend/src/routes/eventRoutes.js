import express from 'express';
import { 
  createEvent, 
  getEvents, 
  getEventById, 
  updateEvent, 
  deleteEvent,
  joinEvent,
  searchExternalEvents
} from '../controllers/eventController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateEvent } from '../middleware/validation.js';
import { validateEventCoordinates } from '../middleware/russiaValidation.js';

const router = express.Router();

// Публичные маршруты
router.get('/', getEvents);
router.get('/external', searchExternalEvents);
router.get('/:id', getEventById);

// Защищенные маршруты с валидацией
router.post('/', authenticateToken, validateEventCoordinates, createEvent);
// Временно отключена валидация для тестирования: validateEvent
router.put('/:id', authenticateToken, validateEventCoordinates, validateEvent, updateEvent);
router.delete('/:id', authenticateToken, deleteEvent);
router.post('/:id/join', authenticateToken, joinEvent);

export default router;
