import express from 'express';
import competitionStatusController from '../controllers/competitionStatusController.js';
import { adminOnly } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route POST /api/competition-status/:competitionId/under-draw
 * @desc Ручной переход в статус "в процессе розыгрыша"
 * @access Admin, Organization Admin
 */
router.post('/:competitionId/under-draw', 
    adminOnly, 
    competitionStatusController.setUnderDraw
);

/**
 * @route POST /api/competition-status/:competitionId/live
 * @desc Переход в статус "Трансляция"
 * @access Admin, Organization Admin
 */
router.post('/:competitionId/live', 
    adminOnly, 
    competitionStatusController.setLive
);

/**
 * @route POST /api/competition-status/:competitionId/complete
 * @desc Завершение розыгрыша с указанием победителя
 * @access Admin, Organization Admin
 */
router.post('/:competitionId/complete', 
    adminOnly, 
    competitionStatusController.completeCompetition
);

/**
 * @route GET /api/competition-status/:competitionId
 * @desc Получение информации о статусе розыгрыша
 * @access Public
 */
router.get('/:competitionId', 
    competitionStatusController.getCompetitionStatus
);

export default router;