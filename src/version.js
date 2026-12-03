/**
 * 构建版本信息。
 *
 * Vite 在生产构建时用 define 注入；测试/开发环境回退到可读默认值。
 * 这些值是记录元数据，不是学术结论。
 */

export const 应用版本 =
  typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '2.0.0-prng';

export const 构建commit =
  typeof __BUILD_COMMIT__ === 'string' ? __BUILD_COMMIT__ : 'dev';

export const 构建时间 =
  typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : 'unknown';
