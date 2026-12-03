# Mathematical Tests

独立参考实现的解析测试。

## 运行

```bash
cd pro
python3 -I -m unittest discover -s tests/mathematical -p 'test_*.py' -v
```

## 覆盖

- softmax 均匀性/温度/数值稳定；
- 六项加权评分的解析值；
- Beta 均值、Beta 更新；
- Rescorla–Wagner 信任更新；
- 紧张度惯性与共振；
- 结局分类（冲突升级/妥协降级/僵持）；
- 成对 LR（含 0/0、x/0）；
- 后验/顺序更新；
- 多假说后验（参考实现严格校验先验和）；
- Wilson 区间。

## 与正式 JS 的交叉检查

- `计算效用分解` 的六项与总和已用同一组输入与 Node 实测对比，结果一致：
  - interest 0.4881, security 0.2403, reputation 0.1155,
    cooperation 0.1487, cost −0.163, escalation −0.1215,
    total 0.7081。
- 多假说先验和：参考实现会抛 `ValueError`；正式 `bayes.js` 目前不校验（已知缺陷 C-01）。

## 注意

- 本目录不会被 Vitest 的 `*.protest.*` 规则收集；需要单独运行 Python。
- 测试是解析/边界测试，不是完整轨迹对比。
