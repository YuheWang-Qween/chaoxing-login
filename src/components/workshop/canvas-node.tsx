'use client';

import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { getNodeType } from '@/lib/workflow/node-types';

export type WFNodeData = {
  nodeType: string;
  name: string;
  config: Record<string, string | string[]>;
  hasError?: boolean;
  hasWarning?: boolean;
  executed?: boolean;
};

export type WorkflowNode = Node<WFNodeData, 'wfNode'>;

export function sourceHandlesFor(
  nodeType: string,
  config: Record<string, string | string[]>,
): Array<{ id: string; label: string }> {
  switch (nodeType) {
    case 'condition':
      return [
        { id: 'true', label: '真' },
        { id: 'false', label: '假' },
      ];
    case 'while_loop':
    case 'for_loop':
      return [
        { id: 'loop', label: '循环体' },
        { id: 'exit', label: '退出' },
      ];
    case 'switch': {
      const cases = Array.isArray(config.cases)
        ? (config.cases as string[]).map((c) => String(c).split('/')[0].trim()).filter(Boolean)
        : [];
      return [...cases.map((c) => ({ id: c, label: c })), { id: 'default', label: '其他' }];
    }
    default:
      return getNodeType(nodeType)?.handles ?? [{ id: 'out', label: '' }];
  }
}

const HANDLE_COLORS: Record<string, string> = {
  true: '#9bcbb2',
  false: '#e5a38f',
  loop: '#91c6c5',
  exit: '#91a5a2',
  default: '#91a5a2',
};

export function configSummary(nodeType: string, config: Record<string, string | string[]>): string {
  const g = (k: string) => String(config[k] ?? '').trim();
  switch (nodeType) {
    case 'start':
      return '流程从这里开始';
    case 'end':
      return '流程结束';
    case 'input':
      return `${g('varName') || '？'} ← ${g('label') || '输入'}（${g('varType') || 'number'}）`;
    case 'output':
      return g('template') || '输出内容待填写';
    case 'variable':
      return `${g('varName') || '？'} = ${g('value') || '？'}`;
    case 'arithmetic':
      return `${g('resultVar') || '？'} = ${g('left') || '？'} ${g('operator') || '+'} ${g('right') || '？'}`;
    case 'compare':
      return `${g('resultVar') || '？'} = (${g('left') || '？'} ${g('operator') || '≥'} ${g('right') || '？'})`;
    case 'logic': {
      const op = g('operator') || 'and';
      const symbol = op === 'and' ? '并且' : op === 'or' ? '或者' : '取反';
      return `${g('resultVar') || '？'} = ${g('left') || '？'} ${symbol} ${op === 'not' ? '' : g('right')}`.trim();
    }
    case 'condition':
      return `如果 ${g('left') || '？'} ${g('operator') || '≥'} ${g('right') || '？'}`;
    case 'switch':
      return `按 ${g('varName') || '？'} 分支：${(Array.isArray(config.cases) ? config.cases : []).join(' / ') || '待设置'}`;
    case 'while_loop':
      return `当 ${g('left') || '？'} ${g('operator') || '>'} ${g('right') || '？'} 时重复`;
    case 'for_loop':
      return `${g('varName') || 'i'} 从 ${g('from') || '？'} 到 ${g('to') || '？'}，每轮 ${g('step') || '1'}`;
    case 'array':
      return `${g('resultVar') || '？'} = ${g('operation') || '统计'}(${g('sourceVar') || '？'})`;
    default:
      return '';
  }
}

export function CanvasNode({ data, selected }: NodeProps<WorkflowNode>) {
  const def = getNodeType(data.nodeType);
  const accent = {
    basic: '#91c6c5',
    data: '#9bcbb2',
    compute: '#b7aad5',
    select: '#d4bc91',
    loop: '#d9a189',
    extend: '#91a5a2',
  }[def?.category ?? 'extend'];
  const sources = sourceHandlesFor(data.nodeType, data.config);
  const summary = configSummary(data.nodeType, data.config);
  const borderClass = data.hasError
    ? 'border-destructive ring-2 ring-destructive/15'
    : data.hasWarning
      ? 'border-warning ring-2 ring-warning/15'
      : 'border-border';

  const handleTop = (index: number, total: number) => {
    if (total === 1) return '50%';
    const step = 100 / (total + 1);
    return `${Math.round(step * (index + 1))}%`;
  };

  return (
    <div
      className={`relative w-56 overflow-hidden rounded-xl border bg-card shadow-[0_6px_18px_rgba(17,35,53,0.08)] transition-all ${borderClass} ${
        selected ? 'border-primary/50 shadow-[0_10px_24px_rgba(40,89,197,0.14)] ring-2 ring-primary/15' : ''
      } ${data.executed ? 'ring-2 ring-success/40' : ''}`}
    >
      <span className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: accent }} />
      {data.nodeType !== 'start' && (
        <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !border-border !bg-card" />
      )}
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5 pl-4">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-[8px] font-semibold text-muted-foreground">
          {data.nodeType.slice(0, 2).toUpperCase()}
        </span>
        <span className="truncate text-sm font-semibold text-foreground">{data.name}</span>
      </div>
      <div className="bg-muted px-3 py-2.5 pl-4 font-mono text-[10px] leading-relaxed text-secondary-foreground">
        {summary || <span className="text-muted-foreground">无参数</span>}
      </div>
      {sources.map((s, i) => (
        <Handle
          key={s.id}
          id={s.id}
          type="source"
          position={Position.Right}
          style={{
            top: handleTop(i, sources.length),
            background: HANDLE_COLORS[s.id] ?? '#91c6c5',
            border: '1.5px solid #141c1d',
          }}
          className="!h-2.5 !w-2.5"
        />
      ))}
      {sources.length > 1 && (
        <div className="pointer-events-none absolute inset-0">
          {sources.map((s, i) => (
            <span
              key={s.id}
              className="absolute text-[9px] text-muted-foreground"
              style={{ right: 10, top: `calc(${handleTop(i, sources.length)} - 6px)` }}
            >
              {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
