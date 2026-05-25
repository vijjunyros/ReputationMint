import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#4ade80";

const ABI = [
  { name: "mint", type: "function", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "reason", type: "string" }, { name: "category", type: "string" }], outputs: [] },
  { name: "getToken", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "id", type: "uint256" }, { name: "from", type: "address" }, { name: "to", type: "address" }, { name: "reason", type: "string" }, { name: "category", type: "string" }, { name: "mintedAt", type: "uint256" }] }] },
  { name: "getMyTokens", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getTokensFor", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { name: "getLeaders", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address[]" }, { type: "uint256[]" }] },
  { name: "totalTokens", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

const CATEGORIES = ["Builder", "Helper", "Educator", "Innovator", "Community", "Bug Hunter", "Other"];

type Token = { id: bigint; from: string; to: string; reason: string; category: string; mintedAt: bigint };

function TokenCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getToken", args: [id] });
  if (!data) return null;
  const t = data as Token;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ padding: "2px 10px", borderRadius: 12, background: ACCENT + "22", color: ACCENT, fontSize: 12, fontWeight: 700 }}>{t.category}</span>
        <span style={{ fontSize: 11, color: "#64748b" }}>{new Date(Number(t.mintedAt) * 1000).toLocaleDateString()}</span>
      </div>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.reason}</div>
      <div style={{ fontSize: 12, color: "#64748b" }}>From: {t.from.slice(0, 12)}...</div>
    </div>
  );
}

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"my" | "leaderboard" | "mint" | "lookup">("my");
  const [form, setForm] = useState({ to: "", reason: "", category: "Builder" });
  const [lookupAddr, setLookupAddr] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myTokens } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyTokens" });
  const { data: leaders } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLeaders" });
  const { data: lookupTokens } = useReadContract({ address: ADDR, abi: ABI, functionName: "getTokensFor", args: [lookupAddr as `0x${string}`] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalTokens" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🏆 ReputationMint</div><div style={{ fontSize: 13, color: "#64748b" }}>Mint reputation tokens on-chain • {total?.toString() ?? 0} tokens</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to mint reputation</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "my")} onClick={() => setTab("my")}>My Rep</button>
            <button style={s.tab(tab === "leaderboard")} onClick={() => setTab("leaderboard")}>Leaderboard</button>
            <button style={s.tab(tab === "lookup")} onClick={() => setTab("lookup")}>Lookup</button>
            <button style={s.tab(tab === "mint")} onClick={() => setTab("mint")}>Mint</button>
          </div>
          {tab === "my" && (
            <div>
              <div style={{ ...s.card, background: "#0f172a", marginBottom: 16, display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ fontSize: 36, fontWeight: 700, color: ACCENT }}>{(myTokens as bigint[])?.length ?? 0}</div>
                <div><div style={{ fontSize: 12, color: "#64748b" }}>Reputation Tokens Received</div><div style={{ fontSize: 13, color: "#94a3b8" }}>Your on-chain reputation</div></div>
              </div>
              {(myTokens as bigint[])?.length ? (myTokens as bigint[]).map(id => <TokenCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No reputation tokens yet</div>}
            </div>
          )}
          {tab === "leaderboard" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Top Contributors</div>
              {leaders && (leaders as [string[], bigint[]])[0].map((addr, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #1e2533" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 18, fontWeight: 700, color: i < 3 ? ACCENT : "#64748b", width: 24 }}>{i + 1}</span>
                    <span style={{ fontSize: 13, color: "#94a3b8" }}>{addr.slice(0, 14)}...</span>
                  </div>
                  <span style={{ color: ACCENT, fontWeight: 700 }}>{(leaders as [string[], bigint[]])[1][i].toString()} pts</span>
                </div>
              ))}
            </div>
          )}
          {tab === "lookup" && (
            <div>
              <div style={{ ...s.card, marginBottom: 16 }}>
                <label style={s.label}>Lookup Address</label>
                <input style={{ ...s.input, marginBottom: 0 }} value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x..." />
              </div>
              {lookupAddr.startsWith("0x") && lookupAddr.length === 42 && (lookupTokens as bigint[])?.map(id => <TokenCard key={id.toString()} id={id} />)}
            </div>
          )}
          {tab === "mint" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Mint Reputation Token</div>
              <label style={s.label}>Recipient Address</label>
              <input style={s.input} value={form.to} onChange={e => setForm({ ...form, to: e.target.value })} placeholder="0x..." />
              <label style={s.label}>Reason</label>
              <input style={s.input} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Why do they deserve this?" />
              <label style={s.label}>Category</label>
              <select style={s.input} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "mint", args: [form.to as `0x${string}`, form.reason, form.category] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Minting..." : "Mint Reputation 🏆"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
