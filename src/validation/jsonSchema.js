/**
 * Runtime JSON Schema validation for canonical research documents.
 *
 * Structural validation and scientific validity are different layers:
 * a document can pass every schema check and still be theoretically wrong,
 * empirically unsupported, or internally inconsistent. The schemas here only
 * check the shape of the data (types, required fields, enums, ranges).
 *
 * The schemas are the frozen files in `pro/schemas/`. They are bundled into
 * the standalone application so import/export code can validate without a
 * server. AJV is configured in non-strict mode because several schemas use
 * `additionalProperties: true` for forward-compatible extension fields.
 */

import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import scenarioSchema from '../../schemas/scenario.schema.json' with { type: 'json' };
import eventSchema from '../../schemas/event.schema.json' with { type: 'json' };
import runSchema from '../../schemas/run.schema.json' with { type: 'json' };
import evidenceSchema from '../../schemas/evidence.schema.json' with { type: 'json' };
import hypothesisSchema from '../../schemas/hypothesis.schema.json' with { type: 'json' };
import interventionSchema from '../../schemas/intervention.schema.json' with { type: 'json' };
import mechanismSchema from '../../schemas/mechanism.schema.json' with { type: 'json' };
import bundleSchema from '../../schemas/research_bundle.schema.json' with { type: 'json' };

const 结构表 = Object.freeze({
  scenario: { schema: scenarioSchema, label: 'Scenario' },
  event: { schema: eventSchema, label: 'Event' },
  run: { schema: runSchema, label: 'Run' },
  evidence: { schema: evidenceSchema, label: 'Evidence' },
  hypothesis: { schema: hypothesisSchema, label: 'Hypothesis' },
  intervention: { schema: interventionSchema, label: 'Intervention' },
  mechanism: { schema: mechanismSchema, label: 'Mechanism' },
  research_bundle: { schema: bundleSchema, label: 'Research Bundle' },
});

const ajv = new Ajv2020({
  allErrors: true,
  strict: false,
  allowUnionTypes: true,
  validateFormats: true,
});
addFormats(ajv);

const 校验器 = new Map();

function 获取校验器(名称) {
  if (!结构表[名称]) throw new Error(`Unknown schema "${名称}".`);
  if (!校验器.has(名称)) {
    校验器.set(名称, ajv.compile(结构表[名称].schema));
  }
  return 校验器.get(名称);
}

function 格式化错误(错误) {
  const 路径 = 错误.instancePath || '/';
  const 参数 = 错误.params && Object.keys(错误.params).length
    ? ` (${Object.entries(错误.params).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')})`
    : '';
  return `${路径} ${错误.message}${参数}`;
}

/**
 * Validate one document against a named schema.
 * @param {'scenario'|'event'|'run'|'evidence'|'hypothesis'|'intervention'|'mechanism'|'research_bundle'} 名称
 * @param {*} 文档
 * @returns {{ok:boolean, errors:string[], schema:string}}
 */
export function 验证结构(名称, 文档) {
  const 元 = 结构表[名称];
  if (!元) return { ok: false, errors: [`Unknown schema "${名称}".`], schema: String(名称) };
  const 校验 = 获取校验器(名称);
  const ok = 校验(文档);
  return {
    ok: Boolean(ok),
    errors: ok ? [] : (校验.errors || []).map(格式化错误),
    schema: 名称,
  };
}

/** Validate a Research Bundle's structural shape before semantic checks. */
export function 验证研究包结构(包) {
  return 验证结构('research_bundle', 包);
}

export const 结构schema名称 = Object.freeze(Object.keys(结构表));
