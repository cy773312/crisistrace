import React, { useEffect, useState } from 'react';

/**
 * 数字输入框：编辑期间保留原始文本，失焦或回车时才提交并夹紧到范围。
 * 这样用户清空输入再输入时不会被中途改写。
 */
export default function NumberField({
  value,
  onCommit,
  min,
  max,
  step,
  className = '',
  ariaLabel,
  title,
}) {
  const 初始 = value === null || value === undefined ? '' : String(value);
  const [草稿, set草稿] = useState(初始);

  useEffect(() => {
    set草稿(value === null || value === undefined ? '' : String(value));
  }, [value]);

  const 提交 = () => {
    if (String(草稿).trim() === '') {
      set草稿(初始);
      return;
    }
    const n = Number(草稿);
    if (!Number.isFinite(n)) {
      set草稿(初始);
      return;
    }
    const 下限 = Number.isFinite(Number(min)) ? Number(min) : -Infinity;
    const 上限 = Number.isFinite(Number(max)) ? Number(max) : Infinity;
    const 夹紧 = Math.min(上限, Math.max(下限, n));
    set草稿(String(夹紧));
    if (夹紧 !== Number(value)) onCommit(夹紧);
  };

  return (
    <input
      type="number"
      className={className}
      value={草稿}
      min={min}
      max={max}
      step={step}
      aria-label={ariaLabel}
      title={title}
      onChange={(e) => set草稿(e.target.value)}
      onBlur={提交}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}
