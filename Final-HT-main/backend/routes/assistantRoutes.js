import express from 'express';
import { handleAssistantQuery } from '../controllers/assistantController.js';

const router = express.Router();

// Main assistant query endpoint
router.post('/', handleAssistantQuery);

export default router;

