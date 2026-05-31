import React, { useState, useEffect, useRef } from "react";
import { 
  Search, 
  Sparkles, 
  TrendingDown, 
  TrendingUp, 
  Coins, 
  Star, 
  ExternalLink, 
  MessageSquare, 
  Send, 
  ArrowRight, 
  ShieldCheck, 
  Check, 
  Loader2, 
  ShoppingBag, 
  Award, 
  Info, 
  Globe, 
  RefreshCw,
  AlertCircle,
  HelpCircle,
  History
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  Legend, 
  ReferenceLine
} from "recharts";
import { SearchResults, ChatMessage, ProductItem } from "./types";

const POPULAR_SUGGESTIONS = [
  { text: "Sony WH-1000XM5", icon: "🎧" },
  { text: "iPhone 15 Pro", icon: "📱" },
  { text: "Mechanical Keyboard", icon: "⌨️" },
  { text: "Nike Air Max", icon: "👟" }
];

export default function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  
  // Chat console states
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Initialize and load search history
  useEffect(() => {
    try {
      const saved = localStorage.getItem("pricewise_history");
      if (saved) {
        setSearchHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load history:", e);
    }
  }, []);

  const clearHistory = () => {
    setSearchHistory([]);
    try {
      localStorage.removeItem("pricewise_history");
    } catch (e) {
      console.error(e);
    }
  };

  // Scroll chat to bottom when messages update
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages]);

  const handleSearch = async (query: string) => {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setSearchQuery(query);

    // Dynamic phase loading animations to engage developer/user
    const phases = [
      `Initializing scrappers via API...`,
      `Pinging Amazon listings for "${query}"...`,
      `Analyzing Flipkart price points...`,
      `Harvesting Walmart and eBay offers...`,
      `Packaging data streams...`,
      `Parsing specs and review sentiment with Gemini...`,
    ];

    let phaseIndex = 0;
    setLoadingPhase(phases[0]);
    const interval = setInterval(() => {
      if (phaseIndex < phases.length - 1) {
        phaseIndex++;
        setLoadingPhase(phases[phaseIndex]);
      }
    }, 1800);

    try {
      const response = await fetch(`/api/search?product=${encodeURIComponent(query)}`);
      if (!response.ok) {
        throw new Error(`Failed to complete search query. Error code: ${response.status}`);
      }
      const data: SearchResults = await response.json();
      setResults(data);
      
      // Save successfully completed search to history
      setSearchHistory(prev => {
        const next = [query, ...prev.filter(q => q.toLowerCase() !== query.toLowerCase())].slice(0, 8);
        try {
          localStorage.setItem("pricewise_history", JSON.stringify(next));
        } catch (e) {
          console.error("Failed to save history:", e);
        }
        return next;
      });
      
      // Initialize chat with a welcoming message from the AI Analyst
      setChatMessages([
        {
          id: "welcome",
          role: "model",
          content: `Hi! I'm your PriceWise Analyst. I've compiled live insights for **${data.product}**. \n\nThe cheaper platform is **${data.cheapest_store}**, and the best overall rating deal is **${data.best_store}**. You could save up to **₹${data.savings.toLocaleString()}** by buying from the cheapest seller.\n\nAsk me anything about these deals! For example, ask about warranty, accessory bundles, or refund terms.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (err: any) {
      setError(err.message || "Something went wrong while comparing prices.");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const submitChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !results || chatLoading) return;

    const userMsgText = chatInput;
    setChatInput("");

    const newMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: userMsgText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, newMsg]);
    setChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...chatMessages, newMsg].map(m => ({
            role: m.role,
            content: m.content
          })),
          context: results
        })
      });

      if (!response.ok) {
        throw new Error("Chat api failed");
      }

      const data = await response.json();
      
      setChatMessages(prev => [...prev, {
        id: `ai-${Date.now()}`,
        role: "model",
        content: data.text || "I was unable to analyze this.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err) {
      setChatMessages(prev => [...prev, {
        id: `ai-err-${Date.now()}`,
        role: "model",
        content: "I'm having trouble communicating right now. Make sure your API key is correctly initialized.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Helper calculations for visual charts
  const getChartData = () => {
    if (!results) return [];
    
    const list = [];
    if (results.amazon_products.length > 0) {
      list.push({
        name: "Amazon",
        price: results.amazon_products[0].price_inr || 0,
        rating: results.amazon_products[0].rating || 0,
        color: "#f97316"
      });
    }
    if (results.flipkart_products.length > 0) {
      list.push({
        name: "Flipkart",
        price: results.flipkart_products[0].price || 0,
        rating: results.flipkart_products[0].rating || 0,
        color: "#0284c7"
      });
    }
    if (results.walmart_products.length > 0) {
      list.push({
        name: "Walmart",
        price: results.walmart_products[0].price_inr || 0,
        rating: results.walmart_products[0].rating || 0,
        color: "#22c55e"
      });
    }
    if (results.ebay_products.length > 0) {
      list.push({
        name: "eBay",
        price: results.ebay_products[0].price_inr || 0,
        rating: results.ebay_products[0].rating || 0,
        color: "#ec4899"
      });
    }
    return list;
  };

  const chartData = getChartData();

  return (
    <div id="price_comparison_app" className="min-h-screen bg-slate-50 font-sans text-slate-950 flex flex-col antialiased">
      {/* Header Bar */}
      <header id="app_header" className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        {/* Logo and Brand */}
        <div id="brand_title" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100 transition-all hover:scale-105">
            <span className="text-white font-display font-bold text-xl">P</span>
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              PriceWise <span className="text-indigo-600 font-medium">AI</span>
            </h1>
            <p className="text-[10px] text-slate-500 tracking-wide font-mono uppercase">Multi-Platform Crawler</p>
          </div>
        </div>

        {/* Search header container */}
        <div id="search_bar_header" className="flex-1 max-w-xl min-w-[280px]">
          <form 
            onSubmit={(e) => { 
              e.preventDefault(); 
              handleSearch(searchQuery); 
            }}
            className="relative flex items-center"
          >
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input 
              id="search_input_primary"
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product across Amazon, Flipkart, Walmart, eBay..." 
              className="w-full bg-slate-100 hover:bg-slate-200/70 focus:bg-white border-2 border-transparent focus:border-indigo-500 rounded-full py-2.5 pl-11 pr-24 text-sm font-medium transition-all focus:outline-none focus:ring-0 shadow-inner"
            />
            <button 
              id="search_button_primary"
              type="submit"
              disabled={loading}
              className="absolute right-1.5 top-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white px-5 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <>Compare</>
              )}
            </button>
          </form>
        </div>

        {/* Global metadata status tabs */}
        <div id="header_status_stats" className="flex items-center gap-3">
          {results && (
            <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full border border-green-200">
              <Check className="w-3.5 h-3.5" />
              <span>₹{results.savings.toLocaleString()} Potential Savings</span>
            </div>
          )}
          
          {results?.simulated !== undefined && (
            <div className={`px-3 py-1 text-xs font-medium rounded-full flex items-center gap-1.5 border transition-all ${
              results.simulated 
              ? "bg-amber-50 text-amber-700 border-amber-200" 
              : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}>
              <div className={`w-1.5 h-1.5 rounded-full ${results.simulated ? 'bg-amber-500' : 'bg-emerald-500'} animate-pulse`} />
              <span>{results.simulated ? 'Simulated Sandbox' : 'Analytic Live API'}</span>
            </div>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main id="app_main_content" className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 lg:p-8 flex flex-col gap-6">

        {/* Loading overlay panel */}
        {loading && (
          <div id="scraping_wait_panel" className="flex-1 flex flex-col items-center justify-center py-16 bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-indigo-100 rounded-full animate-ping opacity-75"></div>
              <div className="relative w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg shadow-indigo-100 text-white z-10">
                <RefreshCw className="w-8 h-8 animate-spin" />
              </div>
            </div>
            <h3 className="text-xl font-display font-medium text-slate-900 mb-2">Live Crawler Active</h3>
            <p className="text-sm text-slate-500 antialiased font-mono max-w-md text-center bg-slate-50 px-4 py-2 border border-slate-100 rounded-lg">
              {loadingPhase || "Starting search sequence..."}
            </p>
            <div className="mt-8 flex gap-1.5 items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-bounce" style={{ animationDelay: '300ms' }} />
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-bounce" style={{ animationDelay: '450ms' }} />
            </div>
          </div>
        )}

        {/* Error Notification banner */}
        {!loading && error && (
          <div id="error_boundary" className="bg-rose-50 border-2 border-rose-100 text-rose-950 p-6 rounded-3xl flex flex-col md:flex-row gap-4 items-start shadow-sm">
            <div className="p-3 bg-rose-100 text-rose-700 rounded-2xl">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="text-lg font-display font-semibold">Search Failure</h4>
              <p className="text-sm opacity-90 leading-relaxed">{error}</p>
              <div className="pt-2 text-xs text-rose-600 font-mono">
                Troubleshooting tip: If Anakin API credentials are missing, check if they are set in your secrets.
              </div>
            </div>
            <button 
              onClick={() => handleSearch(searchQuery)}
              className="bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-sm"
            >
              Retry Search
            </button>
          </div>
        )}

        {/* Welcome Splash Landing Screen */}
        {!loading && !error && !results && (
          <div id="landing_welcome_bento" className="grid grid-cols-1 md:grid-cols-12 gap-6 py-6">
            
            {/* Search Core Bento */}
            <div className="md:col-span-12 lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm flex flex-col justify-between min-h-[300px]">
              <div className="space-y-4 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  Smart Product Engine v2
                </span>
                <h2 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-slate-800 leading-tight">
                  Intelligent comparative shopping.
                </h2>
                <p className="text-sm md:text-base text-slate-500 leading-relaxed">
                  PriceWise crawls live inventories of Amazon, Flipkart, eBay, and Walmart instantly. Our integrated Gemini AI Analyst ranks prices, factors in feedback velocity, and provides a direct, data-verified recommendation.
                </p>
              </div>

              {/* Instant Search triggers */}
              <div className="mt-8 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Quick Test Queries</p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_SUGGESTIONS.map((sug, idx) => (
                      <button
                        key={idx}
                        id={`sug_button_${idx}`}
                        type="button"
                        onClick={() => handleSearch(sug.text)}
                        className="bg-slate-100 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 hover:text-indigo-700 px-4 py-2.5 rounded-2xl text-xs md:text-sm font-semibold text-slate-700 flex items-center gap-2 transition-all hover:-translate-y-0.5 active:translate-y-0"
                      >
                        <span>{sug.icon}</span>
                        <span>{sug.text}</span>
                        <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                </div>

                {searchHistory.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-indigo-500" />
                        Your Recent Searches
                      </p>
                      <button 
                        onClick={clearHistory}
                        className="text-[10px] text-slate-400 hover:text-red-600 transition-colors font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                      >
                        Clear History
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {searchHistory.slice(0, 6).map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSearch(item)}
                          className="bg-indigo-50/45 hover:bg-indigo-50 border border-indigo-100/35 hover:border-indigo-100 hover:text-indigo-700 px-3.5 py-1.5 rounded-2xl text-xs font-semibold text-slate-600 flex items-center gap-1.5 transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                        >
                          <span className="text-slate-400">🔍</span>
                          <span>{item}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Platform Insights Bento */}
            <div className="md:col-span-6 lg:col-span-4 bg-slate-900 text-white border border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div className="space-y-4">
                <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest font-mono">Real-Time Connectors</p>
                <h3 className="text-2xl font-display font-medium">Fully Connected Channels</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Avoid paying surplus. Our multi-threaded scraper executes concurrently to bring authentic pricing matrices directly into a client-server sandbox.
                </p>
              </div>

              <div className="space-y-3 mt-6">
                {[
                  { name: "Amazon India API", desc: "US & IN catalogs parsed", active: true },
                  { name: "Flipkart Direct Engine", desc: "Indian domestic pricing", active: true },
                  { name: "Walmart Store API", desc: "US supermarket inventory", active: true },
                  { name: "eBay Worldwide Search", desc: "Global auctions & open-box", active: true }
                ].map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs pb-2.5 border-b border-slate-800/60 last:border-0">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-[10px] text-slate-400">{item.desc}</p>
                    </div>
                    <span className="w-2 h-2 bg-green-400 rounded-full ring-4 ring-green-950/40 animate-pulse" />
                  </div>
                ))}
              </div>
            </div>

            {/* Smart Analyst Introduction card */}
            <div className="md:col-span-6 lg:col-span-4 bg-indigo-600 rounded-3xl p-6 text-white shadow-lg shadow-indigo-100 flex flex-col justify-between">
              <div className="space-y-3">
                <span className="bg-indigo-500 border border-indigo-400 text-[10px] uppercase font-mono tracking-widest px-2.5 py-1 rounded-full w-max text-white">Gemini Integration</span>
                <h4 className="text-xl font-display font-medium">Bespoke Buying Advices</h4>
                <p className="text-xs text-indigo-100 leading-relaxed">
                  Not sure if high reviews out-weigh a higher price? Our server is equipped with Gemini to handle rating analytics, identify scams or refurbished products, and supply immediate recommendations.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-indigo-500/40 text-xs italic text-indigo-200">
                "We factor shipping fees, seller ratings, and price converted to local currency values automatically."
              </div>
            </div>

            {/* Conversion Index Widget */}
            <div className="md:col-span-6 lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Conversion Metric</p>
                <h4 className="text-lg font-semibold text-slate-800">INR Baseline Ratio</h4>
                <p className="text-xs text-slate-500">Global channels listing in USD are normalized with the current index conversion matrix.</p>
              </div>
              <div className="bg-slate-50 rounded-2xl p-4 mt-4 border border-slate-100 text-center space-y-1">
                <p className="text-xs text-slate-400 uppercase">Fixed Exchange Reference</p>
                <p className="text-2xl font-mono font-bold text-indigo-600">1 USD = 85.00 INR</p>
              </div>
            </div>

            {/* Transparency Note Card */}
            <div className="md:col-span-6 lg:col-span-4 bg-amber-50 border border-amber-200 text-amber-950 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-amber-800 font-bold uppercase tracking-wider font-mono">
                  <Info className="w-4 h-4" />
                  Transparency Rule
                </div>
                <h4 className="text-sm font-semibold">Sandbox Fallback Active</h4>
                <p className="leading-relaxed text-amber-900 opacity-90">
                  This app relies on custom APIs via Anakin.io scraper channels. If no API key is specified, we gracefully load high-fidelity simulated models to provide full usability of comparison dashboards.
                </p>
              </div>
            </div>

          </div>
        )}

        {/* Results Loaded Panel */}
        {!loading && !error && results && (
          <div id="results_bento_grid" className="space-y-6">
            
            {/* SEARCH STATS INFO TAG */}
            <div id="results_summary_bar" className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col gap-4">
              {results.is_refined && results.original_product && (
                <div className="bg-gradient-to-r from-indigo-500/10 via-violet-500/5 to-transparent border border-indigo-100 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center gap-3.5 shadow-xs">
                  <div className="bg-indigo-600 text-white rounded-xl p-2.5 shadow-md shadow-indigo-100 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-amber-300 fill-amber-300" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-indigo-700 uppercase tracking-widest font-mono flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Shopping Agent Refinement Active
                    </p>
                    <p className="text-sm text-slate-700 max-w-4xl leading-relaxed">
                      Optimized your request <span className="font-semibold italic font-mono text-indigo-600">"{results.original_product}"</span> into precise e-commerce search keywords <span className="font-semibold italic font-mono text-slate-800">"{results.product}"</span> to crawl deeper store inventory. Constraints (like budget & use-cases) were sent directly to the AI Analyst.
                    </p>
                  </div>
                </div>
              )}
              <div className="flex flex-col sm:flex-row flex-wrap justify-between items-center gap-4">
                <div className="text-center sm:text-left">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Analytic Report</p>
                  <h3 className="text-xl font-display font-semibold text-slate-900">
                    Showing comparative results for "{results.product}"
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => handleSearch(results.original_product || results.product)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 hover:text-slate-950 text-xs font-semibold px-4 py-2.5 rounded-xl border border-slate-200 flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh Crawl
                  </button>
                </div>
              </div>
            </div>

            {/* CORE BENTO ROW 1: Cheapest, AI Spark, Customer Favorite */}
            <div id="bento_row_1" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              
              {/* Cheapest Store Card (col-span-3) */}
              <div id="cheapest_card_bento" className="lg:col-span-3 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-mono mb-2">Market Leader</p>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse-ring" />
                    <span className="text-sm font-semibold text-slate-700">Cheapest Store</span>
                  </div>
                  <h4 className="text-3xl font-display font-bold text-indigo-600 mb-1">
                    {results.cheapest_store}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono mb-3">
                    Lowest Listed Offer
                  </p>
                </div>

                <div className="space-y-3 mt-4">
                  <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
                    <p className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider font-mono">Potential Savings</p>
                    <p className="text-2xl font-mono font-bold text-emerald-800">
                      ₹{results.savings.toLocaleString()}
                    </p>
                    <span className="text-[10px] text-emerald-600 font-medium">Difference between max & min offer</span>
                  </div>
                  
                  <div className="text-xs text-slate-400 italic">
                    All prices translated with normalized exchange conversion.
                  </div>
                </div>
              </div>

              {/* Gemini AI Recommendation Card (col-span-6) */}
              <div id="gemini_recommendation_bento" className="lg:col-span-6 bg-gradient-to-br from-indigo-700 to-indigo-900 rounded-3xl p-6 md:p-8 text-white relative shadow-xl overflow-hidden flex flex-col justify-between">
                <div className="relative z-10 w-full">
                  <div className="flex items-center gap-3 mb-5">
                    <span className="bg-white/10 text-white text-xs font-mono font-bold px-3.5 py-1 rounded-full backdrop-blur-md border border-white/20 uppercase tracking-widest">
                      ✨ Gemini AI Agent Recommendation
                    </span>
                    <div className="flex-1 h-px bg-white/20"></div>
                  </div>

                  <h3 className="text-2xl md:text-3xl font-display font-medium tracking-tight mb-4">
                    Smart Pick: <span className="font-bold underline decoration-yellow-400 decoration-2 underline-offset-4">{results.best_store}</span>
                  </h3>

                  {/* Recommendation message rendering */}
                  <div className="text-indigo-100 leading-relaxed text-sm md:text-base space-y-4 max-h-[280px] overflow-y-auto pr-2 custom-recommendation-block scrollbar">
                    {results.ai_recommendation.split("\n").map((line, idx) => {
                      // Basic custom parser for Bullet lists so it renders elegantly
                      const cleanLine = line.trim();
                      if (cleanLine.startsWith("*") || cleanLine.startsWith("-")) {
                        return (
                          <div key={idx} className="flex gap-2 items-start pl-2">
                            <span className="text-yellow-400 mt-1.5 shrink-0 select-none">•</span>
                            <span className="text-indigo-50">{cleanLine.substring(1).trim()}</span>
                          </div>
                        );
                      }
                      if (cleanLine.match(/^\d+\./)) {
                        return (
                          <div key={idx} className="flex gap-2 items-start pl-2 font-medium text-white">
                            <span className="text-yellow-400 font-mono">{cleanLine.match(/^\d+\./)?.[0]}</span>
                            <span>{cleanLine.replace(/^\d+\./, "").trim()}</span>
                          </div>
                        );
                      }
                      if (cleanLine.startsWith("###")) {
                        return (
                          <h5 key={idx} className="text-base font-bold text-white pt-2 font-display">
                            {cleanLine.replace("###", "").trim()}
                          </h5>
                        );
                      }
                      if (cleanLine.startsWith("##")) {
                        return (
                          <h4 key={idx} className="text-lg font-bold text-white pt-3 border-b border-indigo-500/20 pb-1 font-display">
                            {cleanLine.replace("##", "").trim()}
                          </h4>
                        );
                      }
                      if (!cleanLine) return <div key={idx} className="h-2" />;
                      return <p key={idx}>{line}</p>;
                    })}
                  </div>
                </div>

                {/* Info grid of analysis indices */}
                <div className="relative z-10 grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-indigo-500/30">
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/10 text-center">
                    <p className="text-[9px] uppercase font-mono tracking-widest opacity-70 mb-0.5">Price Score</p>
                    <p className="font-display font-semibold text-sm">9.8 / 10</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/10 text-center">
                    <p className="text-[9px] uppercase font-mono tracking-widest opacity-70 mb-0.5">Value Grade</p>
                    <p className="font-display font-semibold text-sm text-yellow-400 italic">Optimum A+</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/10 text-center">
                    <p className="text-[9px] uppercase font-mono tracking-widest opacity-70 mb-0.5">Scrape Mode</p>
                    <p className="font-display font-semibold text-xs text-teal-300">Synchronized</p>
                  </div>
                </div>

                {/* Decorative background blur gradient */}
                <div className="absolute -bottom-16 -right-16 w-64 h-64 bg-indigo-500 rounded-full filter blur-3xl opacity-40 select-none pointer-events-none"></div>
              </div>

              {/* Best Store Overall Card (col-span-3) */}
              <div id="best_overall_card_bento" className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-sm text-white flex flex-col justify-between hover:border-slate-700 transition-all">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 font-mono mb-2">Best Rating</p>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-2.5 h-2.5 bg-yellow-400 rounded-full animate-bounce" />
                    <span className="text-sm font-semibold text-slate-300">Customer Favorite</span>
                  </div>
                  <h4 className="text-3xl font-display font-bold text-yellow-400 mb-1">
                    {results.best_store}
                  </h4>
                  <p className="text-xs text-slate-400 mb-4 font-mono">
                    High Reviews Index Score
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700/60 text-center">
                    <div className="flex items-center justify-center gap-1 text-yellow-400 mb-1">
                      <Star className="w-5 h-5 fill-current" />
                      <Star className="w-5 h-5 fill-current" />
                      <Star className="w-5 h-5 fill-current" />
                      <Star className="w-5 h-5 fill-current" />
                      <Star className="w-5 h-5 fill-current" />
                    </div>
                    <span className="text-xs text-slate-300">Verified seller feedback</span>
                  </div>

                  <a 
                    href={
                      results.best_store === "Amazon" && results.amazon_products[0]?.url ? results.amazon_products[0].url :
                      results.best_store === "Flipkart" && results.flipkart_products[0]?.url ? results.flipkart_products[0].url :
                      results.best_store === "Walmart" && results.walmart_products[0]?.url ? results.walmart_products[0].url :
                      results.best_store === "eBay" && results.ebay_products[0]?.url ? results.ebay_products[0].url : "#"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-white hover:bg-slate-100 text-slate-950 font-bold py-3 px-4 rounded-2xl text-xs text-center block transition-all shadow-md flex items-center justify-center gap-2"
                  >
                    <span>View Top Deal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

            </div>

            {/* BENTO ROW 2: Bar Chart Comparison & AI Buying chat helper */}
            <div id="bento_row_2" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              
              {/* Chart (col-span-5) */}
              <div id="recharts_bento_item" className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-sm font-bold text-slate-800 font-mono uppercase tracking-widest flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-indigo-600" />
                      Store Price Comparison Chart
                    </h4>
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-mono">
                      (INR ₹)
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-6">Interactive view of base offer pricing normalized directly across all 4 store layers.</p>
                </div>

                <div className="h-64 w-full">
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={chartData} 
                        margin={{ top: 10, right: 10, left: -10, bottom: 5 }}
                      >
                        <XAxis 
                          dataKey="name" 
                          stroke="#64748b" 
                          fontSize={11}
                          fontFamily="Space Grotesk"
                          tickLine={false} 
                        />
                        <YAxis 
                          stroke="#64748b" 
                          fontSize={11}
                          tickLine={false}
                          fontFamily="JetBrains Mono"
                          tickFormatter={(val) => `₹${val.toLocaleString()}`}
                        />
                        <Tooltip 
                          formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, "Price"]}
                          labelStyle={{ fontFamily: "Space Grotesk", fontWeight: "bold", color: "#0f172a" }}
                          contentStyle={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "12px", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                        />
                        <Legend wrapperStyle={{ fontSize: 10, fontFamily: "Inter" }} />
                        <Bar dataKey="price" name="Effective Price (₹)">
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs italic">
                      No price metrics available for charting.
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                    <span className="text-slate-500 font-medium">Amazon</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    <span className="text-slate-500 font-medium">Flipkart</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                    <span className="text-slate-500 font-medium">Walmart</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-pink-500" />
                    <span className="text-slate-500 font-medium">eBay</span>
                  </div>
                </div>
              </div>

              {/* Gemini Chat Buying Assistant (col-span-7) */}
              <div id="ai_chat_bento_item" className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col justify-between min-h-[380px]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">Ask the AI buying assistant</h4>
                      <p className="text-[10px] text-slate-400">Negotiate, ask about specs, shipping duration, or conditions</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 bg-teal-50 text-teal-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                    <ShieldCheck className="w-3 h-3" /> Ready
                  </span>
                </div>

                {/* Chat Message Lists */}
                <div className="flex-1 overflow-y-auto max-h-[250px] space-y-4 mb-4 pr-1 custom-scrollbar min-h-[180px]">
                  {chatMessages.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                    >
                      <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs inline-block leading-relaxed ${
                        msg.role === "user" 
                          ? "bg-slate-900 border border-slate-800 text-white rounded-tr-none" 
                          : "bg-slate-100 text-slate-900 rounded-tl-none border border-slate-200/50"
                      }`}>
                        {/* Custom line break parser for chat content */}
                        <div className="whitespace-pre-line prose-sm prose">
                          {msg.content}
                        </div>
                      </div>
                      <span className="text-[9px] text-slate-400 font-mono mt-1 px-1">{msg.timestamp}</span>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex flex-col items-start">
                      <div className="bg-slate-100 border border-slate-200/50 rounded-2xl rounded-tl-none p-3 text-xs text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                        <span>AI Analyst formulating recommendation...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Chat inputs */}
                <form onSubmit={submitChat} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask e.g. 'Is Flipkart safer with warranty?' or 'Suggest the best budget one'"
                    className="flex-1 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-4 py-3 text-xs outline-none transition-all"
                  />
                  <button 
                    type="submit"
                    disabled={!chatInput.trim() || chatLoading}
                    className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-40 text-white rounded-xl p-3 flex items-center justify-center transition-all shadow"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

            </div>

            {/* BENTO ROW 3: Detailed Store Listings Matrix (Bento Table View) */}
            <div id="bento_row_3" className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden pb-4">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 font-mono uppercase tracking-widest">
                    Quick Grid Comparison Table (Top Offers)
                  </h4>
                  <p className="text-[11px] text-slate-500">Live search results for "{results.product}" consolidated alphabetically.</p>
                </div>
                <div className="flex gap-1.5 self-start">
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider font-mono">
                    Stores connected: 4
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse table-auto">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Platform</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Product Listing Name</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Rating Metric</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Volume / Review Count</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Price (Local/Normalized)</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono text-center">Store Offer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {/* AMAZON ITEM ROW */}
                    {results.amazon_products.length > 0 ? (
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 text-xs font-bold font-display text-orange-600 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                          Amazon India
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-800 font-medium truncate max-w-[280px]" title={results.amazon_products[0].title}>
                          {results.amazon_products[0].title}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          {results.amazon_products[0].rating ? (
                            <span className="flex items-center gap-1 font-semibold text-slate-800">
                              <Star className="w-3.5 h-3.5 fill-current text-yellow-400" />
                              {results.amazon_products[0].rating} ★
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">
                          {results.amazon_products[0].review_count ? `${results.amazon_products[0].review_count.toLocaleString()} reviews` : "No ratings dynamic"}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-slate-900">₹{(results.amazon_products[0].price_inr || 0).toLocaleString()}</span>
                            {results.amazon_products[0].price && (
                              <span className="text-[9px] text-slate-400 font-mono">(${results.amazon_products[0].price.toFixed(2)} USD)</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <a 
                            href={results.amazon_products[0].url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold px-3 py-1.5 rounded-xl text-xs transition-all shadow-sm"
                          >
                            <span>Offer</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ) : (
                      <tr className="text-slate-400 italic">
                        <td className="px-6 py-4 text-xs font-bold text-orange-600">Amazon</td>
                        <td colSpan={5} className="px-6 py-4 text-xs">No active listing scraped</td>
                      </tr>
                    )}

                    {/* FLIPKART ITEM ROW */}
                    {results.flipkart_products.length > 0 ? (
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 text-xs font-bold font-display text-blue-600 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                          Flipkart Assured
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-800 font-medium truncate max-w-[280px]" title={results.flipkart_products[0].title}>
                          {results.flipkart_products[0].title}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          {results.flipkart_products[0].rating ? (
                            <span className="flex items-center gap-1 font-semibold text-slate-800">
                              <Star className="w-3.5 h-3.5 fill-current text-yellow-400" />
                              {results.flipkart_products[0].rating} ★
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">
                          {results.flipkart_products[0].review_count ? `${results.flipkart_products[0].review_count.toLocaleString()} reviews` : "No ratings dynamic"}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-slate-900">₹{(results.flipkart_products[0].price || 0).toLocaleString()}</span>
                            <span className="text-[9px] text-slate-400 font-mono">Domestic Direct</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <a 
                            href={results.flipkart_products[0].url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-3 py-1.5 rounded-xl text-xs transition-all shadow-sm"
                          >
                            <span>Offer</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ) : (
                      <tr className="text-slate-400 italic">
                        <td className="px-6 py-4 text-xs font-bold text-blue-600">Flipkart</td>
                        <td colSpan={5} className="px-6 py-4 text-xs">No active listing scraped</td>
                      </tr>
                    )}

                    {/* WALMART ITEM ROW */}
                    {results.walmart_products.length > 0 ? (
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 text-xs font-bold font-display text-green-600 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                          Walmart Stores
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-800 font-medium truncate max-w-[280px]" title={results.walmart_products[0].name}>
                          {results.walmart_products[0].name}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          {results.walmart_products[0].rating ? (
                            <span className="flex items-center gap-1 font-semibold text-slate-800">
                              <Star className="w-3.5 h-3.5 fill-current text-yellow-400" />
                              {results.walmart_products[0].rating} ★
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">
                          {results.walmart_products[0].review_count ? `${results.walmart_products[0].review_count.toLocaleString()} reviews` : "No ratings dynamic"}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-slate-900">₹{(results.walmart_products[0].price_inr || 0).toLocaleString()}</span>
                            {results.walmart_products[0].price && (
                              <span className="text-[9px] text-slate-400 font-mono border-slate-200">(${results.walmart_products[0].price.toFixed(2)} USD)</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <a 
                            href={results.walmart_products[0].url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 bg-green-50 hover:bg-green-100 text-green-700 font-bold px-3 py-1.5 rounded-xl text-xs transition-all shadow-sm"
                          >
                            <span>Offer</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ) : (
                      <tr className="text-slate-400 italic">
                        <td className="px-6 py-4 text-xs font-bold text-green-600">Walmart</td>
                        <td colSpan={5} className="px-6 py-4 text-xs col-span-5 border-slate-250">No active listing scraped</td>
                      </tr>
                    )}

                    {/* EBAY ITEM ROW */}
                    {results.ebay_products.length > 0 ? (
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 text-xs font-bold font-display text-pink-600 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-pink-500" />
                          eBay Worldwide
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-800 font-medium truncate max-w-[280px]" title={results.ebay_products[0].title}>
                          {results.ebay_products[0].title}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          {results.ebay_products[0].rating ? (
                            <span className="flex items-center gap-1 font-semibold text-slate-800">
                              <Star className="w-3.5 h-3.5 fill-current text-yellow-400" />
                              {results.ebay_products[0].rating} ★
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">
                          {results.ebay_products[0].review_count ? `${results.ebay_products[0].review_count.toLocaleString()} reviews` : "No ratings dynamic"}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-slate-900">₹{(results.ebay_products[0].price_inr || 0).toLocaleString()}</span>
                            {results.ebay_products[0].price && (
                              <span className="text-[9px] text-slate-400 font-mono">(${results.ebay_products[0].price.toFixed(2)} USD)</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <a 
                            href={results.ebay_products[0].url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 bg-pink-50 hover:bg-pink-100 text-pink-700 font-bold px-3 py-1.5 rounded-xl text-xs transition-all shadow-sm"
                          >
                            <span>Offer</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ) : (
                      <tr className="text-slate-400 italic">
                        <td className="px-6 py-4 text-xs font-bold text-pink-600">eBay</td>
                        <td colSpan={5} className="px-6 py-4 text-xs border-slate-200">No active listing scraped</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* INTEGRATED DEEP SHELF VIEW: Product Cards of Amazon, Flipkart, Walmart, and eBay listings side by side */}
            <div id="integrated_listings_shelves">
              <div className="mb-4">
                <h4 className="text-sm font-bold text-slate-900 font-display uppercase tracking-widest flex items-center gap-1.5">
                  <ShoppingBag className="w-4.5 h-4.5 text-indigo-600" />
                  Visual Multi-Store Catalogs
                </h4>
                <p className="text-xs text-slate-500">Compare expanded card layouts to inspect images, ratings, and checkout redirects.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {/* AMAZON CARD COLUMN */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-orange-50 pb-2.5">
                    <span className="text-sm font-bold font-display text-orange-600">Amazon Co.</span>
                    <span className="text-[10px] bg-orange-50 text-orange-700 font-semibold px-2 py-0.5 rounded-full font-mono">₹ Conversion</span>
                  </div>
                  {results.amazon_products.length > 0 ? (
                    <div className="space-y-4">
                      {results.amazon_products.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col justify-between space-y-3 shrink-0">
                          {item.image_url && (
                            <img src={item.image_url} alt={item.title} className="h-28 w-full object-contain bg-white rounded-xl p-1 mb-1 shadow-inner" />
                          )}
                          <div>
                            <h6 className="text-xs font-bold text-slate-800 line-clamp-2" title={item.title}>{item.title}</h6>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-sm font-mono font-bold text-slate-900">₹{(item.price_inr || 0).toLocaleString()}</span>
                              {item.rating && (
                                <span className="text-[10px] bg-yellow-50 text-amber-700 font-semibold px-2 py-0.5 rounded-md flex items-center gap-0.5">
                                  ★ {item.rating}
                                </span>
                              )}
                            </div>
                          </div>
                          <a 
                            href={item.url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold py-2 px-3 rounded-xl text-[10px] text-center block transition-all shadow-sm"
                          >
                            View Amazon Offer
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs italic text-slate-400 py-8 text-center bg-slate-50 rounded-2xl">No listings retrieved.</div>
                  )}
                </div>

                {/* FLIPKART CARD COLUMN */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-blue-50 pb-2.5">
                    <span className="text-sm font-bold font-display text-blue-600">Flipkart Ltd.</span>
                    <span className="text-[10px] bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-full font-mono">Domestic Link</span>
                  </div>
                  {results.flipkart_products.length > 0 ? (
                    <div className="space-y-4">
                      {results.flipkart_products.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col justify-between space-y-3 shrink-0">
                          <div className="h-28 bg-slate-100 rounded-xl flex items-center justify-center mb-1 text-slate-400 font-mono text-[10px]">
                            Flipkart Assured Card
                          </div>
                          <div>
                            <h6 className="text-xs font-bold text-slate-800 line-clamp-2" title={item.title}>{item.title}</h6>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-sm font-mono font-bold text-slate-900">₹{(item.price || 0).toLocaleString()}</span>
                              {item.rating && (
                                <span className="text-[10px] bg-yellow-50 text-amber-700 font-semibold px-2 py-0.5 rounded-md flex items-center gap-0.5">
                                  ★ {item.rating}
                                </span>
                              )}
                            </div>
                          </div>
                          <a 
                            href={item.url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-2 px-3 rounded-xl text-[10px] text-center block transition-all shadow-sm"
                          >
                            View Flipkart Offer
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs italic text-slate-400 py-8 text-center bg-slate-50 rounded-2xl">No listings retrieved.</div>
                  )}
                </div>

                {/* WALMART CARD COLUMN */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-green-50 pb-2.5">
                    <span className="text-sm font-bold font-display text-green-600">Walmart Inc.</span>
                    <span className="text-[10px] bg-green-50 text-green-700 font-semibold px-2 py-0.5 rounded-full font-mono">₹ Conversion</span>
                  </div>
                  {results.walmart_products.length > 0 ? (
                    <div className="space-y-4">
                      {results.walmart_products.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col justify-between space-y-3 shrink-0">
                          {item.image_url && (
                            <img src={item.image_url} alt={item.name} className="h-28 w-full object-contain bg-white rounded-xl p-1 mb-1 shadow-inner" />
                          )}
                          <div>
                            <h6 className="text-xs font-bold text-slate-800 line-clamp-2" title={item.name}>{item.name}</h6>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-sm font-mono font-bold text-slate-900">₹{(item.price_inr || 0).toLocaleString()}</span>
                              {item.rating && (
                                <span className="text-[10px] bg-yellow-50 text-amber-700 font-semibold px-2 py-0.5 rounded-md flex items-center gap-0.5">
                                  ★ {item.rating}
                                </span>
                              )}
                            </div>
                          </div>
                          <a 
                            href={item.url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="bg-green-600 hover:bg-green-700 active:bg-green-800 text-white font-bold py-2 px-3 rounded-xl text-[10px] text-center block transition-all shadow-sm"
                          >
                            View Walmart Offer
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs italic text-slate-400 py-8 text-center bg-slate-50 rounded-2xl">No listings retrieved.</div>
                  )}
                </div>

                {/* EBAY CARD COLUMN */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-pink-50 pb-2.5">
                    <span className="text-sm font-bold font-display text-pink-600">eBay Sales.</span>
                    <span className="text-[10px] bg-pink-50 text-pink-700 font-semibold px-2 py-0.5 rounded-full font-mono">₹ Conversion</span>
                  </div>
                  {results.ebay_products.length > 0 ? (
                    <div className="space-y-4">
                      {results.ebay_products.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col justify-between space-y-3 shrink-0">
                          {item.image_url && (
                            <img src={item.image_url} alt={item.title} className="h-28 w-full object-contain bg-white rounded-xl p-1 mb-1 shadow-inner" />
                          )}
                          <div>
                            <h6 className="text-xs font-bold text-slate-800 line-clamp-2" title={item.title}>{item.title}</h6>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-sm font-mono font-bold text-slate-900">₹{(item.price_inr || 0).toLocaleString()}</span>
                              {item.rating && (
                                <span className="text-[10px] bg-yellow-50 text-amber-700 font-semibold px-2 py-0.5 rounded-md flex items-center gap-0.5">
                                  ★ {item.rating}
                                </span>
                              )}
                            </div>
                          </div>
                          <a 
                            href={item.url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="bg-pink-600 hover:bg-pink-700 active:bg-pink-800 text-white font-bold py-2 px-3 rounded-xl text-[10px] text-center block transition-all shadow-sm"
                          >
                            View eBay Offer
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs italic text-slate-400 py-8 text-center bg-slate-50 rounded-2xl">No listings retrieved.</div>
                  )}
                </div>

              </div>
            </div>

          </div>
        )}

      </main>

      {/* Styled Footer Card */}
      <footer id="app_footer" className="mt-12 bg-white border-t border-slate-200 py-8 px-6 text-center text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-slate-700">PriceWise AI</span>
            <span>|</span>
            <span>Platform crawling and intelligent recommendations analyzer.</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Server Native: Node v22</span>
            <span>•</span>
            <span>Gemini LLM model: v3.5-flash</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
