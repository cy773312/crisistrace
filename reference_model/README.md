# Reference Model — CrisisTrace

独立、最小化的 Python 参考实现，用于交叉检查 `src/logic/` 中的核心数学。

- 不导入 JavaScript 代码；
- 不依赖第三方库（仅标准库）；
- 公式以 `docs/MATHEMATICAL_MODEL.md` 为准；
- 用于发现“两套实现共同犯错”之外的算术/符号/边界问题。

## 运行测试

```bash
cd pro
python3 -m unittest discover -s tests/mathematical -p 'test_*.py' -v
```

## 覆盖范围

- softmax；
- 六项加权评分；
- Beta 敌意均值；
- Beta 形状的分数伪计数更新（严格伯努利模式需二值化）；
- Rescorla–Wagner 信任更新；
- 紧张度递推；
- 结局分类；
- 成对/顺序/多假说 Bayes；
- Wilson 区间。

## 不覆盖

- 完整回合模拟（RNG 序列/行动选择）；
- UI/导出/存储；
- 机制评分（见 `docs/EQUATION_CODE_MAPPING.csv` EQ-29）。

## 注意

参考实现是“按数学规格重写”，不是生产代码。

Python 的 `round()` 与 JavaScript 的 `Math.round()` 在恰好 .5 的舍入上可能不同；测试避免这种 tie，实际轨迹对比时需注意。正式代码的 `取整` 使用 `Number.EPSILON`，参考实现使用 `+1e-12`，因此 4 位小数的边界可能相差一个最小单位；差分验证使用容差而不是逐位相等。

本节记录 Phase 4.2 的修正：`exercise` 攻击性在参考实现/冻结规格中曾为 0.52，与正式实现和 `docs/MATHEMATICAL_MODEL.md` 的 0.62 不一致。2026-12-03 已把参考实现与 `FINAL_MODEL_SPECIFICATION.md` 修正为 0.62；模型代码未改。
