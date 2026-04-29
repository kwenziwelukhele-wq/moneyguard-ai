import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "moneyguard_ai_user_ready_v2";

const defaultCategories = [
  { id: "food", name: "Food", limit: 8000, spent: 0, keywords: ["food", "lunch", "dinner", "breakfast", "coffee", "tea", "7-11", "711", "family mart", "restaurant", "meal", "snack", "groceries"] },
  { id: "transport", name: "Transport", limit: 3000, spent: 0, keywords: ["taxi", "uber", "bus", "train", "hsr", "mrt", "transport", "gas", "scooter", "fuel"] },
  { id: "nightlife", name: "Nightlife", limit: 6000, spent: 0, keywords: ["drinks", "club", "bar", "party", "beer", "whisky", "nightlife", "event", "wine", "shots"] },
  { id: "rent", name: "Rent", limit: 10000, spent: 0, keywords: ["rent", "house", "apartment", "room"] },
  { id: "shopping", name: "Shopping", limit: 3000, spent: 0, keywords: ["shopping", "clothes", "shoes", "shop", "online", "momo", "shopee", "buy", "bought"] },
  { id: "subscriptions", name: "Subscriptions", limit: 1000, spent: 0, keywords: ["netflix", "spotify", "subscription", "icloud", "youtube", "gym", "membership"] },
];

function makeId(name) {
  return String(name || "category").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") + "-" + Date.now().toString(36);
}

function currency(n) {
  return `NT$${Math.max(0, Math.round(Number(n) || 0)).toLocaleString()}`;
}

function signedCurrency(n) {
  const value = Math.round(Number(n) || 0);
  return `${value < 0 ? "-" : ""}NT$${Math.abs(value).toLocaleString()}`;
}

function todayLabel() {
  return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function categoryLabel(category) {
  return category?.name || "Other";
}

function detectExpense(text, categories) {
  const amountMatch = String(text).replace(/,/g, "").match(/\d+/);
  if (!amountMatch) return null;
  const amount = Number(amountMatch[0]);
  const lower = String(text).toLowerCase();
  let matchedCategory = categories[0] || null;
  let bestScore = 0;

  categories.forEach((category) => {
    const nameMatch = lower.includes(String(category.name).toLowerCase()) ? 2 : 0;
    const keywordScore = (category.keywords || []).filter((word) => lower.includes(String(word).toLowerCase())).length;
    const score = nameMatch + keywordScore;
    if (score > bestScore) {
      bestScore = score;
      matchedCategory = category;
    }
  });

  return { amount, categoryId: matchedCategory?.id || "uncategorized" };
}

function getRiskLevel(percent) {
  if (percent >= 100) return "over";
  if (percent >= 85) return "danger";
  if (percent >= 65) return "warning";
  return "safe";
}

function getRiskBadge(percent) {
  const risk = getRiskLevel(percent);
  if (risk === "over") return "🚨 Over";
  if (risk === "danger") return "⚠️ Danger";
  if (risk === "warning") return "🟡 Watch";
  return "🟢 Safe";
}

function aiReply({ category, amount, categories, totalBudget, debtGoal, debtPaid, userName }) {
  const catSpent = category?.spent || 0;
  const catBudget = category?.limit || 1;
  const percent = (catSpent / catBudget) * 100;
  const risk = getRiskLevel(percent);
  const left = catBudget - catSpent;
  const totalSpent = categories.reduce((sum, item) => sum + (item.spent || 0), 0);
  const totalLeft = totalBudget - totalSpent;
  const name = userName ? `${userName}, ` : "";
  const label = categoryLabel(category);

  if (risk === "over") return `${name}logged ❌ ${currency(amount)} under ${label}. You are over your ${label} limit by ${currency(Math.abs(left))}. Debt Pressure Mode is active. No more spending in this category until you recover.`;
  if (risk === "danger") return `${name}logged ⚠️ ${currency(amount)} under ${label}. ${label} is now at ${Math.round(percent)}%. You only have ${currency(left)} left. Keep the next decision small.`;
  if (risk === "warning") return `${name}logged ✅ ${currency(amount)} under ${label}. You're at ${Math.round(percent)}% of your ${label} limit. Slow down before it becomes expensive.`;

  const debtGap = Math.max(0, debtGoal - debtPaid);
  const suggestion = totalLeft > 2000 && debtGap > 0 ? ` Suggested move: keep spending controlled and push ${currency(Math.min(1000, debtGap))} toward debt this week.` : "";
  return `${name}logged ✅ ${currency(amount)} under ${label}. ${label} is at ${Math.round(percent)}%. You're still safe.${suggestion}`;
}

function runLogicTests() {
  const testCategories = defaultCategories;
  const lunch = detectExpense("Spent 300 lunch", testCategories);
  const drinks = detectExpense("500 drinks", testCategories);
  const comma = detectExpense("spent 1,200 taxi", testCategories);
  const custom = detectExpense("spent 900 dating", [{ id: "dating", name: "Dating", limit: 2000, spent: 0, keywords: ["dating"] }]);
  return [
    { name: "Detect lunch as food", pass: lunch?.categoryId === "food" && lunch?.amount === 300 },
    { name: "Detect drinks as nightlife", pass: drinks?.categoryId === "nightlife" && drinks?.amount === 500 },
    { name: "Detect comma amount", pass: comma?.amount === 1200 },
    { name: "Detect custom category", pass: custom?.categoryId === "dating" },
    { name: "Risk level over budget", pass: getRiskLevel(101) === "over" },
    { name: "Currency never shows negative", pass: currency(-500) === "NT$0" },
  ];
}

const Icon = ({ children, size = 20, className = "" }) => <span className={`inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }} aria-hidden="true">{children}</span>;
const SendIcon = (props) => <Icon {...props}>➤</Icon>;
const ShieldIcon = (props) => <Icon {...props}>🛡️</Icon>;
const WalletIcon = (props) => <Icon {...props}>💳</Icon>;
const TargetIcon = (props) => <Icon {...props}>🎯</Icon>;
const TrendIcon = (props) => <Icon {...props}>📉</Icon>;
const SettingsIcon = (props) => <Icon {...props}>⚙️</Icon>;
const FlameIcon = (props) => <Icon {...props}>🔥</Icon>;
const BotIcon = (props) => <Icon {...props}>🤖</Icon>;
const UserIcon = (props) => <Icon {...props}>👤</Icon>;
const HistoryIcon = (props) => <Icon {...props}>🧾</Icon>;

function Card({ children, className = "" }) { return <div className={`rounded-3xl bg-white ${className}`}>{children}</div>; }
function Button({ children, className = "", variant = "primary", ...props }) {
  const styles = variant === "secondary" ? "bg-zinc-100 text-zinc-950 hover:bg-zinc-200" : variant === "danger" ? "bg-red-600 text-white hover:bg-red-700" : "bg-black text-white hover:opacity-90";
  return <button className={`rounded-2xl px-4 py-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`} {...props}>{children}</button>;
}
function TextInput({ className = "", ...props }) { return <input className={`w-full rounded-2xl border border-zinc-200 bg-white px-4 py-2 outline-none focus:border-black ${className}`} {...props} />; }
function ProgressBar({ value }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  return <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200"><div className="h-full rounded-full bg-black transition-all" style={{ width: `${safeValue}%` }} /></div>;
}
function loadSavedState() { try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; } }

export default function MoneyGuardAI() {
  const saved = typeof window !== "undefined" ? loadSavedState() : null;
  const [isOnboarded, setIsOnboarded] = useState(saved?.isOnboarded || false);
  const [active, setActive] = useState("chat");
  const [userName, setUserName] = useState(saved?.userName || "");
  const [monthlyIncome, setMonthlyIncome] = useState(saved?.monthlyIncome || 0);
  const [totalBudget, setTotalBudget] = useState(saved?.totalBudget || 30000);
  const [categories, setCategories] = useState(saved?.categories || defaultCategories);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryLimit, setNewCategoryLimit] = useState(1000);
  const [newCategoryKeywords, setNewCategoryKeywords] = useState("");
  const [input, setInput] = useState("");
  const [debtTotal, setDebtTotal] = useState(saved?.debtTotal ?? 0);
  const [debtGoal, setDebtGoal] = useState(saved?.debtGoal ?? 5000);
  const [debtPaid, setDebtPaid] = useState(saved?.debtPaid ?? 0);
  const [transactions, setTransactions] = useState(saved?.transactions || []);
  const [messages, setMessages] = useState(saved?.messages || [{ role: "ai", text: "Welcome. I’m your spending guardrail. Log expenses like: Spent 300 lunch, 500 drinks, Paid 1000 debt, or ask: Can I spend 1000 tonight?" }]);

  const tests = useMemo(() => runLogicTests(), []);
  const allTestsPassed = tests.every((test) => test.pass);

  useEffect(() => {
    const state = { isOnboarded, userName, monthlyIncome, totalBudget, categories, debtTotal, debtGoal, debtPaid, transactions, messages };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [isOnboarded, userName, monthlyIncome, totalBudget, categories, debtTotal, debtGoal, debtPaid, transactions, messages]);

  const totalSpent = useMemo(() => categories.reduce((sum, item) => sum + (Number(item.spent) || 0), 0), [categories]);
  const totalLeft = totalBudget - totalSpent;
  const totalPercent = Math.min(100, (totalSpent / Math.max(1, totalBudget)) * 100);
  const debtProgress = Math.min(100, (debtPaid / Math.max(1, debtGoal)) * 100);
  const nightlifeCategory = categories.find((item) => item.name.toLowerCase().includes("night") || item.id === "nightlife");
  const nightlifePenalty = nightlifeCategory ? Math.max(0, (nightlifeCategory.spent || 0) - (nightlifeCategory.limit || 0)) / 100 : 0;
  const score = Math.max(20, Math.round(100 - totalPercent / 1.2 - nightlifePenalty + Math.min(10, debtProgress / 10)));
  const safeToday = Math.max(0, Math.floor(totalLeft / 14));
  const streak = score > 75 ? 4 : score > 55 ? 2 : 1;

  const completeOnboarding = () => {
    setIsOnboarded(true);
    setMessages([{ role: "ai", text: `You're set${userName ? `, ${userName}` : ""}. I’ll track your custom limits, warn you before overspending, and push debt repayment when you have extra money.` }]);
  };

  const addTransaction = ({ type, amount, categoryId, categoryName, note }) => setTransactions((items) => [{ id: Date.now(), date: todayLabel(), type, amount, categoryId, categoryName, note }, ...items].slice(0, 50));
  const updateCategory = (id, updates) => setCategories((items) => items.map((item) => item.id === id ? { ...item, ...updates } : item));
  const deleteCategory = (id) => {
    if (categories.length <= 1) return;
    const category = categories.find((item) => item.id === id);
    setCategories((items) => items.filter((item) => item.id !== id));
    setMessages((items) => [...items, { role: "ai", text: `${category?.name || "Category"} was removed. Future spending will be matched to your remaining categories.` }]);
  };
  const addCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    const keywords = newCategoryKeywords.split(",").map((word) => word.trim().toLowerCase()).filter(Boolean);
    setCategories((items) => [...items, { id: makeId(name), name, limit: Number(newCategoryLimit) || 0, spent: 0, keywords: keywords.length ? keywords : [name.toLowerCase()] }]);
    setNewCategoryName(""); setNewCategoryLimit(1000); setNewCategoryKeywords("");
  };

  const sendMessage = () => {
    if (!input.trim()) return;
    const text = input.trim();
    setMessages((m) => [...m, { role: "user", text }]);
    const lower = text.toLowerCase();
    let reply = "I can help with that. Try: Spent 300 lunch, 500 drinks, Paid 1000 debt, or Can I spend 1000 tonight?";

    if (lower.includes("can i spend") || (lower.includes("spend") && lower.includes("tonight"))) {
      const amount = Number((text.replace(/,/g, "").match(/\d+/) || [0])[0]);
      const nightlifeLeft = nightlifeCategory ? nightlifeCategory.limit - nightlifeCategory.spent : safeToday;
      reply = (amount > nightlifeLeft || amount > safeToday)
        ? `Not recommended ⚠️ Your safe limit is around ${currency(Math.max(0, Math.min(nightlifeLeft, safeToday)))}. Better move: reduce the plan and push extra money toward debt.`
        : `Allowed ✅ You can spend up to ${currency(amount)} and still stay inside your limits. Keep it there — no upgrades after the first drink.`;
    } else if (lower.includes("paid") && lower.includes("debt")) {
      const amount = Number((text.replace(/,/g, "").match(/\d+/) || [0])[0]);
      setDebtPaid((v) => v + amount); setDebtTotal((v) => Math.max(0, v - amount));
      addTransaction({ type: "debt", amount, categoryId: "debt", categoryName: "Debt", note: text });
      reply = `Debt payment logged 💪 You paid ${currency(amount)}. Your balance dropped and your discipline score is protected.`;
    } else if (lower.includes("salary") || lower.includes("income")) {
      const amount = Number((text.replace(/,/g, "").match(/\d+/) || [0])[0]);
      setMonthlyIncome(amount); addTransaction({ type: "income", amount, categoryId: "income", categoryName: "Income", note: text });
      reply = `Income logged ✅ Monthly income set to ${currency(amount)}. Now keep spending under ${currency(totalBudget)} and attack the debt target.`;
    } else if (lower.includes("didn’t spend") || lower.includes("did not spend") || lower.includes("no spend")) {
      reply = `Big win 🔥 No-spend day protected. Streak: ${streak + 1} days. Suggested move: send ${currency(300)} to debt or keep it as emergency cash.`;
    } else {
      const detected = detectExpense(text, categories);
      if (detected) {
        let updatedCategory = null;
        const nextCategories = categories.map((item) => item.id !== detected.categoryId ? item : (updatedCategory = { ...item, spent: (Number(item.spent) || 0) + detected.amount }));
        setCategories(nextCategories);
        addTransaction({ type: "expense", amount: detected.amount, categoryId: detected.categoryId, categoryName: categoryLabel(updatedCategory), note: text });
        reply = aiReply({ category: updatedCategory, amount: detected.amount, categories: nextCategories, totalBudget, debtGoal, debtPaid, userName });
      }
    }
    setTimeout(() => setMessages((m) => [...m, { role: "ai", text: reply }]), 120);
    setInput("");
  };

  const resetMonth = () => { setCategories((items) => items.map((item) => ({ ...item, spent: 0 }))); setDebtPaid(0); setTransactions([]); setMessages([{ role: "ai", text: "New month started ✅ Your spending has been reset. Your custom categories and limits are still saved." }]); };
  const resetEverything = () => { localStorage.removeItem(STORAGE_KEY); setIsOnboarded(false); setActive("chat"); setUserName(""); setMonthlyIncome(0); setTotalBudget(30000); setCategories(defaultCategories); setDebtTotal(0); setDebtGoal(5000); setDebtPaid(0); setTransactions([]); setMessages([{ role: "ai", text: "Welcome. I’m your spending guardrail. Log expenses like: Spent 300 lunch, 500 drinks, Paid 1000 debt, or ask: Can I spend 1000 tonight?" }]); };

  const NavButton = ({ id, icon: NavIcon, label }) => <button onClick={() => setActive(id)} className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs transition ${active === id ? "bg-black text-white" : "text-zinc-500 hover:bg-zinc-100"}`}><NavIcon size={18} />{label}</button>;

  if (!isOnboarded) return <div className="min-h-screen bg-zinc-100 p-4 text-zinc-950"><div className="mx-auto max-w-md space-y-4"><div className="rounded-3xl bg-black p-6 text-white shadow-xl"><div className="mb-4 text-4xl">🛡️</div><p className="text-sm text-zinc-300">MoneyGuard AI</p><h1 className="text-3xl font-bold">Set your guardrails.</h1><p className="mt-2 text-sm text-zinc-300">Track spending fast, avoid overspending, and push extra money toward debt.</p></div><Card className="shadow-xl"><div className="space-y-4 p-5"><div><label className="text-sm font-semibold">Your name</label><TextInput value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="Kwenzie" /></div><div><label className="text-sm font-semibold">Monthly income</label><TextInput type="number" value={monthlyIncome || ""} onChange={(e) => setMonthlyIncome(Number(e.target.value))} placeholder="62000" /></div><div><label className="text-sm font-semibold">Total monthly spending limit</label><TextInput type="number" value={totalBudget} onChange={(e) => setTotalBudget(Number(e.target.value))} /></div><div><label className="text-sm font-semibold">Total debt balance</label><TextInput type="number" value={debtTotal || ""} onChange={(e) => setDebtTotal(Number(e.target.value))} placeholder="120000" /></div><div><label className="text-sm font-semibold">Monthly debt payment goal</label><TextInput type="number" value={debtGoal} onChange={(e) => setDebtGoal(Number(e.target.value))} /></div><Button className="w-full py-3" onClick={completeOnboarding}>Build My Guardrail</Button><p className="text-center text-xs text-zinc-500">Your data is saved only in this browser for now.</p></div></Card></div></div>;

  return <div className="min-h-screen bg-zinc-100 p-4 pb-28 text-zinc-950"><div className="mx-auto max-w-md"><div className="mb-4 rounded-3xl bg-black p-5 text-white shadow-xl"><div className="flex items-center justify-between"><div><p className="text-sm text-zinc-300">MoneyGuard AI</p><h1 className="text-2xl font-bold">{userName ? `${userName}'s Guardrail` : "Your Guardrail"}</h1><p className="mt-1 text-sm text-zinc-300">Safe today: {currency(safeToday)} • Score: {score}/100</p></div><ShieldIcon size={36} /></div></div>{!allTestsPassed && <div className="mb-4 rounded-2xl bg-red-100 p-3 text-sm text-red-800">Developer checks failed. Review app logic.</div>}
    {active === "chat" && <Card className="h-[620px] border-0 shadow-xl"><div className="flex h-full flex-col p-4"><div className="mb-3 grid grid-cols-2 gap-2"><div className="rounded-2xl bg-zinc-100 p-3"><p className="text-xs text-zinc-500">Money left</p><p className="font-bold">{currency(totalLeft)}</p></div><div className="rounded-2xl bg-zinc-100 p-3"><p className="text-xs text-zinc-500">Debt goal</p><p className="font-bold">{currency(Math.max(0, debtGoal - debtPaid))}</p></div></div><div className="flex-1 space-y-3 overflow-y-auto rounded-2xl bg-zinc-50 p-3">{messages.map((msg, i) => <div key={`${msg.role}-${i}`} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>{msg.role === "ai" && <BotIcon className="mt-2 text-zinc-500" size={22} />}<div className={`max-w-[80%] rounded-2xl p-3 text-sm ${msg.role === "user" ? "bg-black text-white" : "bg-white shadow"}`}>{msg.text}</div>{msg.role === "user" && <UserIcon className="mt-2 text-zinc-500" size={22} />}</div>)}</div><div className="mt-3 flex gap-2"><TextInput value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendMessage()} placeholder="Spent 300 lunch..." /><Button onClick={sendMessage} className="px-3"><SendIcon size={20} /></Button></div></div></Card>}
    {active === "dashboard" && <div className="space-y-4"><Card className="border-0 shadow-xl"><div className="p-5"><p className="text-sm text-zinc-500">Money left this month</p><h2 className="text-3xl font-bold">{signedCurrency(totalLeft)}</h2><div className="mt-4"><ProgressBar value={totalPercent} /></div><p className="mt-2 text-sm text-zinc-500">Spent {currency(totalSpent)} / {currency(totalBudget)} • {getRiskBadge(totalPercent)}</p></div></Card><div className="grid grid-cols-2 gap-3"><Card className="shadow"><div className="p-4"><WalletIcon /><p className="mt-2 text-xs text-zinc-500">Safe today</p><p className="text-xl font-bold">{currency(safeToday)}</p></div></Card><Card className="shadow"><div className="p-4"><FlameIcon /><p className="mt-2 text-xs text-zinc-500">Streak</p><p className="text-xl font-bold">{streak} days</p></div></Card><Card className="shadow"><div className="p-4"><TargetIcon /><p className="mt-2 text-xs text-zinc-500">Debt paid</p><p className="text-xl font-bold">{currency(debtPaid)}</p></div></Card><Card className="shadow"><div className="p-4"><TrendIcon /><p className="mt-2 text-xs text-zinc-500">Score</p><p className="text-xl font-bold">{score}/100</p></div></Card></div><Card className="shadow"><div className="space-y-3 p-4"><h2 className="font-bold">Category Guardrails</h2>{categories.map((category) => { const percent = ((category.spent || 0) / Math.max(1, category.limit || 1)) * 100; return <div key={category.id}><div className="mb-1 flex justify-between text-sm"><span>{category.name}</span><span>{currency(category.spent)} / {currency(category.limit)}</span></div><ProgressBar value={percent} /></div>; })}</div></Card></div>}
    {active === "debt" && <Card className="border-0 shadow-xl"><div className="space-y-5 p-5"><div><p className="text-sm text-zinc-500">Debt balance</p><h2 className="text-3xl font-bold">{currency(debtTotal)}</h2></div><ProgressBar value={debtProgress} /><p className="text-sm text-zinc-500">This month: {currency(debtPaid)} / {currency(debtGoal)}</p><div className="rounded-2xl bg-zinc-100 p-4 text-sm">Recommended move: Pay {currency(Math.min(1500, Math.max(0, debtGoal - debtPaid)))} toward debt this week and keep {currency(500)} as safe-to-spend.</div><Button className="w-full" onClick={() => { const amount = 500; setDebtPaid(debtPaid + amount); setDebtTotal(Math.max(0, debtTotal - amount)); addTransaction({ type: "debt", amount, categoryId: "debt", categoryName: "Debt", note: "Quick debt payment" }); }}>Pay NT$500 to Debt</Button></div></Card>}
    {active === "history" && <Card className="border-0 shadow-xl"><div className="space-y-4 p-5"><h2 className="text-xl font-bold">Transaction History</h2>{transactions.length === 0 ? <p className="text-sm text-zinc-500">No transactions yet. Start by typing “Spent 300 lunch”.</p> : transactions.map((t) => <div key={t.id} className="flex items-center justify-between rounded-2xl bg-zinc-100 p-3"><div><p className="text-sm font-semibold">{t.categoryName}</p><p className="text-xs text-zinc-500">{t.date} • {t.note}</p></div><p className={`font-bold ${t.type === "expense" ? "text-red-600" : "text-green-700"}`}>{t.type === "expense" ? "-" : "+"}{currency(t.amount)}</p></div>)}</div></Card>}
    {active === "limits" && <Card className="border-0 shadow-xl"><div className="space-y-5 p-5"><h2 className="text-xl font-bold">Settings & Custom Categories</h2><div><label className="text-sm font-semibold">Monthly income</label><TextInput type="number" value={monthlyIncome || ""} onChange={(e) => setMonthlyIncome(Number(e.target.value))} /></div><div><label className="text-sm font-semibold">Total monthly spending limit</label><TextInput type="number" value={totalBudget} onChange={(e) => setTotalBudget(Number(e.target.value))} /></div><div className="space-y-3"><h3 className="font-bold">Your Categories</h3>{categories.map((category) => <div key={category.id} className="rounded-2xl bg-zinc-100 p-3 space-y-2"><div className="grid grid-cols-2 gap-2"><div><label className="text-xs text-zinc-500">Name</label><TextInput value={category.name} onChange={(e) => updateCategory(category.id, { name: e.target.value })} /></div><div><label className="text-xs text-zinc-500">Limit</label><TextInput type="number" value={category.limit} onChange={(e) => updateCategory(category.id, { limit: Number(e.target.value) })} /></div></div><div><label className="text-xs text-zinc-500">Keywords for auto-detect, separated by commas</label><TextInput value={(category.keywords || []).join(", ")} onChange={(e) => updateCategory(category.id, { keywords: e.target.value.split(",").map((word) => word.trim().toLowerCase()).filter(Boolean) })} placeholder="drinks, club, bar" /></div><div className="flex items-center justify-between text-xs text-zinc-500"><span>Spent: {currency(category.spent)}</span><Button variant="danger" className="px-3 py-1 text-xs" disabled={categories.length <= 1} onClick={() => deleteCategory(category.id)}>Delete</Button></div></div>)}</div><div className="rounded-3xl border border-dashed border-zinc-300 p-4 space-y-3"><h3 className="font-bold">Add New Category</h3><div><label className="text-xs text-zinc-500">Category name</label><TextInput value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Dating, Travel, Business..." /></div><div><label className="text-xs text-zinc-500">Monthly limit</label><TextInput type="number" value={newCategoryLimit} onChange={(e) => setNewCategoryLimit(Number(e.target.value))} /></div><div><label className="text-xs text-zinc-500">Keywords</label><TextInput value={newCategoryKeywords} onChange={(e) => setNewCategoryKeywords(e.target.value)} placeholder="date, dinner, flowers" /></div><Button className="w-full" onClick={addCategory}>Add Category</Button></div><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-semibold">Debt balance</label><TextInput type="number" value={debtTotal} onChange={(e) => setDebtTotal(Number(e.target.value))} /></div><div><label className="text-sm font-semibold">Debt goal</label><TextInput type="number" value={debtGoal} onChange={(e) => setDebtGoal(Number(e.target.value))} /></div></div><div className="rounded-2xl bg-black p-4 text-white"><p className="font-bold">Smart Alert Mode</p><p className="text-sm text-zinc-300">Adaptive + Aggressive Debt Mode</p></div><Button variant="secondary" className="w-full" onClick={resetMonth}>Start New Month</Button><Button variant="danger" className="w-full" onClick={resetEverything}>Reset App</Button></div></Card>}
    <div className="fixed bottom-4 left-1/2 grid w-[94%] max-w-md -translate-x-1/2 grid-cols-5 gap-1 rounded-3xl bg-white p-2 shadow-2xl"><NavButton id="chat" icon={BotIcon} label="Chat" /><NavButton id="dashboard" icon={WalletIcon} label="Home" /><NavButton id="debt" icon={TargetIcon} label="Debt" /><NavButton id="history" icon={HistoryIcon} label="History" /><NavButton id="limits" icon={SettingsIcon} label="Settings" /></div></div></div>;
}
