"use client";

import { AnimatePresence, m } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CircleAlert, CircleCheck, Eye, ImageIcon, Info, Link2, Lock, Type, Upload } from "lucide-react";
import { MarketLookup } from "./market-lookup";
import { AsciiReceipt } from "./ascii-receipt";
import { postMarkets } from "@/lib/app/markets";
import { AssetMention, lookup, PostText, price, TokenMention } from "./token-mention";
import { saveProof } from "@/lib/app/proof";
import { api, ApiError } from "@/lib/app/api";
import { parseLink, type Mode } from "@/lib/app/check";
import { dayLong, dayTime, usd } from "@/lib/app/format";
import { actions, paymentFrom, useApp } from "@/lib/app/store";
import { receiptHref } from "@/lib/app/story";
import { useApi } from "@/lib/app/use-api";
import type { Coin, ParseResult, Parsed } from "@/lib/app/types";
import { cn } from "@/lib/utils";
import { CallerAvatar, CoinMark } from "./bits";
import { ServiceUnavailable } from "./states";
import { Btn, Card, Chip, Field, PageTitle, Segmented, Skeleton, Switch, TextArea } from "./ui";

type Phase = "idle" | "reading" | "result" | "down";

/** "2026-12-18 14:02" (UTC) to an ISO string. Null when it is not a real time. */
function toIso(v: string): string | null {
  const m = v.trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})$/);
  if (!m) return null;
  const t = Date.parse(`${m[1]}T${m[2]}:00Z`);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

export function NewCheck() {
  const router = useRouter();
  const pending = useApp(s => s.payment);
  const last = useApp(s => s.receipts.find(r => r.id === s.completedReceiptId) ?? s.receipts[0]);
  const memoAddress = useApp((s) => s.settings.memoAddress);
  const showUsd = useApp((s) => s.settings.showUsd);
  const [mode, setMode] = useState<Mode>("link");
  const [showPrices, setShowPrices] = useState(false);
  const [link, setLink] = useState("");
  const [text, setText] = useState("");
  const [shot, setShot] = useState<{ name: string; size: string } | null>(null);
  const [postedAt, setPostedAt] = useState("");
  const [readId, setReadId] = useState("");
  const [edited, setEdited] = useState<string[]>([]);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const quote = useApi("quote", api.quote);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<ParseResult | null>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [edit, setEdit] = useState<null | "coin" | "direction" | "target" | "deadline">(null);
  const [touched, setTouched] = useState(false);
  const runId = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const postLink = parseLink(link);
  const linkOk = postLink != null;
  const linkBad = touched && link.trim().length > 0 && !linkOk;

  // Wallets can return to /check instead of the original payment tab.
  // Only resume a confirmed order while the new form is untouched.
  useEffect(() => {
    if (!pending || phase !== "idle" || paying || link || text || shot || mode !== "link") return;
    let live = true;
    let busy = false;
    async function resume() {
      if (!pending || busy) return;
      busy = true;
      try {
        const order = await api.order(pending.id, pending.token);
        if (!live || order.status !== "confirmed") return;
        if (actions.confirmCheckout(pending.id, Number(order.received_zec), order.confirmations)) {
          router.replace("/check/making");
        }
      } catch {
        // The resume button still opens the payment screen with retry details.
      } finally {
        busy = false;
      }
    }
    void resume();
    window.addEventListener("focus", resume);
    const timer = pending.status !== "expired" && pending.expiresAt > Date.now()
      ? window.setInterval(resume, 5000) : undefined;
    return () => {
      live = false;
      window.removeEventListener("focus", resume);
      window.clearInterval(timer);
    };
  }, [pending, phase, paying, link, text, shot, mode, router]);

  async function run(m: Mode, input: string) {
    setPayError(null);
    const id = ++runId.current;
    setPhase("reading");
    setResult(null);
    setParsed(null);
    setEdit(null);
    setEdited([]);
    setReadError(null);
    const at = toIso(postedAt);
    if (m !== "link" && !at) {
      setPhase("idle");
      setReadError("Add the time the post went up, like 2026-12-18 14:02 (UTC).");
      return;
    }
    try {
      const res = await api.read(m === "link" ? { kind: "x_url", value: input } : { kind: m === "shot" ? "ocr_text" : "text", value: input, posted_at: at! });
      if (id !== runId.current) return;
      setResult(res);
      if (res.status === "found" || res.status === "ambiguous") {
        setParsed(res.parsed);
        setReadId(res.readId);
      }
      setPhase("result");
    } catch (e) {
      if (id !== runId.current) return;
      if (e instanceof ApiError && e.unavailable) return setPhase("down");
      setPhase("idle");
      setReadError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
    }
  }

  // Pasting a valid link reads it right away, like the design: no extra button.
  useEffect(() => {
    if (mode !== "link") return;
    if (!linkOk) {
      runId.current++;
      if (phase !== "idle") {
        setPhase("idle");
        setResult(null);
        setParsed(null);
      }
      return;
    }
    const t = setTimeout(() => void run("link", postLink.url), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [link, mode]);

  function switchMode(next: Mode) {
    runId.current++;
    setMode(next);
    setPhase("idle");
    setResult(null);
    setParsed(null);
    setEdit(null);
    setReadError(null);
  }

  function changeLink(value: string) {
    runId.current++;
    setLink(value);
    setPhase("idle");
    setResult(null);
    setParsed(null);
    setReadError(null);
  }

  function updateManualPost(value: string, field: "text" | "time") {
    if (field === "text") setText(value);
    else setPostedAt(value);
    switchMode(mode);
    setPayError(null);
  }

  const [publish, setPublish] = useState(false);

  /** Applies one edit from the "Check what we found" cells and remembers which field changed. */
  function change(next: Parsed, field: "direction" | "target" | "deadline") {
    setParsed(next);
    setEdited((e) => (e.includes(field) ? e : [...e, field]));
  }

  async function pay() {
    const evidence = result?.status === "none" ? result.record : undefined;
    if ((!parsed && !evidence) || paying) return;
    setPaying(true);
    setPayError(null);
    try {
      const order = parsed ? await api.createOrder({
        read_id: readId,
        confirmed: { coin: { symbol: parsed.coin.symbol, pair: parsed.coin.pair }, direction: parsed.direction, target_label: parsed.targetLabel, target_mult: String(parsed.targetMult), deadline: parsed.deadline },
        edited_fields: edited,
        publish,
        return_address: memoAddress || null,
      }) : await api.createOrder({ evidence: evidence! });
      actions.startCheckout(parsed ? { parsed, readId, edited, memoAddress, publish } : { kind: "evidence", publish: false }, paymentFrom(order));
      router.push("/check/pay");
    } catch (e) {
      if (e instanceof ApiError && e.unavailable) setPhase("down");
      else setPayError(e instanceof ApiError ? e.message : "Could not start the payment. Try again.");
    } finally {
      setPaying(false);
    }
  }

  if (phase === "down") return <ServiceUnavailable onRetry={() => void run(mode, mode === "link" ? (postLink?.url ?? link) : text)} />;

  const found = result?.status === "found" || result?.status === "ambiguous";
  const postRead = phase === "result" && (found || result?.status === "none");
  const unreadable = phase === "result" && result?.status === "unreadable";
  const canPay = (result?.status === "found" && !!parsed) || (result?.status === "none" && !!result.record);
  const unscored = result?.status === "none" ? result : undefined;

  return (
    <div>
      <PageTitle title="New check" sub="Check a crypto, meme coin or US stock prediction. Include a ticker and target, such as $BTC to $100,000 or $AAPL stock to $350. For DEX tokens, add the network and contract."
        action={pending ? <Btn size="sm" href={pending.status === "confirmed" ? "/check/making" : "/check/pay"}>
          {pending.status === "confirmed" ? "Open result" : "Resume payment"}
        </Btn> : last ? <Btn size="sm" variant="secondary" href={receiptHref(last)}>View receipt #{last.id}</Btn> : undefined}
      />
      <div className={`mt-8 grid items-start gap-6 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]`}>
        <Card className="min-w-0 p-6 sm:p-7">
          {/* step 1 */}
          {showPrices ? <h2 className="font-display text-[20px] font-bold text-white">Check a price</h2> : <StepHead n={1} title="Paste the post" done={postRead} />}
          <Segmented<Mode | "price">
            className="mt-5 max-w-full [&_button]:px-2 sm:[&_button]:px-4 max-sm:[&_svg]:hidden"
            label="How to check"
            value={showPrices ? "price" : mode}
            onChange={(next) => {
              setShowPrices(next === "price");
              if (next !== "price" && next !== mode) switchMode(next);
            }}
            options={[
              { value: "link", label: "Link", icon: <Link2 size={14} /> },
              { value: "text", label: "Text", icon: <Type size={14} /> },
              { value: "shot", label: "Screenshot", icon: <ImageIcon size={14} /> },
              { value: "price", label: "Price" },
            ]}
          />

          {showPrices ? (
            <MarketLookup key={unscored?.text ?? parsed?.text} text={unscored?.text ?? parsed?.text}
              symbols={unscored?.details?.symbols} contracts={unscored?.details?.contracts} />
          ) : <>
          {mode === "link" && (
            <div className="mt-5">
              <Field
                label="Link to the X post"
                placeholder="Paste a link to one X post"
                icon={<Link2 size={16} />}
                value={link}
                onChange={(e) => changeLink(e.target.value)}
                onBlur={() => setTouched(true)}
                status={linkBad || unreadable || result?.status === "invalid" ? "error" : postRead ? "ok" : "idle"}
                message={linkBad ? "Paste a link to one X post" : unreadable ? "We could not open this post" : postRead ? "Post loaded" : undefined}
              />
              {result?.status === "unreadable" ? (
                <div className="mt-4 rounded-2xl bg-[#2e1313]/60 p-4">
                  <p className="text-[14px] font-semibold text-white">The post may be deleted or private</p>
                  <p className="mt-1 text-[13px] text-mute">Paste the text or a screenshot instead.</p>
                  <div className="mt-3 flex gap-2">
                    <Btn size="sm" variant="secondary" onClick={() => switchMode("text")}>
                      Use text
                    </Btn>
                    <Btn size="sm" variant="secondary" onClick={() => switchMode("shot")}>
                      Use screenshot
                    </Btn>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => switchMode("shot")} className="mt-4 inline-flex items-start gap-2 text-left text-[13px] text-mute transition-colors hover:text-ink">
                  <Info size={14} className="text-dim" />
                  No link? Upload a screenshot of the post instead.
                </button>
              )}
            </div>
          )}

          {mode === "text" && (
            <div className="mt-5">
              <TextArea label="Text of the post" placeholder="Paste the text of one X post" value={text} onChange={(e) => updateManualPost(e.target.value, "text")} />
              <Field className="mt-4" label="Posted at (UTC)" placeholder="2026-12-18 14:02" value={postedAt} onChange={(e) => updateManualPost(e.target.value, "time")} />
              <Btn className="mt-4" disabled={!text.trim() || !postedAt.trim() || phase === "reading"} loading={phase === "reading"} onClick={() => void run("text", text)} iconRight={<ArrowRight size={16} />}>
                Read the post
              </Btn>
            </div>
          )}

          {mode === "shot" && (
            <div className="mt-5">
              {!shot ? (
                <button type="button" onClick={() => fileRef.current?.click()} className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl bg-surface-2 text-mute ring-1 ring-inset ring-dashed ring-white/15 transition-colors hover:bg-surface-3 hover:text-ink">
                  <Upload size={22} />
                  <span className="text-[14px] font-medium">Upload a screenshot of the post</span>
                  <span className="text-[12px] text-dim">PNG or JPG. The image stays on this device.</span>
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-surface-3 text-mute-2">
                      <ImageIcon size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium text-white">{shot.name}</p>
                      <p className="text-[12px] text-mute">{shot.size} · stays on this device</p>
                    </div>
                    <Btn size="sm" variant="ghost" onClick={() => { setShot(null); updateManualPost("", "text"); }}>
                      Replace
                    </Btn>
                  </div>
                  <TextArea label="Type the text shown in the screenshot" value={text} onChange={(e) => updateManualPost(e.target.value, "text")} />
                  <Field label="Posted at (UTC)" placeholder="2026-12-18 14:02" value={postedAt} onChange={(e) => updateManualPost(e.target.value, "time")} />
                  <Btn disabled={!text.trim() || !postedAt.trim() || phase === "reading"} loading={phase === "reading"} onClick={() => void run("shot", text)} iconRight={<ArrowRight size={16} />}>
                    Read the post
                  </Btn>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Screenshot file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setShot({ name: f.name, size: `${Math.max(1, Math.round(f.size / 1024))} KB` });
                }}
              />
            </div>
          )}

          {readError && <Notice title="We could not read this post" body={readError} />}

          <div className="my-7 h-px bg-white/[0.06]" />

          {/* step 2 */}
          <StepHead n={2} title="Check what we found" active={phase !== "idle"} badge={phase === "result" && result?.status === "found" ? <Chip tone="ok" icon={<CircleCheck size={12} />}>Found</Chip> : null} />
          <div className="mt-5 min-h-[120px]">
            <AnimatePresence mode="wait" initial={false}>
              {phase === "idle" && (
                <m.p key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[14px] text-dim">
                  We read the post as soon as you add it, then show the coin, direction, target and deadline here.
                </m.p>
              )}
              {phase === "reading" && <Reading key="reading" />}
              {phase === "result" && result && (
                <m.div key="result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {result.status === "invalid" && <Notice title="This is not a link to one post" body="Paste the full address of a single X post, like x.com/name/status/123…" />}
                  {result.status === "unreadable" && <Notice title="We could not open this post" body="The post may be deleted or private. Use the text or a screenshot instead." />}
                  {result.status === "none" && (
                    <NoCall
                      result={result}
                      onAnother={() => {
                        setLink("");
                        setText("");
                        setPhase("idle");
                        setResult(null);
                        setMode("link");
                      }}
                    />
                  )}
                  {result.status === "ambiguous" && parsed && (
                    <Ambiguous
                      result={result}
                      onPick={(coin) => {
                        setParsed({ ...result.parsed, coin });
                        setResult({ status: "found", parsed: { ...result.parsed, coin }, readId: result.readId, xVerified: result.xVerified });
                      }}
                      onNeither={() => setResult({ status: "none", caller: result.parsed.caller, text: result.parsed.text })}
                    />
                  )}
                  {result.status === "found" && parsed && <Found parsed={parsed} change={change} edit={edit} setEdit={setEdit} />}
                </m.div>
              )}
            </AnimatePresence>
          </div>

          {canPay && (
            <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
              {unscored && <div className="mb-4">
                <h3 className="text-[17px] font-semibold text-white">Get an evidence receipt</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-mute">Keep the post private and record its receipt hash on Zcash testnet. No prediction score or price target is needed.</p>
              </div>}
              <div className="flex items-center justify-between rounded-2xl bg-surface-2 px-5 py-4 text-[14px]">
                <span className="text-mute">You pay</span>
                <span className="font-semibold text-white">
                  {quote.data ? Number(quote.data.amount_zec) + " TAZ" : "See wallet request"}
                </span>
              </div>
              {!unscored && <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl bg-surface-2 px-5 py-4">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-white">Show on Explore</p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-mute">
                    {publish ? "Anyone can find this receipt and it counts in the caller's report card." : "Private. Only people with your link can open it. It is still written to the public ledger."}
                  </p>
                </div>
                <Switch checked={publish} onChange={setPublish} label="Show this receipt on Explore" />
              </div>}
              {payError && <p className="mt-4 text-[13px] text-down">{payError}</p>}
              <Btn size="lg" block className="mt-4" loading={paying} onClick={() => void pay()} iconRight={<ArrowRight size={16} />}>
                Pay with Address
              </Btn>
              <p className="mt-4 flex items-center gap-2 text-[12px] text-dim">
                <Lock size={13} />
                Get a fresh testnet address and QR code. No funds move until you send TAZ.
              </p>
            </m.div>
          )}
          </>}
        </Card>

        <aside aria-label="Receipt preview" className="min-w-0 lg:sticky lg:top-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-white">On your receipt</h2>
              <Chip icon={<span className="size-1.5 rounded-full bg-dim" />}>Live preview</Chip>
            </div>
            {parsed && found ? (
              <>
                <CallPreview parsed={parsed} verified={!!(result && "xVerified" in result && result.xVerified)} />
                {showUsd && <p className="mt-3 text-[12px] text-dim">Peak, low and result are calculated after payment.</p>}
              </>
            ) : unscored ? (
              <>
                <DraftPreview result={unscored} onPrices={() => setShowPrices(true)} onPay={() => void pay()} paying={paying} />
                {payError && <p role="alert" className="mt-3 text-sm text-down">{payError}</p>}
              </>
            ) : (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-[26px] border border-dashed border-white/10 bg-surface px-6 text-center">
                <AsciiReceipt active={phase === "reading"} />
                <p className="mt-5 text-[14px] font-semibold text-white">{phase === "reading" ? "Reading the post" : "Your receipt preview"}</p>
                <p className="mt-1.5 max-w-[260px] text-[13px] text-mute">Add a post to see the caller, target and deadline here.</p>
              </div>
            )}
        </aside>
      </div>
    </div>
  );
}

function StepHead({ n, title, done, active = true, badge }: { n: number; title: string; done?: boolean; active?: boolean; badge?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cn("grid size-7 place-items-center rounded-full text-[13px] font-bold", done || (active && n === 1) ? "bg-teal text-[#041314]" : active ? "bg-teal text-[#041314]" : "bg-surface-3 text-mute")}>{n}</span>
      <h2 className={cn("font-display text-[20px] font-bold tracking-[-0.02em]", active ? "text-white" : "text-mute")}>{title}</h2>
      {badge}
    </div>
  );
}

function Reading() {
  return (
    <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-live="polite">
      <p className="text-[16px] font-semibold text-white">Reading the post</p>
      <p className="mt-1 text-[13px] text-mute">Finding the token, direction, target and deadline.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[74px]" />
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 text-[12px] text-dim">
        <Eye size={13} />
        Looking for tickers, contract addresses and a price target.
      </p>
    </m.div>
  );
}

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-[#2e1313]/60 p-4">
      <CircleAlert size={18} className="mt-0.5 shrink-0 text-down" />
      <div>
        <p className="text-[14px] font-semibold text-white">{title}</p>
        <p className="mt-1 text-[13px] text-mute">{body}</p>
      </div>
    </div>
  );
}

function NoCall({ result, onAnother }: { result: Extract<ParseResult, { status: "none" }>; onAnother: () => void }) {
  const { caller, text, details } = result;
  return (
    <div>
      <h3 className="text-[18px] font-semibold text-white">Post detected</h3>
      <p className="mt-1 text-[14px] text-mute">{details?.message ?? "No measurable price target was found."}</p>
      <div className="mt-4 rounded-2xl bg-surface-2 px-4 py-3 text-[13px]">
        <p className="mb-1.5 text-dim">@{caller}</p>
        <p className="min-w-0 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-ink-2"><PostText text={text} /></p>
      </div>
      <MentionPrices result={result} />
      <div className="mt-5 flex flex-wrap gap-3">
        {result.record && <Btn variant="secondary" onClick={() => saveProof(result.record!)}>Download signed post · Free</Btn>}
        <Btn variant="secondary" onClick={onAnother}>
          Check another post
        </Btn>
      </div>
    </div>
  );
}

function Ambiguous({ result, onPick, onNeither }: { result: Extract<ParseResult, { status: "ambiguous" }>; onPick: (c: Coin) => void; onNeither: () => void }) {
  return (
    <div>
      <h3 className="text-[18px] font-semibold text-white">Which ZEC price did they mean?</h3>
      <p className="mt-1 text-[14px] text-mute">Two tokens use this ticker. Pick one. We price the call from that market.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {result.options.map((o) => (
          <li key={o.coin.pair}>
            <button type="button" onClick={() => onPick(o.coin)} className="flex w-full items-center gap-3 rounded-2xl bg-surface-2 p-4 text-left transition-[background-color,transform] hover:bg-surface-3 active:scale-[0.99]">
              <CoinMark symbol="ZEC" kind="native" size={40} />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold text-white">${o.coin.symbol} · Zcash</span>
                <span className="block text-[12px] text-mute">
                  {o.coin.pair} · {o.note}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-[14px] font-semibold text-white">{o.volume}</span>
                <span className="block text-[11px] text-dim">24h volume</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12px] text-dim">Volume at the time of the post. Price data by CoinGecko.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Btn onClick={() => onPick(result.options[0].coin)}>Use ZEC in USD</Btn>
        <Btn variant="ghost" onClick={onNeither}>
          Neither
        </Btn>
      </div>
    </div>
  );
}

type EditKey = "coin" | "direction" | "target" | "deadline";

function Found({ parsed, change, edit, setEdit }: { parsed: Parsed; change: (p: Parsed, field: "direction" | "target" | "deadline") => void; edit: EditKey | null; setEdit: (e: EditKey | null) => void }) {
  const meme = parsed.coin.kind === "meme";
  const setParsed = (p: Parsed) => change(p, (edit ?? "target") as "direction" | "target" | "deadline");
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-surface-2 px-4 py-3.5">
          <p className="text-[12px] text-mute">Coin</p>
          <p className="mt-1.5 text-[15px] font-semibold text-white"><AssetMention coin={parsed.coin} /> · {parsed.coin.venue || parsed.coin.name}</p>
          {parsed.coin.contract && <p className="mt-1 break-all font-mono text-xs text-mute">{parsed.coin.contract}</p>}
        </div>
        <Cell label="Direction" editing={edit === "direction"} onEdit={() => setEdit(edit === "direction" ? null : "direction")} editor={
          <Pick
            value={parsed.direction}
            options={[
              { value: "long", label: "Long, price goes up" },
              { value: "short", label: "Short, price goes down" },
            ]}
            onChange={(v) => {
              setParsed({ ...parsed, direction: v as "long" | "short" });
              setEdit(null);
            }}
          />
        }>
          {parsed.direction === "long" ? "Long, price goes up" : "Short, price goes down"}
        </Cell>
        <Cell label="Target" editing={edit === "target"} onEdit={() => setEdit(edit === "target" ? null : "target")} editor={
          <input
            autoFocus
            aria-label="Target"
            defaultValue={parsed.targetLabel}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const v = e.currentTarget.value.trim();
                const n = Number(v.replace(/[^0-9.]/g, ""));
                if (v && n > 0) setParsed({ ...parsed, targetLabel: v, targetMult: /x/i.test(v) || meme ? n : n / parsed.callPrice });
                setEdit(null);
              }
              if (e.key === "Escape") setEdit(null);
            }}
            className="mt-1 h-9 w-full rounded-lg bg-surface px-3 text-[14px] text-white outline-none ring-1 ring-inset ring-white/20 focus:ring-2 focus:ring-white"
          />
        }>
          {parsed.targetLabel}
        </Cell>
        <Cell label="Deadline" editing={edit === "deadline"} onEdit={() => setEdit(edit === "deadline" ? null : "deadline")} editor={
          <input
            autoFocus
            type="date"
            aria-label="Deadline"
            defaultValue={parsed.deadline.slice(0, 10)}
            min={parsed.postedAt.slice(0, 10)}
            onChange={(e) => e.target.value && setParsed({ ...parsed, deadline: new Date(`${e.target.value}T${parsed.deadline.slice(11, 19)}Z`).toISOString() })}
            onBlur={() => setEdit(null)}
            className="mt-1 h-9 w-full rounded-lg bg-surface px-3 text-[14px] text-white outline-none ring-1 ring-inset ring-white/20 [color-scheme:dark] focus:ring-2 focus:ring-white"
          />
        }>
          {dayLong(parsed.deadline)}
        </Cell>
      </div>

      {meme && (
        <>
          <dl className="mt-3 divide-y divide-white/[0.05] rounded-2xl bg-surface-2 px-4 text-[13px]">
            {[
              ["Where it trades", parsed.coin.venue],
              ["Contract", parsed.coin.contract],
              ["Bonding curve", parsed.coin.curve],
              ["Market cap at the post", parsed.coin.marketCap],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3">
                <dt className="text-mute">{k}</dt>
                <dd className={cn("text-right text-ink", k === "Contract" && "font-mono")}>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex gap-2 text-[12px] leading-relaxed text-warn">
            <Info size={14} className="mt-0.5 shrink-0" />
            Meme coins move fast and trade thin. We price the call from the first trade after the post, so the call price can be rough.
          </p>
        </>
      )}
      <p className="mt-3 text-[12px] text-dim">
        Read from the post at {dayTime(parsed.postedAt)} UTC. All times UTC. {meme ? "" : `Call price ${usd(parsed.callPrice)}.`}
      </p>
    </div>
  );
}

function Cell({ label, children, onEdit, editing, editor }: { label: string; children: React.ReactNode; onEdit: () => void; editing: boolean; editor: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-4 py-3.5">
      <div className="flex items-center justify-between text-[12px] text-mute">
        {label}
        <button type="button" onClick={onEdit} className="rounded px-1 text-ink-2 transition-colors hover:text-white">
          {editing ? "Done" : "Edit"}
        </button>
      </div>
      {editing ? editor : <p className="mt-1.5 text-[15px] font-semibold text-white">{children}</p>}
    </div>
  );
}

function Pick({ value, options, onChange }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <div className="mt-2 grid gap-1">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} className={cn("rounded-lg px-3 py-2 text-left text-[13px] transition-colors", value === o.value ? "bg-white/10 text-white" : "text-ink-2 hover:bg-white/[0.06]")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function MentionPrices({ result }: { result: Extract<ParseResult, { status: "none" }> }) {
  const found = postMarkets(result.text);
  const queries = [...new Set([...(result.details?.symbols ?? found.symbols).slice(0, 4), ...(result.details?.contracts ?? found.contracts).slice(0, 2)])];
  if (!queries.length) return null;
  return <div className="mt-5">
    <p className="text-[13px] text-mute">Current prices · USD</p>
    <div className="mt-1 divide-y divide-white/10">{queries.map((query) => <MentionPrice key={query} query={query} />)}</div>
  </div>;
}

function MentionPrice({ query }: { query: string }) {
  const { data, error, reload } = useApi(query, () => lookup(query));
  const contract = query.length >= 32;
  const matches = data?.prices.filter(item => contract || item.symbol.toUpperCase() === query) ?? [];
  const hit = query === "ZEC" ? matches.find(item => item.url.endsWith("/coins/zcash")) : matches[0];
  return <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-[14px]">
    {contract ? <span className="font-mono text-xs">CA · {query.slice(0, 5)}…{query.slice(-5)}</span> : <TokenMention label={"$" + query} />}
    {hit ? <a href={hit.url} target="_blank" rel="noreferrer" className="text-right hover:text-teal">
      <strong className="tabular-nums">{price.format(hit.usd)} ↗</strong>
      <span className="block text-xs text-mute">{hit.source}{hit.pair && " · " + hit.pair}{matches.length > 1 && query !== "ZEC" && " · multiple matches"}</span>
    </a> : error || data?.unavailable.length ? <button onClick={reload} className="text-teal">Retry price</button> :
      <span className="text-xs text-mute">{data ? "No exact market match" : "Checking…"}</span>}
  </div>;
}

function DraftPreview({ result, onPrices, onPay, paying }: { result: Extract<ParseResult, { status: "none" }>; onPrices: () => void; onPay: () => void; paying: boolean }) {
  const detected = postMarkets(result.text);
  const record = result.record;
  const history = record?.body.zec_usd;
  const symbols = result.details?.symbols ?? detected.symbols;
  const contracts = result.details?.contracts ?? detected.contracts;
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3">
        <CallerAvatar name={result.caller} size={40} />
        <span className="truncate text-[15px] font-semibold text-white">@{result.caller}</span>
        <Chip className="ml-auto">{record ? "Signed post" : "Draft"}</Chip>
      </div>
      <dl className="mt-5 divide-y divide-white/5 text-[13px]">
        <div className="flex items-start justify-between gap-4 py-3">
          <dt className="text-mute">Coins</dt>
          <dd className="flex flex-wrap justify-end gap-3">
            {symbols.length ? symbols.map((symbol, i) => <TokenMention key={symbol} label={"$" + symbol} eager={i < 4} />) : "Unspecified"}
          </dd>
        </div>
        {contracts.map((address) => (
          <div key={address} className="py-3">
            <dt className="text-mute">Contract in post</dt>
            <dd className="mt-1 break-all font-mono text-[12px] text-ink-2">{address}</dd>
          </div>
        ))}
        {record && <>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-mute">Source</dt>
            <dd>{record.body.post_url ? <a className="text-teal" href={record.body.post_url} target="_blank" rel="noreferrer">X post ↗</a> : "User-provided text"}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-mute">Posted</dt><dd>{dayTime(record.body.posted_at)}</dd></div>
          {history && <div className="space-y-2 py-3">
            <dt className="text-mute">ZEC/USD · CoinGecko</dt>
            {[history.first, history.last].map(p => <dd key={p.at} className="flex justify-between gap-2"><span>{dayTime(p.at)}</span><strong>{price.format(Number(p.usd))}</strong></dd>)}
          </div>}
          <div className="py-3"><dt className="text-mute">SHA-256</dt><dd className="mt-1 break-all font-mono text-xs">{record.sha256}</dd></div>
        </>}
      </dl>
      <p className="mt-3 text-[13px] text-mute">{record ? "Download the signed post for free or pay for a private evidence receipt with a public hash on Zcash testnet." : "Read the post again to get a signed record."}</p>
      {record && <Btn block className="mt-4" loading={paying} onClick={onPay} iconRight={<ArrowRight size={16} />}>Pay with Address</Btn>}
      <Btn size="sm" variant="secondary" className="mt-4" onClick={onPrices}>Check token prices</Btn>
    </Card>
  );
}

function CallPreview({ parsed, verified }: { parsed: Parsed; verified: boolean }) {
  const meme = parsed.coin.kind === "meme";
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3">
        <CallerAvatar name={parsed.caller} size={40} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-white">@{parsed.caller}</p>
          <p className="text-[12px] text-mute">{verified ? "Verified on X · " : ""}{dayTime(parsed.postedAt)} UTC</p>
        </div>
      </div>
      <p className="mt-5 text-[15px] leading-relaxed text-ink">“<PostText text={parsed.text} coin={parsed.coin} />”</p>
      <dl className="mt-5 divide-y divide-white/[0.05] text-[13px]">
        {[
          ["Asset", parsed.coin.pair],
          ["Price source", parsed.coin.venue || "CoinGecko"],
          ["Direction", parsed.direction === "long" ? "Long" : "Short"],
          ["Target", parsed.targetLabel],
          ["Deadline", dayLong(parsed.deadline)],
          ["Call price", meme ? `${parsed.callPrice} ZEC` : usd(parsed.callPrice)],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2.5">
            <dt className="text-mute">{k}</dt>
            <dd className="text-right text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

