import express from 'express';
import {
  getActiveCompetitions,
  getPublicCompetition,
  getCompletedCompetitions,
  getActiveOpportunities,
  getPublicOpportunity,
  getUnderDrawCompetitions
} from '../controllers/publicCompetitionController.js';
import { getRecentWinners, getLiveActivity } from '../controllers/winnersController.js';
import { getPublicMenu, getPublicMenus } from '../controllers/publicMenuController.js';
import { getPublicOrganizations } from '../controllers/organizationController.js';
import { getPublicSettings } from '../controllers/settingsController.js';

const router = express.Router();

// @route   GET /api/v1/public/competitions
// @desc    Get active competitions for public display
// @access  Public
router.get('/competitions', getActiveCompetitions);

// @route   GET /api/v1/public/competitions/completed
// @desc    Get completed competitions with winners for public display
// @access  Public
router.get('/competitions/completed', getCompletedCompetitions);

// @route   GET /api/v1/public/competitions/under-draw
// @desc    Get competitions in under_draw and live status for Under Draw section
// @access  Public
router.get('/competitions/under-draw', getUnderDrawCompetitions);

// @route   GET /api/v1/public/competitions/:id
// @desc    Get single competition details for public display
// @access  Public
router.get('/competitions/:id', getPublicCompetition);

// BACKWARD COMPATIBILITY - TODO: Remove after frontend migration
// @route   GET /api/v1/public/opportunities
// @desc    Get active opportunities (legacy endpoint)
// @access  Public
router.get('/opportunities', getActiveOpportunities);

// @route   GET /api/v1/public/opportunities/:id
// @desc    Get single opportunity details (legacy endpoint)
// @access  Public
router.get('/opportunities/:id', getPublicOpportunity);

// @route   GET /api/v1/public/winners
// @desc    Get recent winners for public display
// @access  Public
router.get('/winners', getRecentWinners);

// @route   GET /api/v1/public/winners/activity
// @desc    Get live activity feed
// @access  Public
router.get('/winners/activity', getLiveActivity);

// @route   GET /api/v1/public/menus
// @desc    Get all public menus
// @access  Public
router.get('/menus', getPublicMenus);

// @route   GET /api/v1/public/menus/:location
// @desc    Get menu by location
// @access  Public
router.get('/menus/:location', getPublicMenu);

// @route   GET /api/v1/public/organizations
// @desc    Get public organizations
// @access  Public
router.get('/organizations', getPublicOrganizations);

// @route   GET /api/v1/public/settings
// @desc    Get public system settings
// @access  Public
router.get('/settings', getPublicSettings);

export default router;
