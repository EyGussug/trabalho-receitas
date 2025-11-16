// public/ai/boot.js
import { mountRecipeChat } from './widget.js';

mountRecipeChat('#chat', { endpoint: '/api/ai/chat' });
