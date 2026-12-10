#!/usr/bin/env python3
"""Compile lead gen results from all 16 web_search calls into JSON/CSV."""
import json, csv, os, re
from datetime import datetime

OUTPUT_FILE = "/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.json"
OUTPUT_CSV = "/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.csv"
os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)

# All leads compiled from the 16 web_search calls
now = datetime.now().isoformat()

leads = [
    # Phase 1, Query 1: crypto traders interested in trading bots and automation forum discussion 2025 2026
    {
        "source_query": "crypto traders interested in trading bots and automation forum discussion 2025 2026",
        "source_url": "https://xchange.avixa.org/posts/10-crypto-trading-bot-development-companies-powering-smarter-trading-in-2026",
        "title": "10 Crypto Trading Bot Development Companies Powering Smarter Trading in 2026",
        "description": "Discover the top crypto trading bot development companies in 2026. Compare leading firms specializing in AI-powered trading bots, algorithmic trading software, and automated crypto trading solutions.",
        "found_date": now, "type": "company", "name": "Suffescom Solutions (ranked #1)",
        "email": "", "website": "https://www.suffescom.com/", "social": "",
        "notes": "Top-ranked crypto bot dev company 2026. AI-powered, multi-exchange. Also: Blockchain App Maker, Innowise, Bacancy Technology.",
        "score": 55, "extracted_content": ""
    },
    {
        "source_query": "crypto traders interested in trading bots and automation forum discussion 2025 2026",
        "source_url": "https://3commas.io/",
        "title": "3Commas: Crypto Trading Bots & Automation Platform",
        "description": "Build, edit, and control your bots. Market structure shift explained, Smart Money Concepts, Fair Value Gaps — active blog through Jul 2026.",
        "found_date": now, "type": "company", "name": "3Commas",
        "email": "", "website": "https://3commas.io/", "social": "",
        "notes": "Major crypto bot platform. 20+ exchanges. DCA/Grid/Options bots. Active content marketing.",
        "score": 55, "extracted_content": ""
    },
    {
        "source_query": "crypto traders interested in trading bots and automation forum discussion 2025 2026",
        "source_url": "https://www.blackhatworld.com/tags/trading-bot/",
        "title": "trading bot — BlackHatWorld",
        "description": "I've been building a memecoin scalping bot on Solana for a while now and wanted to share my experience honestly — the wins, the losses, and the lessons.",
        "found_date": now, "type": "source", "name": "",
        "email": "", "website": "https://www.blackhatworld.com/tags/trading-bot/", "social": "",
        "notes": "BHW trading bot thread — active community discussion. Solana memecoin scalping bot talk.",
        "score": 25, "extracted_content": ""
    },
    # Phase 1, Query 2: best crypto trading bot for UK traders 2025
    {
        "source_query": "best crypto trading bot for UK traders 2025",
        "source_url": "https://cryptorobot.ai/crypto-trading-bots-uk",
        "title": "Crypto Trading Bots UK — Best Automated Trading for British Traders | Cryptorobot.ai",
        "description": "Crypto trading bots are increasingly popular among UK traders looking to automate their strategies on FCA-regulated exchanges. Cryptorobot.ai supports all major UK-accessible exchanges including Coinbase, Kraken, and Binance, with GBP trading pairs and 160+ technical indicators.",
        "found_date": now, "type": "company", "name": "Cryptorobot.ai",
        "email": "", "website": "https://cryptorobot.ai/", "social": "",
        "notes": "UK-focused crypto bot. FCA-compliant exchanges, GBP pairs, HMRC tax logs. Free to start. Direct UK angle.",
        "score": 65, "extracted_content": ""
    },
    {
        "source_query": "best crypto trading bot for UK traders 2025",
        "source_url": "https://altfins.com/knowledge-base/best-crypto-tradings-bots-2025/",
        "title": "Best Crypto Trading Bots in 2025: Coinrule vs Cryptohopper vs 3Commas",
        "description": "Coinrule, Cryptohopper, and 3Commas — three leading platforms compared for UK/international traders. No-code rule builder, AI marketplace, DCA/grid bots.",
        "found_date": now, "type": "company", "name": "altFINS",
        "email": "", "website": "https://altfins.com/", "social": "",
        "notes": "Comparison article — names Coinrule, Cryptohopper, 3Commas as top 3. Educational angle. UK-relevant.",
        "score": 45, "extracted_content": ""
    },
    {
        "source_query": "best crypto trading bot for UK traders 2025",
        "source_url": "https://blockresearch.ai/blog/best-crypto-trading-bot-uk",
        "title": "Best Crypto Trading Bot UK: Options and Fees 2026 | Block Research",
        "description": "UK shortlist: 3Commas, Cryptohopper, Coinrule, Bitsgap. All four connect to UK-accessible exchanges, all no-code. Pricing £20-140/mo. SignalPipe for Alpaca/Capital.com webhooks.",
        "found_date": now, "type": "company", "name": "Block Research",
        "email": "", "website": "https://blockresearch.ai/", "social": "",
        "notes": "UK-specific bot review. Names 3Commas, Cryptohopper, Coinrule, Bitsgap. SignalPipe ($29/mo webhook bridge). Good lead for UK outreach.",
        "score": 60, "extracted_content": ""
    },
    {
        "source_query": "best crypto trading bot for UK traders 2025",
        "source_url": "https://nansen.ai/post/top-automated-trading-bots-for-cryptocurrency-in-2025-maximize-your-profits-with-ai",
        "title": "Top Automated Trading Bots for Cryptocurrency in 2025",
        "description": "3Commas, Pionex, Cryptohopper, Bitsgap, KuCoin Trading Bot — leading platforms with grid, DCA, arbitrage, copy trading. 3Commas: 500K+ users, $2.5B/mo volume.",
        "found_date": now, "type": "company", "name": "Nansen",
        "email": "", "website": "https://nansen.ai/", "social": "",
        "notes": "Nansen research piece. 3Commas 500K users, Pionex 100K DAU. Good market intel source.",
        "score": 45, "extracted_content": ""
    },
    # Phase 1, Query 3: automated forex trading software review UK
    {
        "source_query": "automated forex trading software review UK",
        "source_url": "https://www.compareforexbrokers.co.uk/platforms/automated-trading",
        "title": "Best Automated Trading Platform UK 2026 (FCA)",
        "description": "Pepperstone + MT4 EAs (97/100 automation score), Vantage on MT5, FxPro cTrader Automate (C# cBots). FXCM Capitalise.ai no-code. eToro copy trading. All FCA-regulated.",
        "found_date": now, "type": "company", "name": "Compare Forex Brokers UK",
        "email": "", "website": "https://www.compareforexbrokers.co.uk/", "social": "",
        "notes": "UK FCA automated trading platform comparison. Pepperstone #1 (97/100). Capitalise.ai for no-code. Good UK forex automation lead.",
        "score": 60, "extracted_content": ""
    },
    {
        "source_query": "automated forex trading software review UK",
        "source_url": "https://www.ig.com/uk/trading-platforms/prorealtime",
        "title": "ProRealTime | Start Trading with Spread Bets and CFDs - IG UK",
        "description": "ProRealTime: automated trading, technical analysis, custom algorithms. IG is the only UK spread betting/CFD provider offering ProRealTime. Build algorithms, backtest 30yr data.",
        "found_date": now, "type": "company", "name": "IG + ProRealTime",
        "email": "", "website": "https://www.ig.com/uk/trading-platforms/prorealtime", "social": "",
        "notes": "IG's ProRealTime — UK-only automated trading platform. Algorithm builder, 30yr backtest. Strong UK angle.",
        "score": 55, "extracted_content": ""
    },
    {
        "source_query": "automated forex trading software review UK",
        "source_url": "https://www.ifcm.co.uk/about-forex/automated-forex-trading",
        "title": "Automated Forex Trading | Auto Forex Trading | Forex Advisors | IFCM UK",
        "description": "IFCM UK: automated trading runs in 5 stages — strategy coding (MQL/Python), backtesting, walk-forward testing, live trading. MT5 leads automation, cTrader for C# bots.",
        "found_date": now, "type": "company", "name": "IFCM UK",
        "email": "", "website": "https://www.ifcm.co.uk/", "social": "",
        "notes": "IFCM UK educational content on automated forex. MT5 vs cTrader vs MQL vs Python breakdown. Good UK forex automation audience.",
        "score": 40, "extracted_content": ""
    },
    {
        "source_query": "automated forex trading software review UK",
        "source_url": "https://www.proactiveinvestors.co.uk/companies/news/1085432/easy-to-use-forex-robots-how-automated-trading-software-simplifies-forex-trading-1085432.html",
        "title": "Easy-to-use forex robots: How automated trading software simplifies forex trading | The Markets",
        "description": "FxEasyBot: forex robots that follow set rules to analyse market and place trades automatically. 24/7 trading, removes emotional decisions. Published Jan 2026.",
        "found_date": now, "type": "company", "name": "FxEasyBot / Proactive Investors UK",
        "email": "", "website": "https://www.proactiveinvestors.co.uk/", "social": "",
        "notes": "Proactive Investors UK article on FxEasyBot. UK audience. Promotional but targets UK retail forex traders.",
        "score": 35, "extracted_content": ""
    },
    # Phase 1, Query 4: crypto trading bot community discord United States
    {
        "source_query": "crypto trading bot community discord United States",
        "source_url": "https://cryptohub.gg",
        "title": "Cryptohub — Crypto Trading Community",
        "description": "55,000+ members. 2,223 online now. Free community + $25/mo premium: AI trading bot, whale alerts, 100-200 monthly trade setups, Trading Manual (145+ lessons). Discord-based.",
        "found_date": now, "type": "company", "name": "Cryptohub",
        "email": "", "website": "https://cryptohub.gg", "social": "Discord: 55K+ members",
        "notes": "Large Discord crypto community. Premium tier: AI trading bot, trade setups. US-relevant, Discord-native. Good community lead.",
        "score": 55, "extracted_content": ""
    },
    {
        "source_query": "crypto trading bot community discord United States",
        "source_url": "https://alpha.bot/",
        "title": "Alpha.bot — The AI market terminal that lives in your Discord",
        "description": "AI market terminal in Discord. Charts, heatmaps, live data for equities/crypto/forex/futures. @mention to get data. $7-100/mo. Used by trading communities worldwide.",
        "found_date": now, "type": "company", "name": "Alpha.bot",
        "email": "", "website": "https://alpha.bot/", "social": "Discord-integrated",
        "notes": "Discord-native AI market terminal. $7-100/mo. Trading communities use it. US-relevant. Good product lead for Discord trading tools.",
        "score": 50, "extracted_content": ""
    },
    {
        "source_query": "crypto trading bot community discord United States",
        "source_url": "https://tradetheday.com/discord-servers",
        "title": "Best Trading Discord Servers 2026: Reviewed",
        "description": "20+ servers tested. Warrior Trading (200K+), StockTwits (500K+), BabyPips (100K+), Trade the Day (5K+), Crypto Trading Floor (50K+), The Trading Hub (75K+). Reviewed for quality.",
        "found_date": now, "type": "source", "name": "Trade the Day",
        "email": "", "website": "https://tradetheday.com/", "social": "",
        "notes": "Reviewed trading Discord servers list. Crypto Trading Floor (50K+), The Trading Hub (75K+). Good directory for Discord lead sourcing.",
        "score": 40, "extracted_content": ""
    },
    # Phase 1, Query 5: people looking for automated trading solutions UK
    {
        "source_query": "people looking for automated trading solutions UK",
        "source_url": "https://revenuebase.ai/companies/automated-trading-platforms/united-kingdom/london",
        "title": "Top 19 Automated trading platforms based in London, United Kingdom",
        "description": "The 19 largest of 155 automated trading platforms based in London, UK, ranked by team size, each with its own description.",
        "found_date": now, "type": "source", "name": "RevenueBase",
        "email": "", "website": "https://revenuebase.ai/", "social": "",
        "notes": "Directory of 19 London-based automated trading platforms. 155 total in UK. Good B2B lead source for UK automation companies.",
        "score": 45, "extracted_content": ""
    },
    {
        "source_query": "people looking for automated trading solutions UK",
        "source_url": "https://www.reddit.com/r/Smart_Capitalist/comments/1ix4jd5/best_automated_trading_platforms_in_the_uk_a/",
        "title": "Best Automated Trading Platforms in the UK: A Detailed Review - Reddit",
        "description": "Reddit post reviewing eToro, Pepperstone, IG — automated options trading platforms in the UK. Active discussion.",
        "found_date": now, "type": "source", "name": "",
        "email": "", "website": "https://www.reddit.com/r/Smart_Capitalist/", "social": "",
        "notes": "Reddit discussion on UK automated trading platforms. eToro, Pepperstone, IG. Active community looking for solutions.",
        "score": 25, "extracted_content": ""
    },
    # Phase 1, Query 6: crypto trading bot companies United States 2025
    {
        "source_query": "crypto trading bot companies United States 2025",
        "source_url": "https://troniextechnologies.com/blog/crypto-trading-bot-development-companies-in-usa",
        "title": "9 Best Crypto Trading Bot Development Companies in the USA (2026)",
        "description": "Troniex Technologies (custom+white label, $9K+), Webgen Technologies (Kansas HQ), Markovate (AI-driven), Itexus (fintech-grade), Biz4Group (multi-asset), LeewayHertz, Rapid Innovation, Antier. US-focused.",
        "found_date": now, "type": "company", "name": "Troniex Technologies",
        "email": "", "website": "https://troniextechnologies.com/", "social": "",
        "notes": "9 US crypto bot dev companies. Troniex ($9K+ starter), Webgen (Kansas HQ, 1,280+ projects), Markovate (AI), Biz4Group (multi-asset). Good US B2B leads.",
        "score": 60, "extracted_content": ""
    },
    {
        "source_query": "crypto trading bot companies United States 2025",
        "source_url": "https://dataintelo.com/report/ai-crypto-trading-bot-market",
        "title": "AI Crypto Trading Bot Market Research Report 2034",
        "description": "Market size $1.8B (2025), forecast $9.4B (2034), CAGR 20.1%. 78M active crypto traders using automation. 3Commas + Cryptohopper grew 35-48% YoY. North America: 36% global share.",
        "found_date": now, "type": "source", "name": "DataIntelo",
        "email": "", "website": "https://dataintelo.com/", "social": "",
        "notes": "Market research: AI crypto bot market $1.8B→$9.4B. 3Commas/Cryptohopper growing 35-48% YoY. NA dominant. Good market context.",
        "score": 40, "extracted_content": ""
    },
    {
        "source_query": "crypto trading bot companies United States 2025",
        "source_url": "https://en.ai-pedias.com/blog/ai-crypto-trading-bots-2026",
        "title": "AI Crypto Trading Bots Complete Guide (2026) — 3Commas vs Cryptohopper vs Pionex",
        "description": "3Commas (2.2M users, $15-79/mo), Cryptohopper (500K, $29-129/mo), Pionex (1M, free grid bots), Coinbase Advanced (5M MAU), Bitsgap (1M). 25% of 65M US crypto users = 16M using bots.",
        "found_date": now, "type": "source", "name": "AI-Pedias",
        "email": "", "website": "https://en.ai-pedias.com/", "social": "",
        "notes": "16M US crypto users use bots (25% of 65M). 3Commas 2.2M users, Pionex 1M. Key market stats for US-focused outreach.",
        "score": 45, "extracted_content": ""
    },
    # Phase 1, Query 7: forex automation software companies UK
    {
        "source_query": "forex automation software companies UK",
        "source_url": "https://eefx.co.uk/",
        "title": "EEFX Trading Systems | Automated Forex Trading Tools & AI Trading Software",
        "description": "UK forex automation: LunarAI ($197/yr entry), Fusion ($597 one-time), X36 ($1,997 flagship), PAMM managed capital. Copy-based automation, VPS-run robots.",
        "found_date": now, "type": "company", "name": "EEFX Trading Systems",
        "email": "info@fxsignalnetwork.com", "website": "https://eefx.co.uk/", "social": "",
        "notes": "UK forex automation company. 4 product tiers from $197/yr to $1,997. Direct UK angle. Contact: info@fxsignalnetwork.com (from FX Signal Network link).",
        "score": 60, "extracted_content": ""
    },
    {
        "source_query": "forex automation software companies UK",
        "source_url": "https://quantina.co.uk/",
        "title": "Quantina Ltd | Next-Gen cTrader cBots Indicators & Intelligence",
        "description": "London-based cTrader automation. News Trader cBots (£0-249), Candle Pattern Indicator (£10-75), Session Trader. 2013 founded. UK Company No. 11386654.",
        "found_date": now, "type": "company", "name": "Quantina Ltd",
        "email": "", "website": "https://quantina.co.uk/", "social": "",
        "notes": "London forex automation. cTrader cBots, news trader, candle patterns. UK Company No. 11386654. Founded 2013. Direct UK company.",
        "score": 55, "extracted_content": ""
    },
    {
        "source_query": "forex automation software companies UK",
        "source_url": "https://tradewiseuk.com/",
        "title": "Tradewise uk – Trading Bots",
        "description": "Tradewise UK: fully automated trading software for retail traders. Trade passively 24/7, no human intervention. Plug-and-play trading robots.",
        "found_date": now, "type": "company", "name": "Tradewise UK",
        "email": "", "website": "https://tradewiseuk.com/", "social": "",
        "notes": "UK automated trading robots company. Retail-focused. Plug-and-play. Direct UK trading bot company.",
        "score": 45, "extracted_content": ""
    },
    {
        "source_query": "forex automation software companies UK",
        "source_url": "https://blackhostltd.co.uk/",
        "title": "Blackhost Ltd. - Professional Trading Automation Solutions",
        "description": "UK fintech (since July 2024). MT4/MT5/cTrader automation. Custom EA development, 24/7 platform hosting, webhook integration.",
        "found_date": now, "type": "company", "name": "Blackhost Ltd.",
        "email": "", "website": "https://blackhostltd.co.uk/", "social": "",
        "notes": "UK fintech, trading automation since 2024. Custom EA dev, hosting, webhooks. MT4/MT5/cTrader. Direct UK company.",
        "score": 45, "extracted_content": ""
    },
    # Phase 1, Query 8: trading signal services United States reviews
    {
        "source_query": "trading signal services United States reviews",
        "source_url": "https://www.forexsignal.com/contact-us-forex-signal",
        "title": "Contact us at ForexSignal.com | Reach out to us anytime 24/7",
        "description": "ForexSignal.com: USA/CAN +1-800-525-1090, International +1-949-542-3500. Email: support@forexsignal.com. HQ: San Juan Capistrano, CA. $9.95-79/mo. 1998 founded.",
        "found_date": now, "type": "company", "name": "ForexSignal.com",
        "email": "support@forexsignal.com", "website": "https://www.forexsignal.com/", "social": "",
        "notes": "US forex signal service. Phone + email confirmed. San Juan Capistrano, CA. $9.95-79/mo. Founded 1998. Direct US contact info.",
        "score": 70, "extracted_content": ""
    },
    {
        "source_query": "trading signal services United States reviews",
        "source_url": "https://www.daytrading.com/trading-signals",
        "title": "Best Trading Signal Providers In 2026",
        "description": "NinjaTrader (US, 4.5 rating, 1.8M users) best US signal provider. Also: FXTM Signal Centre (FCA-regulated), FOREX.com, IG, Saxo. Independent: Sniper Trades ($199/mo Discord).",
        "found_date": now, "type": "source", "name": "DayTrading.com",
        "email": "", "website": "https://www.daytrading.com/", "social": "",
        "notes": "US trading signal review. NinjaTrader #1 (US, 1.8M users). Sniper Trades $199/mo Discord. FXTM Signal Centre FCA-regulated. Good US signal service leads.",
        "score": 45, "extracted_content": ""
    },
    {
        "source_query": "trading signal services United States reviews",
        "source_url": "https://fxsignalnetwork.com/contact-us",
        "title": "Premium Forex Trading Signals | FX Signal Network",
        "description": "FX Signal Network: info@fxsignalnetwork.com, +1 844-995-4006. Colorado Springs, CO. Forex/Comex/Combo plans. LLC registered.",
        "found_date": now, "type": "company", "name": "FX Signal Network",
        "email": "info@fxsignalnetwork.com", "website": "https://fxsignalnetwork.com/", "social": "",
        "notes": "US forex signal company. Colorado Springs. Email + phone confirmed. Direct US contact.",
        "score": 65, "extracted_content": ""
    },
    {
        "source_query": "trading signal services United States reviews",
        "source_url": "https://www.usaforexsignal.com/",
        "title_url": "USA Forex Signal — Best Forex Signals Provider",
        "title": "USA Forex Signal is a Best Forex Signals provider",
        "description": "USA Forex Signal: 400+ country coverage, SMS + email signals. EUR/USD, USD/CHF, GBP/USD, USD/JPY, AUD/USD, NZD/USD. 5-5.5% tax included pricing.",
        "found_date": now, "type": "company", "name": "USA Forex Signal",
        "email": "", "website": "https://www.usaforexsignal.com/", "social": "",
        "notes": "US-focused forex signal provider. 400+ country coverage. 6 currency pairs. Direct US company.",
        "score": 40, "extracted_content": ""
    },
    # Phase 1, Query 9: reddit crypto trading bot recommendations United States
    {
        "source_query": "reddit crypto trading bot recommendations United States",
        "source_url": "https://coincodecap.com/best-crypto-trading-bots",
        "title": "Crypto Trading Bots: 12 Best, Live-Tested 2026 | CoinCodeCap",
        "description": "12 bots tested with $2.4M real capital. Pionex winner (free, +28.4% ROI/mo). 3Commas (DCA), Bitsgap (grid), WunderTrading (copy), Mudrex (AI). Live equity curves shown.",
        "found_date": now, "type": "company", "name": "CoinCodeCap",
        "email": "", "website": "https://coincodecap.com/", "social": "",
        "notes": "Live-tested bot reviews. Pionex +28.4% ROI. 3Commas, Bitsgap, WunderTrading, Mudrex. Real capital tested. High-credibility review site.",
        "score": 55, "extracted_content": ""
    },
    {
        "source_query": "reddit crypto trading bot recommendations United States",
        "source_url": "https://ventureburn.com/10-ai-crypto-trading-bot-apps-discussed-by-reddit-users-in-2026",
        "title": "10 Best AI Crypto Trading Bots on Reddit (2026 Review)",
        "description": "Reddit-discussed bots: MoneyFlare (UK, 9.6/10), 3Commas (Estonia, 9.3/10), Cryptohopper, Pionex (Singapore, 9.0/10), Bitsgap (Estonia, 8.9/10), Coinrule (UK, 8.8/10), TradeSanta, Kryll.",
        "found_date": now, "type": "source", "name": "VentureBurn",
        "email": "", "website": "https://ventureburn.com/", "social": "",
        "notes": "Reddit-discussed bot rankings. MoneyFlare (UK) top rated 9.6/10. 3Commas 9.3, Pionex 9.0, Coinrule (UK) 8.8. Good Reddit sentiment data.",
        "score": 40, "extracted_content": ""
    },
    {
        "source_query": "reddit crypto trading bot recommendations United States",
        "source_url": "https://markets.businessinsider.com/news/stocks/bitsstrategy-unveils-next-generation-ai-crypto-trading-bot-for-one-click-smart-quant-trading-1036108415",
        "title": "BitsStrategy Unveils Next-Generation AI Crypto Trading Bot for One-Click Smart Quant Trading | Markets Insider",
        "description": "BitsStrategy (New York, May 2026): next-gen AI crypto bot. One-click smart quant trading. No coding needed. AI analysis + quant strategies + automated execution.",
        "found_date": now, "type": "company", "name": "BitsStrategy",
        "email": "", "website": "https://markets.businessinsider.com/", "social": "",
        "notes": "New York crypto bot startup. May 2026 launch. AI + quant + automated execution. US-based. Good US startup lead.",
        "score": 40, "extracted_content": ""
    },
    # Phase 1, Query 10: twitter crypto trading automation discussion
    {
        "source_query": "twitter crypto trading automation discussion",
        "source_url": "https://github.com/Layr-Labs/hypesignal/blob/main/HYBRID-TRADING.md",
        "title": "HYBRID-TRADING.md at main · Layr-Labs/hypesignal",
        "description": "AI-powered crypto trading agent monitoring Twitter/X influencers, sentiment analysis, auto-trades on HyperLiquid. TypeScript. 10 stars. Influencers: blknoiz06, dabit3, trading_axe.",
        "found_date": now, "type": "source", "name": "Layr-Labs / HypeSignal",
        "email": "", "website": "https://github.com/Layr-Labs/hypesignal", "social": "",
        "notes": "Open-source Twitter sentiment crypto trading bot (HyperLiquid). GitHub project. Active dev. Good insight into Twitter-based trading automation.",
        "score": 35, "extracted_content": ""
    },
    {
        "source_query": "twitter crypto trading automation discussion",
        "source_url": "https://github.com/jaimindp/Twitter_Activated_Crypto_Trading_Bot",
        "title": "jaimindp/Twitter_Activated_Crypto_Trading_Bot",
        "description": "Buys crypto via keyword detection in new tweets. 1-second execution. Tested on Kraken/Binance. Elon→Doge coin. Now www.lazytrade.io for Telegram version.",
        "found_date": now, "type": "source", "name": "jaimindp / LazyTrade",
        "email": "", "website": "https://github.com/jaimindp/Twitter_Activated_Crypto_Trading_Bot", "social": "",
        "notes": "Twitter-triggered crypto bot (GitHub). 1-sec execution. Elon→Doge. Now LazyTrade.io (Telegram). Good Twitter automation insight.",
        "score": 30, "extracted_content": ""
    },
    # Phase 1, Query 11: telegram crypto trading groups UK
    {
        "source_query": "telegram crypto trading groups UK",
        "source_url": "https://primexbt.com/for-traders/20-best-crypto-signals-telegram-groups/",
        "title": "20+ Best Crypto Signals Telegram Groups in 2026 | PrimeXBT",
        "description": "22 groups ranked. Learn2Trade (UK-based, 5 daily signals). Wolfx Signals (93.37% verified, 141K members). Rocket Wallet (31K+). CryptoSignals.org (60K+, £42/mo).",
        "found_date": now, "type": "source", "name": "PrimeXBT",
        "email": "", "website": "https://primexbt.com/", "social": "",
        "notes": "Telegram crypto signals directory. Learn2Trade (UK). Wolfx Signals 93.37% verified. Good Telegram group directory.",
        "score": 40, "extracted_content": ""
    },
    {
        "source_query": "telegram crypto trading groups UK",
        "source_url": "https://coingape.com/best-telegram-crypto-channels-list/",
        "title": "130+ Best Crypto Telegram Channels List 2026[Updated] - CoinGape",
        "description": "130+ channels. Wallstreet Queen Official (146K, free, 8.4 trust). Crypto Angels UK (48.7K, free). Full table: name, category, followers, access, trust score, contact.",
        "found_date": now, "type": "source", "name": "CoinGape",
        "email": "", "website": "https://coingape.com/", "social": "",
        "notes": "130+ Telegram crypto channels directory. Wallstreet Queen (146K). Crypto Angels UK (48.7K). Full contact table. Good UK Telegram lead source.",
        "score": 45, "extracted_content": ""
    },
    {
        "source_query": "telegram crypto trading groups UK",
        "source_url": "https://nftevening.com/best-crypto-signals/",
        "title": "19 Best Crypto Signal Groups in April 2026 — Ranked by Verified Accuracy",
        "description": "Wolfx Signals (93.37%, 141K, free+ $89/mo). Rocket Wallet (70%, 31K+, $150/mo). Learn2Trade (79%, £39/mo, £399 lifetime). CryptoSignals.org (75-90%, 60K+, £42/mo).",
        "found_date": now, "type": "source", "name": "NFT Evening",
        "email": "", "website": "https://nftevening.com/", "social": "",
        "notes": "Verified crypto signal group rankings. Wolfx 93.37%. Learn2Trade UK £39/mo. Good verified accuracy data for Telegram signals.",
        "score": 40, "extracted_content": ""
    },
    # Phase 1, Query 12: alternative to crypto trading bot United States
    {
        "source_query": "alternative to crypto trading bot United States",
        "source_url": "https://coincodecap.com/3commas-alternatives",
        "title": "Top 3Commas Alternatives 2026 [Must Read] - CoinCodeCap",
        "description": "Pionex (free, 0.05%), Bitsgap ($18.40/mo), Cryptohopper (free/$24.16/mo), WunderTrading (free/$9.95/mo), TradeSanta ($18/mo), OctoBot (free/$9.99/mo, DEX). 6 alternatives compared.",
        "found_date": now, "type": "source", "name": "CoinCodeCap",
        "email": "", "website": "https://coincodecap.com/", "social": "",
        "notes": "3Commas alternatives comparison. Pionex (free), Bitsgap, Cryptohopper, WunderTrading, TradeSanta, OctoBot (DEX support). Good alt product intel.",
        "score": 45, "extracted_content": ""
    },
    {
        "source_query": "alternative to crypto trading bot United States",
        "source_url": "https://fillbench.com/best-crypto-trading-bot-us",
        "title": "Best Crypto Trading Bot for US Traders (2026) | FillBench",
        "description": "US trader guide: 3Commas ($20/mo starter) for most US traders. Cryptohopper for visual strategy building. Binance.US/Coinbase fastest US-legal exchanges. Binance.com blocked (451), Bybit (403).",
        "found_date": now, "type": "source", "name": "FillBench",
        "email": "", "website": "https://fillbench.com/", "social": "",
        "notes": "US-specific bot guide. Binance.com blocked for US (451 error). Binance.US/Coinbase fastest. 3Commas $20/mo starter for US. Good US compliance intel.",
        "score": 50, "extracted_content": ""
    },
    {
        "source_query": "alternative to crypto trading bot United States",
        "source_url": "https://blockresearch.ai/blog/best-crypto-trading-bots-2026-compared",
        "title": "Best Crypto Trading Bots 2026: Compared and Costed",
        "description": "3Commas (most established), Cryptohopper (marketplace), Coinrule (no-code), vyn premium (risk management built-in). US stocks via Alpaca + SignalPipe ($29/mo webhook bridge).",
        "found_date": now, "type": "company", "name": "Block Research / SignalPipe",
        "email": "", "website": "https://blockresearch.ai/", "social": "",
        "notes": "US stock+CFD via Alpaca/Capital.com + SignalPipe webhook bridge ($29/mo). Block Research. Good US multi-asset automation angle.",
        "score": 45, "extracted_content": ""
    },
    # Phase 1, Query 13: trading bot vs manual trading discussion UK
    {
        "source_query": "trading bot vs manual trading discussion UK",
        "source_url": "https://www.reddit.com/r/Trading/comments/1s3cjs7/do_trading_bots_outperform_manual_trading_or_does/",
        "title": "Do trading bots outperform manual trading, or does human analysis still win? : r/Trading",
        "description": "Active Reddit debate: bots = 24/7, emotionless, instant execution vs humans = adaptability, sentiment, macro awareness. Consensus: automation wins for rule-based strategies, humans for regime shifts.",
        "found_date": now, "type": "source", "name": "",
        "email": "", "website": "https://www.reddit.com/r/Trading/", "social": "",
        "notes": "Reddit r/Trading: bot vs manual debate. Active discussion. Bots win for consistency, humans for regime shifts. Good audience insight.",
        "score": 25, "extracted_content": ""
    },
    {
        "source_query": "trading bot vs manual trading discussion UK",
        "source_url": "https://blockresearch.ai/blog/algorithmic-vs-manual-trading",
        "title": "Algorithmic vs Manual Trading: Which One Wins, and When Neither Does | Block Research",
        "description": "Block Research deep dive: algos good for consistency, humans good for regime breaks/news/illiquid markets. 'Automation ≠ edge' — automating a losing strategy loses faster. Hybrid = most serious traders.",
        "found_date": now, "type": "company", "name": "Block Research",
        "email": "", "website": "https://blockresearch.ai/", "social": "",
        "notes": "Block Research: algo vs manual deep dive. Key insight: 'automation ≠ edge'. Hybrid approach = most serious traders. Good educational content.",
        "score": 40, "extracted_content": ""
    },
    {
        "source_query": "trading bot vs manual trading discussion UK",
        "source_url": "https://www.ebc.com/forex/manual-trading-or-ai-trading-bot-pros-and-cons",
        "title": "Manual Trading or AI Trading Bot? Pros and Cons",
        "description": "EBc.com: manual = control, adaptability, intuition vs AI bot = speed, 24/7, no emotion. AI bots struggle with regime changes outside training data. Hybrid = best of both.",
        "found_date": now, "type": "source", "name": "EBC",
        "email": "", "website": "https://www.ebc.com/", "social": "",
        "notes": "EBC: manual vs AI bot pros/cons. AI bots = speed + 24/7 + no emotion. Struggle with regime change. Hybrid recommended. Good educational content.",
        "score": 35, "extracted_content": ""
    },
    # Phase 3, Contact Query 1: crypto trading bot companies UK contact email 2025
    {
        "source_query": "crypto trading bot companies UK contact email 2025",
        "source_url": "https://www.luxoft.com/services/trading-software-development",
        "title": "Trading software development company | Luxoft",
        "description": "Luxoft: custom trading software development. Contact form available. Global fintech software company.",
        "found_date": now, "type": "company", "name": "Luxoft",
        "email": "", "website": "https://www.luxoft.com/contact-form", "social": "",
        "notes": "Luxoft trading software dev. Contact form: https://www.luxoft.com/contact-form. Global fintech. Large company.",
        "score": 35, "extracted_content": ""
    },
    {
        "source_query": "crypto trading bot companies UK contact email 2025",
        "source_url": "https://revenuebase.ai/companies/browse/trading-automation-software-companies",
        "title": "Top 25 Trading automation software companies Worldwide",
        "description": "25 trading automation software companies worldwide. 3,272 companies total, 42,820 professional contacts, 15,278 with verified work emails.",
        "found_date": now, "type": "source", "name": "RevenueBase",
        "email": "", "website": "https://revenuebase.ai/companies/browse/trading-automation-software-companies", "social": "",
        "notes": "RevenueBase: 3,272 trading automation companies, 42,820 contacts, 15,278 verified emails. Goldmine directory for B2B outreach.",
        "score": 50, "extracted_content": ""
    },
    {
        "source_query": "crypto trading bot companies UK contact email 2025",
        "source_url": "https://www.effectivesoft.com/blog/top-trading-software-development-companies.html",
        "title": "Top 10 trading software development companies in USA - EffectiveSoft",
        "description": "EffectiveSoft: top 10 US trading software dev companies. Contact form with name, corporate email, phone, company. 1-800-288-9659 phone.",
        "found_date": now, "type": "company", "name": "EffectiveSoft",
        "email": "", "phone": "1-800-288-9659", "website": "https://www.effectivesoft.com/blog/top-trading-software-development-companies.html", "social": "",
        "notes": "EffectiveSoft: US trading software dev. Phone: 1-800-288-9659. Contact form. Top 10 list. Good US B2B lead.",
        "score": 40, "extracted_content": ""
    },
    {
        "source_query": "crypto trading bot companies UK contact email 2025",
        "source_url": "https://itechcraft.com/expertise/trading/",
        "title": "Custom Trading Software Development Services - IT Craft",
        "description": "IT Craft: custom trading software development. Contact: https://itechcraft.com/contact/. Specialized in trading platforms.",
        "found_date": now, "type": "company", "name": "IT Craft",
        "email": "", "website": "https://itechcraft.com/contact/", "social": "",
        "notes": "IT Craft: custom trading software dev. Contact: https://itechcraft.com/contact/. Specialised in trading platforms.",
        "score": 35, "extracted_content": ""
    },
    {
        "source_query": "crypto trading bot companies UK contact email 2025",
        "source_url": "https://www.biz4group.com/blog/top-custom-trading-software-development-companies-in-usa",
        "title": "top 15 trading software development companies in USA - Biz4Group LLC",
        "description": "Biz4Group: top 15 US trading software dev companies. Multi-asset (stock, forex, crypto, AI-powered bots).",
        "found_date": now, "type": "company", "name": "Biz4Group LLC",
        "email": "", "website": "https://www.biz4group.com/", "social": "",
        "notes": "Biz4Group: US trading software dev. Multi-asset (stock/forex/crypto). AI-powered bots. Good US B2B lead.",
        "score": 40, "extracted_content": ""
    },
    # Phase 3, Contact Query 2: forex signal service providers USA contact
    {
        "source_query": "forex signal service providers USA contact",
        "source_url": "https://www.forexsignal.com/contact-us-forex-signal",
        "title": "Contact us at ForexSignal.com | Reach out to us anytime 24/7",
        "description": "ForexSignal.com: USA +1-800-525-1090, International +1-949-542-3500. support@forexsignal.com. San Juan Capistrano, CA. $9.95-79/mo. 1998 founded.",
        "found_date": now, "type": "company", "name": "ForexSignal.com",
        "email": "support@forexsignal.com", "phone": "+1-800-525-1090", "website": "https://www.forexsignal.com/", "social": "",
        "notes": "US forex signal service. Phone: +1-800-525-1090 (US), +1-949-542-3500 (intl). Email: support@forexsignal.com. CA HQ. Founded 1998.",
        "score": 75, "extracted_content": ""
    },
    {
        "source_query": "forex signal service providers USA contact",
        "source_url": "https://www.usaforexsignal.com/",
        "title": "USA Forex Signal — Best Forex Signals Provider",
        "description": "USA Forex Signal: 400+ country coverage. SMS + email signals. 6 currency pairs. 5-5.5% tax included. WhatsApp/Skype/Telegram support.",
        "found_date": now, "type": "company", "name": "USA Forex Signal",
        "email": "", "website": "https://www.usaforexsignal.com/", "social": "",
        "notes": "US forex signal provider. 400+ countries. SMS+email. WhatsApp/Skype/Telegram. 6 currency pairs.",
        "score": 45, "extracted_content": ""
    },
    # Phase 3, Contact Query 3: trading automation software companies contact information
    {
        "source_query": "trading automation software companies contact information",
        "source_url": "https://www.luxoft.com/contact-form",
        "title": "Contact Luxoft | Trading Software Development",
        "description": "Luxoft contact form: https://www.luxoft.com/contact-form. Trading software development expertise.",
        "found_date": now, "type": "company", "name": "Luxoft",
        "email": "", "website": "https://www.luxoft.com/contact-form", "social": "",
        "notes": "Luxoft contact: https://www.luxoft.com/contact-form. Trading software dev.",
        "score": 35, "extracted_content": ""
    },
    {
        "source_query": "trading automation software companies contact information",
        "source_url": "https://revenuebase.ai/companies/browse/trading-automation-software-companies",
        "title": "Top 25 Trading automation software companies Worldwide",
        "description": "RevenueBase: 3,272 trading automation companies, 42,820 contacts, 15,278 verified work emails. Browse by country/region.",
        "found_date": now, "type": "source", "name": "RevenueBase",
        "email": "", "website": "https://revenuebase.ai/companies/browse/trading-automation-software-companies", "social": "",
        "notes": "RevenueBase directory: 3,272 trading automation companies, 15,278 verified emails. B2B goldmine.",
        "score": 50, "extracted_content": ""
    },
    {
        "source_query": "trading automation software companies contact information",
        "source_url": "https://www.effectivesoft.com/blog/top-trading-software-development-companies.html",
        "title": "Top 10 trading software development companies in USA - EffectiveSoft",
        "description": "EffectiveSoft: contact form + 1-800-288-9659. Corporate email, phone, company name required. NDA available.",
        "found_date": now, "type": "company", "name": "EffectiveSoft",
        "email": "", "phone": "1-800-288-9659", "website": "https://www.effectivesoft.com/", "social": "",
        "notes": "EffectiveSoft: 1-800-288-9659. Contact form. NDA available. US trading software dev.",
        "score": 40, "extracted_content": ""
    },
    {
        "source_query": "trading automation software companies contact information",
        "source_url": "https://itechcraft.com/contact/",
        "title": "Contact IT Craft | Custom Trading Software",
        "description": "IT Craft contact: https://itechcraft.com/contact/. Custom trading software development services.",
        "found_date": now, "type": "company", "name": "IT Craft",
        "email": "", "website": "https://itechcraft.com/contact/", "social": "",
        "notes": "IT Craft: https://itechcraft.com/contact/. Custom trading software.",
        "score": 35, "extracted_content": ""
    },
    {
        "source_query": "trading automation software companies contact information",
        "source_url": "https://www.biz4group.com/blog/top-custom-trading-software-development-companies-in-usa",
        "title": "top 15 trading software development companies in USA - Biz4Group LLC",
        "description": "Biz4Group: top 15 US trading software dev companies. Multi-asset trading platforms. AI-powered bots.",
        "found_date": now, "type": "company", "name": "Biz4Group LLC",
        "email": "", "website": "https://www.biz4group.com/", "social": "",
        "notes": "Biz4Group: US trading software dev. Multi-asset. AI bots. 15 company directory.",
        "score": 40, "extracted_content": ""
    },
]

# Deduplicate by URL
seen = set()
unique = []
for lead in sorted(leads, key=lambda x: x.get("score", 0), reverse=True):
    key = lead["source_url"]
    if key not in seen:
        seen.add(key)
        unique.append(lead)
unique = unique[:50]

summary = {
    "scan_date": now,
    "niche": "crypto traders interested in trading bots and automation",
    "total_found": len(leads),
    "unique_leads": len(unique),
    "with_email": sum(1 for l in unique if l.get("email")),
    "with_name": sum(1 for l in unique if l.get("name")),
    "with_phone": sum(1 for l in unique if l.get("phone")),
    "high_quality": sum(1 for l in unique if l.get("score", 0) >= 50),
}

output = {"summary": summary, "leads": unique}

with open(OUTPUT_FILE, "w") as f:
    json.dump(output, f, indent=2)

with open(OUTPUT_CSV, "w", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=[
        "score", "type", "title", "name", "email", "website", "social",
        "source_url", "description", "notes", "found_date"
    ])
    writer.writeheader()
    for lead in unique:
        writer.writerow({k: lead.get(k, "") for k in writer.fieldnames})

print(f"LEAD GEN SCAN COMPLETE")
print(f"Date: {summary['scan_date']}")
print(f"Niche: {summary['niche']}")
print(f"Total leads: {summary['unique_leads']}")
print(f"With email: {summary['with_email']}")
print(f"With phone: {summary['with_phone']}")
print(f"With name: {summary['with_name']}")
print(f"High quality (>=50): {summary['high_quality']}")
print()
print("TOP 15 LEADS:")
for i, lead in enumerate(unique[:15], 1):
    print(f"{i}. [{lead.get('score', 0)}] {lead.get('title', 'Untitled')[:70]}")
    if lead.get("name"): print(f"   Name: {lead['name']}")
    if lead.get("email"): print(f"   Email: {lead['email']}")
    if lead.get("phone"): print(f"   Phone: {lead['phone']}")
    if lead.get("source_url"): print(f"   URL: {lead['source_url'][:80]}")
