import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "startPrice", type: "uint256" }, { name: "duration", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "bid", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "settle", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getAuction", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "seller", type: "address" }, { name: "title", type: "string" }, { name: "startPrice", type: "uint256" }, { name: "highestBid", type: "uint256" }, { name: "highestBidder", type: "address" }, { name: "endAt", type: "uint256" }, { name: "settled", type: "bool" }] },
  { name: "totalAuctions", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getMySales", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: "#f59e0b" },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? "#f59e0b" : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: "#f59e0b", color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};
function AuctionCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAuction", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  const [bidAmt, setBidAmt] = useState("0.01");
  if (!data) return null;
  const [seller, title, startPrice, highestBid, highestBidder, endAt, settled] = data as [string, string, bigint, bigint, string, bigint, boolean];
  const ended = Date.now() / 1000 >= Number(endAt);
  const isSeller = seller.toLowerCase() === address?.toLowerCase();
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>🔨 {title}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: settled ? "#1e2533" : ended ? "#f59e0b22" : "#15803d22", color: settled ? "#64748b" : ended ? "#f59e0b" : "#4ade80" }}>{settled ? "Settled" : ended ? "Ended" : "Live"}</span>
      </div>
      <div style={{ display: "flex", gap: 16, marginBottom: 10 }}>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Start</div><div style={{ fontWeight: 700 }}>{formatEther(startPrice)} ETH</div></div>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Top Bid</div><div style={{ color: "#f59e0b", fontWeight: 700 }}>{formatEther(highestBid)} ETH</div></div>
      </div>
      {highestBidder !== "0x0000000000000000000000000000000000000000" && <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Leader: {highestBidder.slice(0, 14)}...</div>}
      {!ended && !settled && <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input type="number" style={{ ...s.input, marginBottom: 0, width: 120 }} value={bidAmt} onChange={e => setBidAmt(e.target.value)} step="0.001" />
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "bid", args: [id], value: parseEther(bidAmt || "0") })} disabled={isPending || isLoading}>Bid</button>
      </div>}
      {ended && !settled && isSeller && <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "settle", args: [id] })} disabled={isPending || isLoading}>Settle</button>}
    </div>
  );
}
export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"browse" | "mine" | "create">("browse");
  const [form, setForm] = useState({ title: "", startPrice: "0.01", duration: "86400" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: mySales } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMySales" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalAuctions" });
  const allIds = total ? Array.from({ length: Number(total) }, (_, i) => BigInt(i)) : [];
  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🔨 GridAuction</div><div style={{ fontSize: 13, color: "#64748b" }}>On-chain auctions • {total?.toString() ?? 0} auctions</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to bid or create</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "browse")} onClick={() => setTab("browse")}>Browse</button>
            <button style={s.tab(tab === "mine")} onClick={() => setTab("mine")}>Mine</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create</button>
          </div>
          {tab === "browse" && <div>{allIds.length ? [...allIds].reverse().map(id => <AuctionCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No auctions yet</div>}</div>}
          {tab === "mine" && <div>{(mySales as bigint[])?.length ? (mySales as bigint[]).map(id => <AuctionCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No auctions created</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create Auction</div>
              <label style={s.label}>Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Rare NFT, Service, Item..." />
              <label style={s.label}>Start Price (ETH)</label>
              <input type="number" style={s.input} value={form.startPrice} onChange={e => setForm({ ...form, startPrice: e.target.value })} step="0.001" />
              <label style={s.label}>Duration (seconds)</label>
              <input type="number" style={s.input} value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} />
              <button style={{ ...s.btn, opacity: isPending || confirming ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.title, parseEther(form.startPrice || "0"), BigInt(form.duration || "86400")] })} disabled={isPending || confirming}>{isPending || confirming ? "Creating..." : "Create Auction 🔨"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
