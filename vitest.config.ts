import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts']
  },
  resolve: {
    alias: [
      {
        find: /^@llm-gate\/global$/,
        replacement: '/Users/santain/Desktop/llm-gate/packages/global/src/index.ts'
      },
      {
        find: /^@llm-gate\/global\/(.*)$/,
        replacement: '/Users/santain/Desktop/llm-gate/packages/global/src/$1'
      },
      {
        find: /^@llm-gate\/service$/,
        replacement: '/Users/santain/Desktop/llm-gate/packages/service/src/index.ts'
      },
      {
        find: /^@llm-gate\/service\/(.*)$/,
        replacement: '/Users/santain/Desktop/llm-gate/packages/service/src/$1'
      }
    ]
  }
});
