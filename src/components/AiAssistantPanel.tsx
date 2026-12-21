'use client';

import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { copyText } from '@/lib/clipboard';
import { CATEGORY_LABELS } from '@/lib/seed';
import type { Category } from '@/lib/types';

interface AiAssistantPanelProps {
  onUseInNewMenu: (prefill: { title?: string; description?: string; category: Category }) => void;
  showToast: (message: string, ms?: number) => void;
}

type AgentMode = 'description' | 'translation' | 'notice';

interface ModeMeta {
  key: AgentMode;
  label: string;
  hint: string;
  useTitle: boolean;
  titleLabel?: string;
  titlePlaceholder?: string;
  inputLabel: string;
  inputPlaceholder: string;
}

const MODES: ModeMeta[] = [
  {
    key: 'description',
    label: '메뉴 설명',
    hint: '메뉴 이름과 재료·특징 메모를 넣으면 홈페이지에 쓸 1~2문장 소개를 만들어 드려요.',
    useTitle: true,
    titleLabel: '메뉴 이름',
    titlePlaceholder: '예: 시그니처 브런치 플레이트',
    inputLabel: '재료 · 특징 메모',
    inputPlaceholder: '예: 제철 과일, 리코타 치즈, 수제 그래놀라, 브리오슈 토스트',
  },
  {
    key: 'translation',
    label: '영어 번역',
    hint: '한국어 메뉴 이름과 설명을 외국인 방문자를 위한 자연스러운 영어로 번역해요.',
    useTitle: true,
    titleLabel: '메뉴 이름 (한국어)',
    titlePlaceholder: '예: 대표 브런치 플레이트',
    inputLabel: '설명 (한국어)',
    inputPlaceholder: '예: 제철 재료로 차린 대표 브런치 메뉴입니다.',
  },
  {
    key: 'notice',
    label: '공지 문구',
    hint: '전하고 싶은 소식을 넣으면 카페 공지·SNS 문구로 다듬어 드려요.',
    useTitle: false,
    inputLabel: '공지 내용',
    inputPlaceholder: '예: 이번 주말 시즌 디저트로 딸기 타르트를 준비했습니다. 수량 한정이니 방문 전 참고해 주세요.',
  },
];

const INPUT_CLASS =
  'min-h-12 w-full rounded-field border-0 bg-fill px-3.5 py-3 text-base text-ink placeholder:text-faint focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent';

const TEXTAREA_CLASS =
  'min-h-[104px] w-full resize-y rounded-field border-0 bg-fill px-3.5 py-3 text-base leading-[1.55] text-ink placeholder:text-faint focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent';

export function AiAssistantPanel({ onUseInNewMenu, showToast }: AiAssistantPanelProps) {
  const [mode, setMode] = useState<AgentMode>('description');
  const [category, setCategory] = useState<Category>('brunch');
  const [title, setTitle] = useState('');
  const [input, setInput] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const meta = MODES.find((m) => m.key === mode) ?? MODES[0];

  function changeMode(next: AgentMode) {
    setMode(next);
    setError('');
    setInfo('');
    setResult('');
  }

  async function handleGenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const trimmedInput = input.trim();
    const trimmedTitle = title.trim();
    if (meta.useTitle && !trimmedTitle) {
      setError('메뉴 이름을 입력해 주세요.');
      return;
    }
    if (!trimmedInput) {
      setError('내용을 입력해 주세요.');
      return;
    }
    if (trimmedInput.length > 2000) {
      setError('입력 내용은 2,000자 이내로 적어 주세요.');
      return;
    }

    setLoading(true);
    setError('');
    setInfo('');
    setResult('');
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          title: trimmedTitle,
          input: trimmedInput,
          category,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        text?: string;
        code?: string;
        message?: string;
      };
      if (!res.ok) {
        if (data.code === 'AI_API_KEY_NOT_CONFIGURED') {
          setInfo(
            data.message ??
              '무료 AI API 키가 아직 설정되지 않았어요. .env.local 또는 Vercel 환경변수에 Gemini · Groq · OpenRouter 키 중 하나를 추가하면 사용할 수 있습니다.',
          );
        } else if (data.code === 'GEMINI_API_KEY_NOT_CONFIGURED') {
          setInfo(
            data.message ??
              'GEMINI_API_KEY가 아직 설정되지 않았어요. .env.local 또는 Vercel 환경변수에 무료 Gemini API 키를 추가하면 사용할 수 있습니다.',
          );
        } else {
          setError(data.message ?? `AI 요청에 실패했어요. (${res.status})`);
        }
        return;
      }
      if (data.text) {
        setResult(data.text);
      } else {
        setError('응답이 비어 있어요. 내용을 조금 바꿔 다시 시도해 주세요.');
      }
    } catch {
      setError('서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    const ok = await copyText(result);
    showToast(
      ok ? '생성한 문구를 복사했어요.' : '복사하지 못했어요. 결과를 길게 눌러 직접 복사해 주세요.',
      ok ? 2200 : 3200,
    );
  }

  function handleUseInNewMenu() {
    if (!result) return;
    onUseInNewMenu({
      title: title.trim() || undefined,
      description: result,
      category,
    });
  }

  return (
    <div className="mt-5 flex min-w-0 flex-col gap-4 rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 flex-none place-items-center rounded-[14px] bg-accent-soft text-accent">
          <Icon name="sparkles" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="m-0 mb-1.5 text-[1.0625rem] font-bold tracking-[-0.01em] text-ink">
            AI 운영 도우미{' '}
            <span className="font-semibold text-muted">(선택 · 무료 Gemini · Groq · OpenRouter API)</span>
          </h2>
          <p className="m-0 max-w-[62ch] text-[0.87rem] leading-[1.65] text-ink2">
            브런치 메뉴 설명, 영어 번역, 카페 공지 문구를 AI가 초안으로 만들어 드려요. 마음에 드는
            문구는 복사하거나 새 메뉴에 바로 넣을 수 있습니다.
          </p>
        </div>
      </div>

      {/* 모드 선택 */}
      <div
        className="grid grid-cols-3 gap-1 rounded-full bg-fill p-1"
        role="radiogroup"
        aria-label="AI 도우미 모드"
      >
        {MODES.map((m) => {
          const active = mode === m.key;
          return (
            <label
              key={m.key}
              className={`relative flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-2 text-center text-[0.85rem] font-bold transition-colors focus-within:ring-2 focus-within:ring-accent ${
                active ? 'bg-surface text-accent-text shadow-xs' : 'text-muted hover:text-ink2'
              }`}
            >
              <input
                type="radio"
                name="agent-mode"
                value={m.key}
                checked={active}
                onChange={() => changeMode(m.key)}
                className="sr-only"
              />
              <span>{m.label}</span>
            </label>
          );
        })}
      </div>

      <form onSubmit={handleGenerate} noValidate className="flex min-w-0 flex-col gap-3.5">
        <p className="m-0 text-[0.84rem] leading-[1.6] text-muted">{meta.hint}</p>

        {meta.key === 'description' && (
          <div className="flex min-w-0 flex-col gap-[7px]">
            <span className="text-[0.84rem] font-bold text-ink2" id="ai-cat-label">
              카테고리
            </span>
            <div
              className="grid grid-cols-2 gap-2"
              role="radiogroup"
              aria-labelledby="ai-cat-label"
            >
              {(['brunch', 'drawing', 'promotion'] as Category[]).map((c) => {
                const active = category === c;
                return (
                  <label
                    key={c}
                    className={`relative flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-field px-2.5 text-center text-[0.86rem] font-bold transition-colors focus-within:ring-2 focus-within:ring-accent ${
                      active ? 'bg-accent text-white' : 'bg-fill text-ink2'
                    }`}
                  >
                    <input
                      type="radio"
                      name="ai-category"
                      value={c}
                      checked={active}
                      onChange={() => setCategory(c)}
                      className="sr-only"
                    />
                    <Icon name={c === 'brunch' ? 'coffee' : c === 'drawing' ? 'pencil' : 'image'} className="h-[17px] w-[17px]" />
                    <span>{CATEGORY_LABELS[c]}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {meta.useTitle && (
          <div className="flex min-w-0 flex-col gap-[7px]">
            <label className="text-[0.84rem] font-bold text-ink2" htmlFor="ai-title">
              {meta.titleLabel}
            </label>
            <input
              id="ai-title"
              type="text"
              autoComplete="off"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={meta.titlePlaceholder}
              className={INPUT_CLASS}
            />
          </div>
        )}

        <div className="flex min-w-0 flex-col gap-[7px]">
          <label className="text-[0.84rem] font-bold text-ink2" htmlFor="ai-input">
            {meta.inputLabel}
          </label>
          <textarea
            id="ai-input"
            maxLength={2000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={meta.inputPlaceholder}
            className={TEXTAREA_CLASS}
          />
          <p className="m-0 self-end text-[0.75rem] text-faint">{input.length} / 2000</p>
        </div>

        {error && (
          <p
            role="alert"
            className="m-0 flex items-start gap-1.5 text-[0.84rem] font-bold leading-[1.5] text-danger"
          >
            <Icon name="alert-circle" className="mt-0.5 h-[17px] w-[17px]" />
            <span>{error}</span>
          </p>
        )}

        {info && (
          <p
            role="status"
            className="m-0 flex items-start gap-2 rounded-[16px] bg-accent-soft px-4 py-3 text-[0.85rem] font-semibold leading-[1.6] text-ink2"
          >
            <Icon name="info" className="mt-0.5 h-[18px] w-[18px] text-accent" />
            <span>{info}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-btn bg-accent px-5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-accent-press active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Icon name="sparkles" className="h-[18px] w-[18px]" />
            <span>{loading ? '생성 중…' : 'AI로 생성하기'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTitle('');
              setInput('');
              setResult('');
              setError('');
              setInfo('');
            }}
            disabled={loading}
            className="inline-flex min-h-12 items-center justify-center rounded-btn bg-fill px-5 text-[0.9375rem] font-bold text-ink2 transition-colors hover:bg-fillStrong active:scale-[0.97] disabled:opacity-50"
          >
            입력 지우기
          </button>
        </div>
      </form>

      {result && (
        <div className="flex min-w-0 flex-col gap-2.5 rounded-[16px] border border-line bg-surface2 p-4">
          <span className="text-[0.8rem] font-bold text-ink2">생성 결과</span>
          <p className="m-0 whitespace-pre-wrap text-[0.95rem] leading-[1.65] text-ink">{result}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-field bg-fill px-4 text-[0.85rem] font-bold text-ink2 transition-colors hover:bg-fillStrong active:scale-[0.97]"
            >
              <Icon name="copy" className="h-[17px] w-[17px]" />
              <span>복사</span>
            </button>
            {meta.key !== 'notice' && (
              <button
                type="button"
                onClick={handleUseInNewMenu}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-field bg-accent-soft px-4 text-[0.85rem] font-bold text-accent-text transition-colors hover:bg-accent-soft2 active:scale-[0.97]"
              >
                <Icon name="plus" className="h-[17px] w-[17px]" />
                <span>새 메뉴에 이 내용 넣기</span>
              </button>
            )}
          </div>
        </div>
      )}

      <p className="m-0 text-[0.78rem] leading-[1.6] text-muted">
        AI 결과는 초안이에요. 가격·재료·일정처럼 중요한 내용은 꼭 사장님이 한 번 더 확인한 뒤
        저장해 주세요. AI API 키가 없어도 메뉴·사이트 정보 관리는 모두 무료로 사용할 수
        있습니다.
      </p>
    </div>
  );
}
