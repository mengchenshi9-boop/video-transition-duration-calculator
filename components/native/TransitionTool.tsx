"use client";

// The transition-runtime instrument. One input (clips and seams), one primary
// action, the result with its seam strip in the same frame. Everything is
// computed in the browser from lib/transition.ts's canonical model.

import { useRef, useState } from "react";
import type { UiStrings } from "../../lib/ui-strings";
import { formatMessage } from "../../lib/ui-strings";
import {
  parseClips,
  computeTotals,
  formatMmSs,
  formatPrecise,
  formatSeconds,
  formatShare,
  seamSegments,
  overlapWarnings,
  type ClipLine,
} from "../../lib/transition";

const SAMPLE = "30\n45,2\n60";

type State = "idle" | "success" | "error";

export default function TransitionTool({ t }: { t: UiStrings }) {
  const [state, setState] = useState<State>("idle");
  const [lines, setLines] = useState<ClipLine[] | null>(null);
  const [errorKey, setErrorKey] = useState<UiStrings["toolErrNumber"] | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [hasText, setHasText] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [exampleOnly, setExampleOnly] = useState(false);
  const run = (text: string, example = false) => {
    setExampleOnly(example);
    const parsed = parseClips(text);
    if (!parsed.ok) {
      if (parsed.error === "empty") {
        setState("idle");
        setLines(null);
        setErrorKey(null);
        setErrorCode("empty");
        return;
      }
      setState("error");
      setLines(null);
      setErrorCode(parsed.error);
      setErrorKey(
        parsed.error === "number"
          ? t.toolErrNumber
          : parsed.error === "longer"
            ? t.toolErrLonger
            : t.toolErrTotal,
      );
      return;
    }
    setState("success");
    setErrorKey(null);
    setErrorCode(null);
    setLines(parsed.lines);
    setCopied(false);
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = inputRef.current?.value ?? "";
    if (value.trim().length === 0) {
      inputRef.current?.focus();
      run("");
      return;
    }
    run(value);
  };

  const onChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value;
    setHasText(value.trim().length > 0);
    // Once a calculation has run, keep the result true to the input as it is
    // edited; before that, wait for the visitor's press.
    if (state !== "idle") run(value);
    else if (value.trim().length === 0) run("");
  };

  const empty = !hasText;

  const result = lines ? computeTotals(lines) : null;
  const segments = lines ? seamSegments(lines) : [];
  const warnings = lines ? overlapWarnings(lines) : [];

  const copyResult = async () => {
    if (!result) return;
    const text = `Total runtime ${formatMmSs(result.totalSeconds)} (${formatSeconds(result.totalSeconds)} s), transitions ${formatSeconds(result.transitionSeconds)} s, share ${formatShare(result.share)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="bench tool-root"
      data-capability="transition-runtime"
      data-operation="tool-spec"
      data-state={state}
      data-error={errorCode ?? undefined}
      data-task-reason={errorCode ?? undefined}
      id="calculator"
    >
      <form onSubmit={onSubmit}>
        <label className="field-label" htmlFor="clips">
          {t.toolClipsLabel}
        </label>
        <textarea
          id="clips"
          ref={inputRef}
          data-tool-input="clips"
          className="clips-input"
          rows={5}
          defaultValue={SAMPLE}
          placeholder={t.toolClipsPlaceholder}
          aria-describedby="clips-hint clips-error"
          spellCheck={false}
          onChange={onChange}
        />
        <p className="status-line field-hint" id="clips-hint">
          {t.toolClipsHint}
        </p>
        {state === "error" && errorKey && (
          <div className="result result-error" data-tool-output aria-live="assertive">
            <p className="field-error" id="clips-error" role="status" data-error={errorCode ?? undefined}>
              {errorKey}
            </p>
          </div>
        )}
        {state === "idle" && (
          <p className="status-line" id="clips-error" role="status">
            {t.toolIdleHint}
          </p>
        )}
        <div className="capability-actions tool-actions">
          <button
            type="submit"
            className="btn-primary primary"
            data-jtbd-action="calculate-runtime"
            aria-disabled={empty ? "true" : undefined}
          >
            {empty ? t.toolAddClip : t.toolCalculate}
          </button>
          {state === "success" && result && (
            <button type="button" className="btn-quiet" onClick={copyResult}>
              {copied ? t.toolCopied : t.toolCopy}
            </button>
          )}
          <button
            type="button"
            className="btn-quiet"
            data-shipsite-example="clips-lines"
            onClick={() => {
              const input = inputRef.current;
              if (!input) return;
              input.value = SAMPLE;
              setHasText(true);
              run(SAMPLE, true);
            }}
          >
            {t.toolExample}
          </button>
        </div>
        <p className="status-line sample-note" data-shipsite-example-credit>
          {t.toolExampleNote}
        </p>
      </form>

      {state === "success" && result && lines && (
        <div className="result" data-tool-output aria-live="polite">
          <div className="result-well">
            <p className="result-label">{t.toolResultLabel}</p>
            <p className="total">{formatPrecise(result.totalSeconds)}</p>
            <p className="result-line">
              {formatMessage(t.toolResultSeconds, { sec: formatSeconds(result.totalSeconds) })}
              {result.transitionSeconds > 0 && (
                <>
                  {" · "}
                  {formatMessage(t.toolResultFootage, { sec: formatSeconds(result.clipSeconds) })}
                  {" · "}
                  {formatMessage(t.toolResultTransitions, { sec: formatSeconds(result.transitionSeconds) })}
                  {" · "}
                  {formatMessage(t.toolResultAlone, {
                    sec: formatSeconds(result.totalSeconds - result.transitionSeconds),
                  })}
                </>
              )}
            </p>
            <p className="result-line">
              {formatMessage(t.toolResultShare, { share: formatShare(result.share) })}
            </p>
          </div>
          {warnings.length > 0 && (
            <div className="result result-warning" data-overlap-warning role="status">
              {warnings.map((i) => (
                <p key={i} className="field-error">
                  {formatMessage(t.toolOverlapWarning, { n: i + 1 })}
                </p>
              ))}
            </div>
          )}
          <div
            className="seam-strip"
            role="img"
            aria-label={t.ariaSeamStrip}
          >
            {segments.map((seg, i) => (
              <span
                key={i}
                className={seg.kind === "overlap" ? "overlap" : "clip-seg"}
                style={{ flexGrow: seg.weight }}
              />
            ))}
          </div>
        </div>
      )}
      {state === "success" && result && !exampleOnly && (
        <p className="status-line">Did this match your edit? <a href="/contact/">Share feedback</a></p>
      )}
    </div>
  );
}
