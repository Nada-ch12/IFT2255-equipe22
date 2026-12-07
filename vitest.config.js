import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['serveur/tests/**/*.test.js'],
    environment: 'node',
    // Les tests ne doivent jamais dépendre de l'heure réelle : fuseau fixé.
    env: { TZ: 'America/Toronto' },
  },
});
