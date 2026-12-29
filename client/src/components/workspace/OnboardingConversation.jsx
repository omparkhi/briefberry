import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { FileText, Globe, Upload, X } from "lucide-react";
import { uploadBusinessDocument } from "../../lib/api.js";

export function OnboardingConversation({ children }) {
  return (
    <section aria-label="Business onboarding" className="mx-auto flex w-full max-w-[760px] flex-1 flex-col items-start gap-6 py-6 sm:py-10">
      {children}
    </section>
  );
}

export function WebsiteMessage({ url, origin, onArrival }) {
  const bubble = useRef(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    if (!origin || reduced) {
      onArrival();
      return;
    }
    const element = bubble.current;
    const end = element.getBoundingClientRect();
    const animation = element.animate([
      {
        transform: `translate(${origin.right - end.right}px, ${origin.top - end.top}px)`,
        width: `${origin.width}px`,
        height: `${origin.height}px`,
        backgroundColor: "white",
      },
      { transform: "translate(0,0)", width: `${end.width}px`, height: `${end.height}px` },
    ], { duration: 425, easing: "cubic-bezier(.22,1,.36,1)" });
    animation.onfinish = onArrival;
    return () => animation.cancel();
  }, [origin, reduced, onArrival]);

  return (
    <div className="w-full">
      <div ref={bubble} className="ml-auto flex w-fit max-w-full items-center gap-2 overflow-hidden rounded-2xl border border-default bg-brand-soft px-4 py-3 text-sm text-primary">
        <Globe size={16} className="shrink-0 text-muted" aria-hidden="true" />
        <span className="[overflow-wrap:anywhere]">{url}</span>
      </div>
    </div>
  );
}

export function DocumentDecision({ organizationId, onConfirm }) {
  const dialog = useRef(null);
  const picker = useRef(null);
  const transfer = useRef(null);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const closing = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!files.length) return;
    function protectSelection(event) {
      if (closing.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", protectSelection);
    return () => window.removeEventListener("beforeunload", protectSelection);
  }, [files.length]);

  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    node.querySelector("[data-primary]").focus();
    return () => {
      transfer.current?.abort();
      node.close();
    };
  }, []);

  function selectFiles(selection) {
    if (transfer.current || closing.current) return;
    setDragging(false);
    const next = [...files];
    let message = "";
    for (const file of selection) {
      if (next.length >= 5) {
        message = "Choose up to five files.";
        break;
      }
      if (!/\.(pdf|docx|txt)$/i.test(file.name) || !file.size || file.size > 5 * 1024 * 1024) {
        message = "Choose nonempty PDF, DOCX or TXT files up to 5 MB each.";
        continue;
      }
      if (next.some((item) => item.file.name === file.name && item.file.size === file.size)) {
        message = "This file is already selected.";
        continue;
      }
      next.push({ file });
    }
    setError(message);
    setFiles(next);
  }

  function skip(event) {
    event.preventDefault();
    if (files.length && !window.confirm("Leave these documents out and analyze only your website?")) return;
    transfer.current?.abort();
    dismiss({});
  }

  async function proceed() {
    if (closing.current || transfer.current) return;
    const controller = new AbortController();
    transfer.current = controller;
    setBusy(true);
    setError("");
    const ids = [];
    const acceptedPartialIds = [];
    for (const item of files) {
      const patch = (data) => setFiles((list) => list.map((row) =>
        row.file === item.file ? { ...row, ...data } : row
      ));
      try {
        let result = item.result;
        if (!result) {
          patch({ progress: 0, problem: "" });
          result = await uploadBusinessDocument(item.file, organizationId, controller.signal,
            (progress) => patch({ progress }), ids);
        }
        if (controller.signal.aborted) return;
        if (ids.includes(result.id)) throw new Error("Duplicate content. Remove this file.");
        ids.push(result.id);
        patch({ result, progress: null });
        if (result.partial) {
          if (!item.accepted) {
            transfer.current = null;
            setBusy(false);
            return;
          }
          acceptedPartialIds.push(result.id);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        patch({ problem: err.message, progress: null });
        transfer.current = null;
        setBusy(false);
        return;
      }
    }
    dismiss({
      ...(ids.length && { documentIds: ids }),
      ...(acceptedPartialIds.length && { acceptedPartialIds }),
    });
  }

  async function dismiss(selection) {
    if (closing.current) return;
    closing.current = true;
    const node = dialog.current;
    if (!reduced) {
      await node.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 170, easing: "ease-out", fill: "forwards",
      }).finished;
    }
    if (!node.isConnected) return;
    node.close();
    onConfirm(selection);
  }

  return (
    <motion.dialog
      ref={dialog}
      aria-labelledby="documents-title"
      aria-describedby="documents-description documents-availability"
      onCancel={skip}
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[464px] overflow-auto rounded-[20px] border border-default bg-white p-6 font-body text-primary shadow-xl backdrop:bg-black/20 sm:p-7"
    >
      <button type="button" aria-label="Close and analyze website" onClick={skip}
        className="absolute right-3 top-3 rounded-full p-2 text-muted hover:bg-brand-soft focus-visible:outline-brand">
        <X size={18} aria-hidden="true" />
      </button>
      <FileText size={24} className="mb-4 text-brand" aria-hidden="true" />
      <h2 id="documents-title" className="font-heading text-[22px] font-semibold leading-tight text-heading">
        Anything else we should know?
      </h2>
      <p id="documents-description" className="mt-2 text-sm leading-relaxed text-secondary">
        Add your product brochures, pitch decks or company documents to help us understand your business better.
      </p>
      <input hidden type="file" multiple accept=".pdf,.docx,.txt" ref={picker}
        onChange={(event) => { selectFiles(event.target.files); event.target.value = ""; }} />
      <button type="button" disabled={busy} onClick={() => picker.current.click()}
        onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); selectFiles(event.dataTransfer.files); }}
        className={`mt-5 flex w-full flex-col items-center rounded-xl border border-dashed px-3 py-5 text-sm font-semibold focus-visible:outline-brand ${dragging ? "border-brand bg-brand-soft" : "border-strong hover:bg-brand-soft"}`}>
        <Upload aria-hidden="true" size={20} className="mb-2 text-brand" />
        Click or drag files to upload
        <span className="mt-1 text-xs font-normal text-muted">PDF including English scans, DOCX or TXT · 5 files · 5 MB each</span>
      </button>
      <p id="documents-availability" className="mt-3 text-xs text-muted">
        Optional — you can always add documents later.
      </p>
      {files.length > 0 && <p className="mt-2 text-xs text-muted">
        Up to 30,000 characters per file go to Sarvam. Extracted text is staged for 24 hours. Your workspace can see source excerpts.
      </p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <ul className="mt-2 divide-y divide-default">
        {files.map(({ file, result, progress, problem, accepted }) => (
          <li key={file.name + ":" + file.size} className="flex items-center gap-3 py-2 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate" title={file.name}>{file.name}</p>
              <p className="text-xs text-muted" role="status">
                {Math.ceil(file.size / 1024)} KB
                {result && (!result.partial || accepted) && " · Document ready"}
                {progress != null && (" · " + (typeof progress === "string" ? progress :
                  progress === 100 ? "Extracting document content…" : "Uploading " + progress + "%"))}
              </p>
              {result?.partial && (
                <div className="mt-2 text-xs text-secondary">
                  <p role="alert" className="max-h-24 overflow-auto">
                    Partial extraction. {result.truncated && "30,000 character limit. "}
                    {result.issues?.map(({ page, issue }) => "Page " + page + " — " + issue).join(", ")}
                  </p>
                  <label className="mt-1 cursor-pointer">
                    <input type="checkbox" disabled={busy} checked={Boolean(accepted)}
                      onChange={(event) => setFiles(files.map((row) => row.file === file
                        ? { ...row, accepted: event.target.checked } : row))} />
                    Use the available text only
                  </label>
                  <button type="button" disabled={busy} className="mt-2 text-brand underline"
                    onClick={() => setFiles(files.map((row) => row.file === file ? { file } : row))}>
                    Clear result to retry
                  </button>
                </div>
              )}
              {problem && <p role="alert" className="text-xs text-red-700">{problem}</p>}
            </div>
            <button type="button" disabled={busy} aria-label={"Remove " + file.name}
              className="p-2 text-muted hover:text-primary" onClick={() => {
                setFiles(files.filter((item) => item.file !== file));
                setError("");
              }}><X size={16} /></button>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <button type="button" onClick={skip} className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:text-primary focus-visible:outline-brand">
          Skip for now
        </button>
        <button type="button" data-primary disabled={busy || files.some((item) => item.result?.partial && !item.accepted)} onClick={proceed} className="rounded-lg bg-surface-dark px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-hover focus-visible:outline-brand disabled:opacity-60">
          {busy ? "Uploading…" : files.some((item) => item.problem) ? "Retry upload" : "Continue"}
        </button>
      </div>
    </motion.dialog>
  );
}
