/* =====================================================================
   PULSE ARENA — i18n.js
   Centralised dictionary (EN / RU), lookup with {placeholders}, language detection
   (browser / Windows display language), persistence in localStorage and DOM translation.
   ===================================================================== */
(function () {
  'use strict';

  var DICT = {
    en: {
      'a11y.skip': 'Skip to content',
      'aria.nav': 'Main navigation', 'aria.collapse': 'Collapse / expand sidebar', 'aria.language': 'Interface language', 'aria.profileMenu': 'Profile menu',
      'brand.tag': 'A competitive trading game for everyone',
      'hero.title': 'READ THE MARKET. BEAT THE PLAYERS.',
      'hero.text': 'Enter competitive trading tournaments, make your moves, and climb the leaderboard.',
      'hero.explore': 'EXPLORE TOURNAMENTS', 'hero.how': 'HOW IT WORKS',

      'auth.p1': 'Short 15-minute tournaments with identical starting capital',
      'auth.p2': 'Professional chart terminal with six OTC assets',
      'auth.p3': 'Your trading account starts at $0. Tournament capital is provided separately.',
      'auth.title': 'Create your player account', 'auth.subtitle': 'Sign in securely with your Google account.',
      'auth.google': 'Continue with Google',
      'auth.terms.pre': 'By continuing you confirm that you are 18+ and accept the', 'auth.terms.link': 'Terms of Service', 'auth.terms.and': 'and', 'auth.privacy.link': 'Privacy Policy',

      'nav.home': 'Home', 'nav.dashboard': 'Home', 'nav.tournaments': 'Tournaments', 'nav.trading': 'Trading', 'nav.leaderboard': 'Leaderboard', 'nav.profile': 'Profile',
      'nav.wallet': 'Wallet', 'nav.settings': 'Settings', 'nav.support': 'Support', 'nav.notifications': 'Notifications', 'nav.logout': 'Log out',
      'user.status': 'Verified player',
      'topbar.balance': 'Balance', 'topbar.demo': 'DEMO',
      'search.placeholder': 'Search pages, assets, tournaments', 'search.page': 'Page', 'search.asset': 'Asset', 'search.tournament': 'Tournament', 'search.none': 'Nothing found',

      'common.all': 'All', 'common.cancel': 'Cancel', 'common.cancelUp': 'CANCEL', 'common.close': 'Close', 'common.confirm': 'Confirm', 'common.done': 'Done',
      'common.edit': 'Edit', 'common.manage': 'Manage', 'common.retry': 'Retry', 'common.save': 'Save', 'common.viewAll': 'View all',

      'u.s': 's', 'u.m': 'm', 'u.h': 'h', 'u.d': 'd', 'u.min': 'min',
      'status.upcoming': 'Upcoming', 'status.registration': 'Registration open', 'status.closed': 'Registration closed', 'status.live': 'Live', 'status.completed': 'Completed',
      'tab.upcoming': 'Upcoming', 'tab.registration': 'Registration open', 'tab.live': 'Live', 'tab.completed': 'Completed',

      'dash.current': 'Current tournament', 'dash.markets': 'Markets', 'dash.stats': 'Player statistics', 'dash.leaderboard': 'Leaderboard',
      'dash.recent': 'Recent results', 'dash.noResults': 'No results yet', 'dash.noResultsText': 'Your finished tournaments will appear here.',

      'stat.total': 'Total tournaments', 'stat.wins': 'Wins', 'stat.winRate': 'Win rate', 'stat.best': 'Best result', 'stat.rating': 'Rating', 'stat.rank': 'Rank',

      't.type': 'Sprint tournament', 't.subtitle': 'Identical capital for every player. Best return in 15 minutes wins.',
      't.entry': 'Entry fee', 't.players': 'Players', 't.prizePool': 'Prize pool', 't.upTo': 'up to {v}', 't.duration': 'Duration', 't.startBalance': 'Starting balance', 't.startTime': 'Start time',
      't.distribution': 'Prize distribution', 't.places': 'Places', 't.place': 'Place', 't.estimate': 'Estimate',
      't.startsIn': 'Starts in', 't.ended': 'Ended', 't.regOpensIn': 'Registration opens in',
      't.join': 'JOIN TOURNAMENT', 't.entered': 'You are in', 't.full': 'Tournament is full', 't.regClosed': 'Registration closed',
      't.enterTerminal': 'ENTER TERMINAL', 't.viewLive': 'View live', 't.results': 'VIEW RESULTS', 't.details': 'Details',
      't.emptyTitle': 'No tournaments available', 't.emptyText': 'There are no tournaments in this category right now.',
      't.feeNote': 'All collected entry fees go into the published prize pool.',
      't.fairTitle': 'Server-authoritative', 't.fairText': 'In production, entries, prize pools, trade results and rankings are validated and finalised only by the trusted backend. This screen shows estimates.',
      'live.endsIn': 'Ends in',

      'td.back': 'All tournaments', 'td.overview': 'Overview', 'td.rules': 'Rules', 'td.conditions': 'Entry conditions', 'td.restrictions': 'Trading restrictions',
      'td.participants': 'Participants', 'td.standings': 'Live standings', 'td.noPlayers': 'No participants yet', 'td.noPlayersText': 'Be the first to join this tournament.',
      'td.moreWillJoin': 'The start countdown begins only after at least three real players have joined. Real tournaments never include bots.',
      'td.notFound': 'Tournament not found', 'td.notFoundText': 'This tournament does not exist or is no longer available.',
      'td.prizeNeedPlayers': 'Prizes are calculated once at least {minp} players have entered.',
      'td.serverAuth': 'Estimates only. Final prizes are calculated by the server.',
      'td.rule1': 'Every player starts with the same tournament balance of {bal}.',
      'td.rule2': 'The tournament lasts {min} minutes. The highest final balance wins.',
      'td.rule3': 'Up to {max} players can enter; at least {minp} real players are required.',
      'td.rule4': 'All collected entry fees form the prize pool.',
      'td.rule5': 'Rankings are calculated by the server from official prices only.',
      'td.rule6': 'Real tournaments contain real players only; bots are never added.',
      'td.cond1': 'Entry fee of {fee} is charged from your account balance as soon as you join.',
      'td.cond2': 'One entry per account.',
      'td.cond3': 'The start countdown begins only when at least three players have joined.',
      'td.cond4': 'You can leave and get an immediate refund until two minutes before the start.',
      'td.restr1': 'Tournament trades use only the tournament balance, never your account balance.',
      'td.restr2': 'Trades must expire before the tournament ends.',
      'td.restr3': 'Up to {max} active trades at the same time.',
      'td.restr4': 'If your tournament balance reaches $0, one $1 restoration can return it to $1,000.',
      'td.restr5': 'Only one balance restoration attempt is allowed per tournament.',

      'join.title': 'Confirm tournament entry', 'join.balance': 'Current balance', 'join.afterBalance': 'Balance after entry',
      'join.r1': 'Everyone starts with {bal} of tournament capital and trades for {min} minutes.',
      'join.r2': 'All collected entry fees form the published prize pool.',
      'join.r3': 'Your entry fee is refundable until two minutes before the scheduled start.',
      'join.r4': 'Results and payouts are finalised by the server.',
      'join.confirmText': 'I understand the rules and confirm my entry.', 'join.confirm': 'CONFIRM ENTRY',
      'join.success': 'You are in!', 'join.successText': 'Entry to {name} is confirmed. Get ready for the start.',
      'leave.btn': 'Withdraw my entry', 'leave.title': 'Withdraw entry?', 'leave.text': 'Your entry fee of {fee} will be refunded to your balance.', 'leave.confirm': 'Withdraw', 'leave.done': 'Entry withdrawn and refunded',

      'res.position': 'Position', 'res.finalBalance': 'Final balance', 'res.return': 'Total return', 'res.prize': 'Prize', 'res.finalBoard': 'Final leaderboard',
      'res.modalTitle': 'Tournament finished', 'res.credited': 'Your winnings will be credited to your trading balance within a few minutes.', 'res.noPrize': 'No prize this time. Your result counts towards your rating.',

      'lb.subtitle': 'Rankings are built from completed tournaments.', 'lb.rank': 'Rank', 'lb.player': 'Player', 'lb.points': 'Points', 'lb.pts': 'pts', 'lb.wins': 'Wins', 'lb.you': 'YOU',
      'lb.yourPosition': 'Your position', 'lb.p.day': 'Daily', 'lb.p.week': 'Weekly', 'lb.p.month': 'Monthly', 'lb.p.all': 'All time',
      'lb.emptyTitle': 'No ranked players yet', 'lb.emptyText': 'Finish a tournament to enter the ranking.',
      'lb.botHint': 'Bots appear only in the separate, non-ranked demo tournament. Real tournaments are bot-free.',

      'profile.registered': 'Registered', 'profile.bestResult': 'Best result', 'profile.losses': 'Losses', 'profile.copied': 'Player ID copied',
      'profile.activity': 'Recent activity', 'profile.noActivity': 'No activity yet', 'profile.noActivityText': 'Your transactions and results will appear here.',
      'profile.noHistory': 'No tournament history', 'profile.noHistoryText': 'Join your first tournament to start building your record.',
      'profile.achievements': 'Achievements', 'profile.localOnly': 'Profile saved on this device only: the server is unavailable.',
      'profile.tab.overview': 'Overview', 'profile.tab.history': 'Tournament history', 'profile.tab.stats': 'Trading statistics', 'profile.tab.ach': 'Achievements',
      'tr.date': 'Date', 'tr.asset': 'Asset',
      'ps.trades': 'Closed trades', 'ps.winRate': 'Trade win rate', 'ps.won': 'Winning trades', 'ps.lost': 'Losing trades', 'ps.pnl': 'Net result', 'ps.bestTrade': 'Best trade',
      'ps.empty': 'No trading statistics', 'ps.emptyText': 'Place your first trade in the terminal.',
      'avatar.change': 'Change avatar', 'avatar.remove': 'Remove', 'avatar.title': 'New public avatar', 'avatar.hint': 'This picture is visible to other players. It is cropped to a square.',
      'avatar.saved': 'Avatar updated', 'avatar.removed': 'Avatar removed',
      'name.title': 'Change nickname', 'name.label': 'Nickname', 'name.hint': '3–16 characters: Latin letters, digits and underscore. Visible to other players.', 'name.saved': 'Nickname updated',

      'ach.first_win.name': 'First Victory', 'ach.first_win.desc': 'Win a tournament.',
      'ach.rising.name': 'Rising Player', 'ach.rising.desc': 'Gain 30 rating points.',
      'ach.ten.name': 'Ten Tournaments', 'ach.ten.desc': 'Complete 10 tournaments.',
      'ach.top10.name': 'Top 10', 'ach.top10.desc': 'Finish in the top 10 of a tournament with 10+ players.',
      'ach.perfect.name': 'Perfect Run', 'ach.perfect.desc': 'Win every trade in a tournament (at least 3 trades).',
      'ach.consistent.name': 'Consistent Trader', 'ach.consistent.desc': 'Win 10 trades while keeping a 55%+ win rate.',
      'ach.unlocked': 'Unlocked', 'ach.unlockedCount': 'unlocked',

      'wallet.subtitle': 'Trading account balance, deposits, withdrawals and transaction records.', 'wallet.overview': 'Overview', 'wallet.historyTab': 'Transactions',
      'wallet.virtual': 'Trading account balance', 'wallet.virtualHint': 'New accounts start at $0. Tournament starting capital is kept separate.',
      'wallet.available': 'Available', 'wallet.inPlay': 'In open trades', 'wallet.history': 'Balance history', 'wallet.noHistory': 'Balance history appears after your first transactions.',
      'wallet.real': 'Trading account', 'wallet.notConfigured': 'Server processing required', 'wallet.realHint': 'Preview requests are not transfers. Deploy the secure payment backend before accepting deposits or withdrawals.',
      'wallet.deposit': 'Deposit', 'wallet.withdraw': 'Withdraw', 'wallet.separate': 'Tournament starting capital and the trading account balance are kept separate.',
      'wallet.unavailable': 'Server processing required', 'wallet.unavailableText': 'Preview mode does not move money. Deploy the secure server functions and payment verification before accepting real transfers.',
      'wallet.recent': 'Recent transactions', 'wallet.pending': 'Pending', 'wallet.noPending': 'No pending transactions', 'wallet.noPendingText': 'Stakes of open trades are shown here until they settle.',
      'wallet.noTx': 'No transactions', 'wallet.noTxText': 'Transactions will appear here.', 'wallet.closesAt': 'Closes at',
      'tx.completed': 'Completed', 'tx.pending': 'Pending',
      'tx.type.entry': 'Tournament entry', 'tx.type.reward': 'Tournament reward', 'tx.type.deposit': 'Deposit', 'tx.type.withdrawal': 'Withdrawal', 'tx.type.refund': 'Refund', 'tx.type.bonus': 'Account adjustment', 'tx.type.restore': 'Tournament balance restore', 'tx.type.trade': 'Trade result',
      'tx.entry': 'Entry to {name}', 'tx.reward': 'Prize for place {rank} in {name}', 'tx.refund': 'Refund for {name}', 'tx.bonus': 'Account adjustment', 'tx.restore': 'Tournament balance restored for {name}', 'tx.trade': 'Trade on {asset}',

      'notif.allRead': 'You are all caught up.', 'notif.unread': '{n} unread', 'notif.unreadTab': 'Unread', 'notif.markAll': 'Mark all as read', 'notif.markedAll': 'All notifications marked as read', 'notif.new': 'New',
      'notif.emptyTitle': 'No notifications', 'notif.emptyText': 'Tournament updates, rewards and achievements will appear here.',
      'notif.joined.title': 'Registration confirmed', 'notif.joined.body': 'You entered {name}.',
      'notif.soon.title': 'Tournament starting soon', 'notif.soon.body': '{name} starts in less than a minute.',
      'notif.completed.title': 'Tournament completed', 'notif.completed.body': '{name}: you finished #{rank} of {total}.',
      'notif.achievement.title': 'New achievement unlocked', 'notif.achievement.body': '{name}',
      'notif.rank.title': 'You moved up in the ranking', 'notif.rank.body': 'Your new position is #{rank}.',
      'notif.reward.title': 'Reward credited', 'notif.reward.body': '{amount} for {name} was added to your balance.',
      'notif.welcome.title': 'Welcome to PULSE ARENA', 'notif.welcome.body': 'Your account starts at $0. Tournament capital is separate.',
      'notif.refund.title': 'Entry refunded', 'notif.refund.body': 'Your entry to {name} was refunded.',

      'set.subtitle': 'Account, appearance, language, notifications and security.', 'set.account': 'Account', 'set.publicNote': 'Public avatar and nickname', 'set.email': 'Email',
      'set.google': 'Google account', 'set.password': 'Extra access password', 'set.passwordHint': 'An additional local lock after Google sign-in.', 'set.manageGoogle': 'Google security',
      'set.appearance': 'Appearance', 'set.dark': 'Dark theme', 'set.default': 'Default', 'set.light': 'Light theme', 'set.soon': 'Coming soon', 'set.language': 'Language',
      'set.sound': 'Sound', 'set.soundTrades': 'Trade sounds', 'set.soundTradesHint': 'Soft sounds when a trade opens and closes.',
      'set.notifications': 'Notifications', 'set.nTournaments': 'Tournament notifications', 'set.nTournamentsHint': 'Reminders before your tournament starts.',
      'set.nResults': 'Results notifications', 'set.nResultsHint': 'Trade results and tournament outcomes.', 'set.nNews': 'Product announcements', 'set.nNewsHint': 'New features and events.',
      'set.security': 'Security', 'set.lastSignIn': 'Last sign-in', 'set.thisDevice': 'This device', 'set.signoutAll': 'Sign out of all devices', 'set.signoutAllHint': 'Revoke every active session.',
      'set.signoutAllUnavail': 'Deploy a trusted Cloud Function that calls Firebase Admin Auth revokeRefreshTokens(uid), then connect this control to that function. See the deployment notes.',
      'set.sec1': 'The optional extra password and six-digit PIN are device-local UI locks; they are not a replacement for server authentication.', 'set.sec2': 'Balances and results must be protected by server-side rules and trusted functions.', 'set.sec3': 'Log out on shared devices after playing.',
      'set.danger': 'Danger zone', 'reset.title': 'Reset local account data', 'reset.hint': 'Deletes local trades, history and tournament data on this device. Your account balance remains $0 unless the administrator credited it.',
      'reset.text': 'All local trades, transactions, tournaments and achievements will be erased. This cannot be undone.', 'reset.confirm': 'Reset account', 'reset.done': 'Account reset',
      'logout.title': 'Log out?', 'logout.text': 'You will need to sign in with Google again to continue.',

      'sup.subtitle': 'Answers, chat with support and system status.', 'sup.faq': 'Frequently asked questions', 'sup.contact': 'Contact support', 'sup.subject': 'Subject', 'sup.message': 'Message',
      'sup.send': 'Send message', 'sup.sent': 'Message sent', 'sup.status': 'System status', 'sup.stAuth': 'Authentication', 'sup.stProfile': 'Profile sync', 'sup.stMarket': 'Market feed', 'sup.stPay': 'Payments',
      'sup.ok': 'Operational', 'sup.down': 'Unavailable', 'sup.local': 'Local only', 'sup.legal': 'Legal', 'sup.attribution': 'Charts powered by',
      'faq.q1': 'How does a tournament work?', 'faq.a1': 'Every player receives the same $1,000 tournament balance and trades for 15 minutes. The highest final balance wins. Entry costs {fee}.',
      'faq.q2': 'How is account funding handled?', 'faq.a2': 'New trading accounts start at $0. Deposit and withdrawal processing needs the secure server backend.',
      'faq.q3': 'Do new accounts get a welcome gift?', 'faq.a3': 'No. New trading accounts start at $0. Tournament starting capital is separate.',
      'faq.q4': 'How is a trade settled?', 'faq.a4': 'Pick BUY / UP or SELL / DOWN and an expiration. At expiry the official price is compared with your entry price. A correct call pays the asset payout; an equal price refunds your stake.',
      'faq.q5': 'What does OTC mean?', 'faq.a5': 'OTC assets are quoted by the platform around the clock. Each asset has its own payout percentage.',
      'faq.q6': 'How are prizes split?', 'faq.a6': '2–4 players: winner takes all. 5–9 players: 70% / 30%. 10–30 players: 60% / 25% / 15%.',

      'how.title': 'How PULSE ARENA works', 'how.ok': 'GOT IT',
      'how.s1.t': 'Join a tournament', 'how.s1.d': 'Pay the entry fee and receive the same $1,000 tournament starting balance as every other player.',
      'how.s2.t': 'Read the market', 'how.s2.d': 'Open the terminal, study the chart and place BUY / UP or SELL / DOWN trades with a chosen expiration.',
      'how.s3.t': 'Beat the players', 'how.s3.d': 'When the timer ends, the player with the highest balance wins the biggest share of the prize pool.',
      'how.s4.t': 'Climb the ranking', 'how.s4.d': 'Earn rating, points and achievements, and reach the top of the leaderboard.',
      'how.note': 'Tournament capital is separate from the trading account. Real balances and prizes require the trusted backend.',
      'terms.title': 'Terms of Service', 'privacy.title': 'Privacy Policy', 'legal.demoNote': 'Summary for the demo release. A full legal text must be reviewed before launch.',
      'terms.body': 'PULSE ARENA provides trading and tournament features. Account balances and payment requests are processed only when the trusted backend and payment integrations are enabled.\n\nYou must be at least 18 years old. You are responsible for keeping your Google account secure.\n\nTournament results, rankings and rewards must be validated by the platform server. Attempts to manipulate prices, balances or results may lead to account suspension.\n\nThe service is provided as is. Features, assets and payouts may change.',
      'privacy.body': 'We use Google sign-in to identify you. We store your public nickname and avatar so other players can see them.\n\nYour email is used only to identify your account and is never shown to other players.\n\nGame data is stored in your browser and, in production, on secure servers. You can reset your game data in Settings.',

      'tr.assets': 'OTC assets', 'tr.open': 'Open', 'tr.timeframe': 'Timeframe', 'tr.chartType': 'Chart type', 'ct.candles': 'Candles', 'ct.bars': 'Bars', 'ct.line': 'Line', 'ct.area': 'Area',
      'tf.seconds': 'Seconds', 'tf.minutes': 'Minutes', 'tf.hours': 'Hours', 'tf.days': 'Days',
      'tr.vol': 'Vol', 'tr.candleLeft': 'Time until the candle closes', 'tr.endTitle': 'You have reached the end of the chart history', 'tr.endText': 'Only {n} candles are available for this timeframe.', 'tr.goLatest': 'Go to latest',
      'tr.controls': 'Trading controls', 'tr.acctMain': 'Main', 'tr.acctTournament': 'Tournament', 'tr.acctTournamentOff': 'Available while you are in a live tournament', 'tr.tBalance': 'Tournament balance', 'tr.available': 'Available balance',
      'tr.switchToTournament': 'Trade in tournament', 'tr.expiration': 'Expiration', 'tr.closesAt': 'closes at', 'tr.amount': 'Amount', 'tr.decrease': 'Decrease amount', 'tr.increase': 'Increase amount',
      'tr.payout': 'Payout', 'tr.profit': 'Profit', 'tr.buyUp': 'BUY / UP', 'tr.sellDown': 'SELL / DOWN',
      'tr.settleNote': 'Trades settle at the official OTC price at expiry. Equal price returns the stake.',
      'tr.positions': 'Open positions', 'tr.history': 'Trade history', 'tr.noPositions': 'No open positions', 'tr.noPositionsText': 'Place a BUY or SELL trade to see it here.',
      'tr.noHistory': 'No trades', 'tr.noHistoryText': 'Your completed trades will appear here.', 'tr.entry': 'Entry', 'tr.exit': 'Exit', 'tr.now': 'Now', 'tr.potential': 'Potential', 'tr.result': 'Result',
      'hf.all': 'All', 'hf.win': 'Winning', 'hf.loss': 'Losing', 'hf.active': 'Active', 'hs.active': 'Active', 'hs.won': 'Won', 'hs.lost': 'Lost', 'hs.draw': 'Draw',
      'dir.up': 'BUY', 'dir.down': 'SELL',
      'tr.toast.won': 'Trade won {amount}', 'tr.toast.lost': 'Trade closed {amount}', 'tr.toast.draw': 'Trade closed at the entry price. Stake returned.', 'tr.settledAway': '{n} trade(s) settled while you were away',
      'net.restored': 'Connection restored',

      't.waitingPlayers': 'Waiting for players', 't.playersNeeded': '{n} more needed', 't.leaveLocked': 'Leaving is locked within two minutes of the start.', 'td.noBots': 'This is a real tournament. Bots are not included.',
      'demo.title': 'Bot demo', 'demo.subtitle': 'A private, unranked tournament simulation. It is not saved and does not affect your account.', 'demo.start': 'Start bot tournament', 'demo.end': 'End tournament', 'demo.waiting': 'Start a bot tournament whenever you are ready.', 'demo.active': 'Demo tournament in progress', 'demo.restore': 'Restore to $1,000 once', 'demo.restoreDone': 'Demo balance restored once. No funds were deducted.', 'demo.ended': 'Demo ended. Results were discarded.', 'demo.you': 'You', 'demo.bots': 'Robots', 'demo.balance': 'Tournament balance', 'demo.time': 'Time remaining', 'demo.free': 'No entry fee, prize, account deduction or saved statistics.', 'demo.noTrades': 'No demo trades yet.', 'demo.tradePlaced': 'Demo trade opened.',
      'restore.title': 'Restore tournament balance?', 'restore.text': 'For $1, your tournament balance will return to $1,000. This can be used once per tournament.', 'restore.done': 'Tournament balance restored to $1,000.', 'restore.unavailable': 'Balance restoration is available only once when tournament balance is $0.',
      'admin.title': 'Admin panel', 'admin.subtitle': 'Restricted administration tools. All sensitive actions require the trusted admin backend.', 'admin.userSearch': 'Find user by user ID', 'admin.search': 'Search user', 'admin.userId': 'User ID', 'admin.balance': 'Trading balance', 'admin.setBalance': 'Set balance', 'admin.block': 'Block account', 'admin.unblock': 'Unblock account', 'admin.blocked': 'Blocked', 'admin.active': 'Active', 'admin.noUser': 'No user found for this ID.', 'admin.serverRequired': 'Admin backend is not configured. Admin changes are disabled until the trusted Cloud Functions are deployed.', 'admin.support': 'Support inbox', 'admin.withdrawals': 'Withdrawal requests', 'admin.archive': 'Processed archive', 'admin.process': 'Complete & archive', 'admin.reject': 'Reject request', 'admin.rejectText': 'Reject this request and have the secure backend record any required refund.', 'admin.pending': 'Under review', 'admin.requestInfo': 'Request details', 'admin.timeAgo': 'Requested', 'admin.requestNo': 'Request number', 'admin.reply': 'Reply to this message', 'admin.sendReply': 'Send company reply',
      'chat.title': 'Platform support', 'chat.welcome': 'Welcome! Support is available every day from 8:00 AM to 10:00 PM. Response time depends on current workload.', 'chat.placeholder': 'Write a message…', 'chat.send': 'Send', 'chat.reply': 'Reply', 'chat.copy': 'Copy', 'chat.reaction': 'React', 'chat.open': 'Open support chat', 'chat.close': 'Close chat', 'chat.company': 'PULSE ARENA Support', 'chat.you': 'You', 'chat.empty': 'No messages yet. Send us a message and we will reply here.', 'chat.offline': 'Messages are saved to your account when the support database is configured.',
      'wallet.depositTitle': 'Deposit funds', 'wallet.depositNotice': 'Only TRON TRC20 deposits are shown on this page.', 'wallet.depositAmount': 'Amount to send (USD)', 'wallet.depositAddress': 'Deposit address', 'wallet.depositNetwork': 'Network', 'wallet.depositExact': 'The amount sent must match the entered amount exactly to the cent or the funds may be lost.', 'wallet.depositWait': 'A deposit is not credited automatically until server-side blockchain verification is deployed. Do not transfer funds from this preview page.', 'wallet.copyAddress': 'Copy address', 'wallet.depositPending': 'Deposit request saved as pending.',
      'wallet.withdrawTitle': 'Withdraw funds', 'wallet.withdrawNotice': 'Crypto withdrawals only. Minimum $10. A 10% fee is applied; delivery time may take several days.', 'wallet.currency': 'Asset', 'wallet.network': 'Network', 'wallet.address': 'Crypto address', 'wallet.amount': 'Amount (USD)', 'wallet.fee': '10% fee', 'wallet.net': 'You will receive', 'wallet.submitRequest': 'Submit withdrawal request', 'wallet.confirmAddress': 'Confirm withdrawal details', 'wallet.irreversible': 'Incorrect address or network may result in permanent loss. Funds are non-refundable. This request cannot be cancelled.', 'wallet.confirmOk': 'I understand — continue', 'wallet.waitSeconds': 'Wait {n}s', 'wallet.requestSent': 'Withdrawal request created', 'wallet.minimum': 'Minimum withdrawal is $10.', 'wallet.historyWithdrawals': 'Withdrawals', 'wallet.historyDeposits': 'Deposits', 'wallet.requestStatus': 'Status', 'wallet.requestNumber': 'Request number', 'wallet.status.under_review': 'Under review', 'wallet.status.completed': 'Completed', 'wallet.status.rejected': 'Rejected', 'wallet.status.pending': 'Pending', 'wallet.noRequests': 'No requests yet.', 'wallet.timeSince': 'Elapsed',
      'security.lockTitle': 'Account security check', 'security.password': 'Account password', 'security.passwordHint': 'Password hint', 'security.pin': 'Six-digit PIN', 'security.passLost': 'If this password is lost, the account cannot be recovered for security reasons. The company bears no risk. Save it somewhere safe.', 'security.setPassword': 'Set account password', 'security.changePin': 'Set or change PIN', 'security.passwordSaved': 'Password lock set on this device.', 'security.pinSaved': 'PIN saved on this device.', 'security.deviceOnly': 'These extra locks are device-local and do not secure server requests.', 'security.enterPassword': 'Enter your account password to continue.', 'security.enterPin': 'Enter your six-digit PIN to unlock this site.', 'security.wrong': 'That password or PIN did not match.', 'security.passwordSet': 'Password lock configured', 'security.pinSet': 'PIN configured', 'security.passwordLength': 'Use at least 8 characters.', 'security.pinLength': 'PIN must contain exactly six digits.', 'security.setupHint': 'Set an extra password after Google sign-in. It is stored only on this device.', 'security.hintRequired': 'Add a password hint with at least three characters.', 'security.setPin': 'Set PIN', 'security.currentPin': 'Current PIN', 'security.newPin': 'New PIN', 'security.removePin': 'Disable PIN', 'security.pinRemoved': 'PIN disabled on this device.', 'security.pinEnabled': 'A six-digit PIN is required when this site opens.', 'security.pinDisabled': 'Optional. Ask for a six-digit PIN every time this site opens.', 'security.passwordConfigured': 'Required after Google sign-in on this device.',
      'avatar.zoom': 'Zoom', 'avatar.drag': 'Drag the photo to choose the visible circular crop.', 'chart.tools': 'Chart tools', 'chart.cursor': 'Cursor', 'chart.hline': 'Horizontal line', 'chart.vline': 'Vertical line', 'chart.fib': 'Fibonacci levels', 'chart.rect': 'Rectangle area', 'chart.clear': 'Clear drawings', 'chart.clearConfirm': 'Remove all saved chart drawings from this device?', 'chart.clickToPlace': 'Click or tap the chart to place the selected tool.', 'chart.fibStart': 'Tap the chart twice to place Fibonacci levels.', 'chart.rectStart': 'Tap twice to draw a rectangle.', 'chart.drawings': 'Drawings', 'tr.openedFor': 'Open for',
      'err.generic': 'Something went wrong. Please try again.', 'err.network': 'Network error. Check your connection and try again.', 'err.session_expired': 'Session expired. Please sign in again.',
      'err.server_unavailable': 'Server unavailable. Please try again later.', 'err.backend_required': 'Secure payment processing is not configured. No transfer was submitted.', 'err.admin_backend_required': 'Secure admin functions are not configured. No account changes were made.', 'err.admin_required': 'This action is restricted to the administrator.', 'err.minimum_withdrawal': 'Minimum withdrawal is $10.', 'err.exact_cents': 'Enter an amount with exactly two decimal places.', 'err.invalid_withdrawal': 'Check the selected asset, network, and destination address.', 'err.restore_unavailable': 'Balance restoration is available only once when tournament balance is $0.', 'err.demo_not_live': 'Start the bot demo before placing a trade.', 'err.consent_required': 'Confirm that you are 18+ and accept the Terms and Privacy Policy before continuing.', 'err.insufficient': 'Insufficient balance.', 'err.invalid_amount': 'Invalid trade amount.',
      'err.invalid_asset': 'This asset is not available.', 'err.invalid_expiry': 'Invalid expiration time.', 'err.too_many_trades': 'Too many active trades.',
      'err.tournament_not_live': 'The tournament is not live.', 'err.expiry_after_end': 'This expiration is later than the tournament end.', 'err.not_found': 'Not found.',
      'err.already_joined': 'You have already joined this tournament.', 'err.registration_closed': 'Registration is closed.', 'err.registration_not_open': 'Registration has not opened yet.',
      'err.tournament_full': 'Tournament is full.', 'err.username_taken': 'This nickname is already taken.', 'err.avatar_type': 'Please choose a PNG, JPG, WEBP or GIF image.', 'err.avatar_size': 'The image is too large (max 8 MB).',
      'err.usernameFormat': '3–16 characters: Latin letters, digits, underscore.', 'err.usernameSame': 'This is already your nickname.',
      'err.subjectShort': 'Enter a subject (at least 3 characters).', 'err.messageShort': 'Message must be at least 10 characters.',
      'err.authFailed': 'Sign-in failed. Please try again.', 'err.unauthorizedDomain': 'This domain ({host}) is not authorised in Firebase. Add it under Authentication → Settings → Authorized domains.',
      'err.tooManyRequests': 'Too many attempts. Please wait a moment.', 'err.userDisabled': 'This account has been disabled.', 'err.providerDisabled': 'Google sign-in is not enabled in the Firebase project.'
    },

    ru: {
      'a11y.skip': 'Перейти к содержимому',
      'aria.nav': 'Основная навигация', 'aria.collapse': 'Свернуть / развернуть меню', 'aria.language': 'Язык интерфейса', 'aria.profileMenu': 'Меню профиля',
      'brand.tag': 'Соревновательная торговая игра для каждого',
      'hero.title': 'ЧИТАЙ РЫНОК. ОБЫГРАЙ ИГРОКОВ.',
      'hero.text': 'Участвуйте в торговых турнирах, совершайте сделки и поднимайтесь в рейтинге.',
      'hero.explore': 'СМОТРЕТЬ ТУРНИРЫ', 'hero.how': 'КАК ЭТО РАБОТАЕТ',

      'auth.p1': 'Короткие турниры по 15 минут с одинаковым стартовым капиталом',
      'auth.p2': 'Профессиональный терминал с графиками и шестью OTC-активами',
      'auth.p3': 'Торговый аккаунт начинается с $0. Стартовый капитал турнира начисляется отдельно.',
      'auth.title': 'Создайте аккаунт игрока', 'auth.subtitle': 'Безопасный вход через Google.',
      'auth.google': 'Продолжить через Google',
      'auth.terms.pre': 'Продолжая, вы подтверждаете, что вам есть 18 лет, и принимаете', 'auth.terms.link': 'Условия использования', 'auth.terms.and': 'и', 'auth.privacy.link': 'Политику конфиденциальности',

      'nav.home': 'Главная', 'nav.dashboard': 'Главная', 'nav.tournaments': 'Турниры', 'nav.trading': 'Торговля', 'nav.leaderboard': 'Рейтинг', 'nav.profile': 'Профиль',
      'nav.wallet': 'Кошелёк', 'nav.settings': 'Настройки', 'nav.support': 'Поддержка', 'nav.notifications': 'Уведомления', 'nav.logout': 'Выйти',
      'user.status': 'Проверенный игрок',
      'topbar.balance': 'Баланс', 'topbar.demo': 'ДЕМО',
      'search.placeholder': 'Поиск по страницам, активам, турнирам', 'search.page': 'Страница', 'search.asset': 'Актив', 'search.tournament': 'Турнир', 'search.none': 'Ничего не найдено',

      'common.all': 'Все', 'common.cancel': 'Отмена', 'common.cancelUp': 'ОТМЕНА', 'common.close': 'Закрыть', 'common.confirm': 'Подтвердить', 'common.done': 'Готово',
      'common.edit': 'Изменить', 'common.manage': 'Управлять', 'common.retry': 'Повторить', 'common.save': 'Сохранить', 'common.viewAll': 'Показать все',

      'u.s': 'с', 'u.m': 'м', 'u.h': 'ч', 'u.d': 'д', 'u.min': 'мин',
      'status.upcoming': 'Скоро', 'status.registration': 'Регистрация открыта', 'status.closed': 'Регистрация закрыта', 'status.live': 'Идёт сейчас', 'status.completed': 'Завершён',
      'tab.upcoming': 'Скоро', 'tab.registration': 'Регистрация', 'tab.live': 'Идут сейчас', 'tab.completed': 'Завершённые',

      'dash.current': 'Текущий турнир', 'dash.markets': 'Рынки', 'dash.stats': 'Статистика игрока', 'dash.leaderboard': 'Рейтинг',
      'dash.recent': 'Последние результаты', 'dash.noResults': 'Пока нет результатов', 'dash.noResultsText': 'Здесь появятся ваши завершённые турниры.',

      'stat.total': 'Всего турниров', 'stat.wins': 'Победы', 'stat.winRate': 'Процент побед', 'stat.best': 'Лучший результат', 'stat.rating': 'Рейтинг', 'stat.rank': 'Место',

      't.type': 'Спринт-турнир', 't.subtitle': 'Одинаковый капитал у всех игроков. Побеждает лучшая доходность за 15 минут.',
      't.entry': 'Взнос', 't.players': 'Игроки', 't.prizePool': 'Призовой фонд', 't.upTo': 'до {v}', 't.duration': 'Длительность', 't.startBalance': 'Стартовый баланс', 't.startTime': 'Начало',
      't.distribution': 'Распределение призов', 't.places': 'Места', 't.place': 'Место', 't.estimate': 'Оценка',
      't.startsIn': 'До старта', 't.ended': 'Завершён', 't.regOpensIn': 'Регистрация откроется через',
      't.join': 'ВСТУПИТЬ В ТУРНИР', 't.entered': 'Вы участвуете', 't.full': 'Мест нет', 't.regClosed': 'Регистрация закрыта',
      't.enterTerminal': 'ПЕРЕЙТИ В ТЕРМИНАЛ', 't.viewLive': 'Смотреть', 't.results': 'РЕЗУЛЬТАТЫ', 't.details': 'Подробнее',
      't.emptyTitle': 'Нет доступных турниров', 't.emptyText': 'В этой категории сейчас нет турниров.',
      't.feeNote': 'Все собранные взносы формируют объявленный призовой фонд.',
      't.fairTitle': 'Решает сервер', 't.fairText': 'В рабочей версии взносы, призовые фонды, результаты сделок и рейтинги проверяет и фиксирует только доверенный сервер. Здесь показаны оценки.',
      'live.endsIn': 'До конца',

      'td.back': 'Все турниры', 'td.overview': 'Обзор', 'td.rules': 'Правила', 'td.conditions': 'Условия участия', 'td.restrictions': 'Ограничения торговли',
      'td.participants': 'Участники', 'td.standings': 'Таблица в реальном времени', 'td.noPlayers': 'Участников пока нет', 'td.noPlayersText': 'Станьте первым участником этого турнира.',
      'td.moreWillJoin': 'Отсчёт до старта начнётся, только когда вступят не менее трёх реальных игроков. В реальных турнирах ботов нет.',
      'td.notFound': 'Турнир не найден', 'td.notFoundText': 'Этот турнир не существует или больше недоступен.',
      'td.prizeNeedPlayers': 'Призы рассчитываются, когда зарегистрировано минимум {minp} игрока.',
      'td.serverAuth': 'Это только оценка. Итоговые призы рассчитывает сервер.',
      'td.rule1': 'Каждый игрок начинает с одинаковым турнирным балансом {bal}.',
      'td.rule2': 'Турнир длится {min} минут. Побеждает игрок с наибольшим итоговым балансом.',
      'td.rule3': 'В турнире до {max} мест; требуется не менее {minp} реальных игроков.',
      'td.rule4': 'Все собранные взносы формируют призовой фонд.',
      'td.rule5': 'Рейтинг рассчитывает сервер только по официальным ценам.',
      'td.rule6': 'В реальных турнирах участвуют только реальные игроки, ботов нет.',
      'td.cond1': 'Взнос {fee} списывается с баланса сразу после вступления.',
      'td.cond2': 'Один вход на аккаунт.',
      'td.cond3': 'Отсчёт до старта начинается, только когда вступят не менее трёх игроков.',
      'td.cond4': 'Можно выйти и сразу вернуть взнос не позднее чем за две минуты до старта.',
      'td.restr1': 'Сделки используют только турнирный баланс, а не баланс торгового аккаунта.',
      'td.restr2': 'Сделки должны истекать до окончания турнира.',
      'td.restr3': 'Не более {max} активных сделок одновременно.',
      'td.restr4': 'Если турнирный баланс упадёт до $0, его один раз можно восстановить до $1 000 за $1.',

      'join.title': 'Подтверждение участия', 'join.balance': 'Текущий баланс', 'join.afterBalance': 'Баланс после взноса',
      'join.r1': 'Все начинают с турнирного капитала {bal} и торгуют {min} минут.',
      'join.r2': 'Все собранные взносы формируют объявленный призовой фонд.',
      'join.r3': 'Взнос можно вернуть не позднее чем за две минуты до запланированного старта.',
      'join.r4': 'Результаты и выплаты фиксирует сервер.',
      'join.confirmText': 'Я ознакомился с правилами и подтверждаю участие.', 'join.confirm': 'ПОДТВЕРДИТЬ УЧАСТИЕ',
      'join.success': 'Вы в турнире!', 'join.successText': 'Участие в турнире {name} подтверждено. Готовьтесь к старту.',
      'leave.btn': 'Отменить участие', 'leave.title': 'Отменить участие?', 'leave.text': 'Взнос {fee} будет возвращён на ваш баланс.', 'leave.confirm': 'Отменить участие', 'leave.done': 'Участие отменено, взнос возвращён',

      'res.position': 'Место', 'res.finalBalance': 'Итоговый баланс', 'res.return': 'Общая доходность', 'res.prize': 'Приз', 'res.finalBoard': 'Итоговая таблица',
      'res.modalTitle': 'Турнир завершён', 'res.credited': 'Приз зачислен на ваш баланс.', 'res.noPrize': 'В этот раз без приза. Результат учтён в вашем рейтинге.',

      'lb.subtitle': 'Рейтинг строится по завершённым турнирам.', 'lb.rank': 'Место', 'lb.player': 'Игрок', 'lb.points': 'Очки', 'lb.pts': 'очк.', 'lb.wins': 'Победы', 'lb.you': 'ВЫ',
      'lb.yourPosition': 'Ваша позиция', 'lb.p.day': 'За день', 'lb.p.week': 'За неделю', 'lb.p.month': 'За месяц', 'lb.p.all': 'За всё время',
      'lb.emptyTitle': 'Пока нет игроков в рейтинге', 'lb.emptyText': 'Завершите турнир, чтобы попасть в рейтинг.',
      'lb.botHint': 'Боты есть только в отдельном демо-турнире без рейтинга. В реальных турнирах ботов нет.',

      'profile.registered': 'Регистрация', 'profile.bestResult': 'Лучший результат', 'profile.losses': 'Поражения', 'profile.copied': 'ID игрока скопирован',
      'profile.activity': 'Последняя активность', 'profile.noActivity': 'Пока нет активности', 'profile.noActivityText': 'Здесь появятся ваши операции и результаты.',
      'profile.noHistory': 'Истории турниров нет', 'profile.noHistoryText': 'Вступите в первый турнир, чтобы начать историю.',
      'profile.achievements': 'Достижения', 'profile.localOnly': 'Профиль сохранён только на этом устройстве: сервер недоступен.',
      'profile.tab.overview': 'Обзор', 'profile.tab.history': 'История турниров', 'profile.tab.stats': 'Торговая статистика', 'profile.tab.ach': 'Достижения',
      'tr.date': 'Дата', 'tr.asset': 'Актив',
      'ps.trades': 'Закрытых сделок', 'ps.winRate': 'Доля выигрышных', 'ps.won': 'Выигрышные сделки', 'ps.lost': 'Проигрышные сделки', 'ps.pnl': 'Чистый результат', 'ps.bestTrade': 'Лучшая сделка',
      'ps.empty': 'Нет торговой статистики', 'ps.emptyText': 'Совершите первую сделку в терминале.',
      'avatar.change': 'Сменить аватар', 'avatar.remove': 'Удалить', 'avatar.title': 'Новый публичный аватар', 'avatar.hint': 'Это изображение видят другие игроки. Оно будет обрезано до квадрата.',
      'avatar.saved': 'Аватар обновлён', 'avatar.removed': 'Аватар удалён',
      'name.title': 'Изменить никнейм', 'name.label': 'Никнейм', 'name.hint': '3–16 символов: латиница, цифры и подчёркивание. Виден другим игрокам.', 'name.saved': 'Никнейм обновлён',

      'ach.first_win.name': 'Первая победа', 'ach.first_win.desc': 'Выиграйте турнир.',
      'ach.rising.name': 'Восходящий игрок', 'ach.rising.desc': 'Наберите 30 очков рейтинга.',
      'ach.ten.name': 'Десять турниров', 'ach.ten.desc': 'Завершите 10 турниров.',
      'ach.top10.name': 'Топ-10', 'ach.top10.desc': 'Войдите в десятку лучших в турнире с 10+ игроками.',
      'ach.perfect.name': 'Идеальный забег', 'ach.perfect.desc': 'Выиграйте все сделки в турнире (минимум 3 сделки).',
      'ach.consistent.name': 'Стабильный трейдер', 'ach.consistent.desc': 'Выиграйте 10 сделок при доле побед от 55%.',
      'ach.unlocked': 'Получено', 'ach.unlockedCount': 'получено',

      'wallet.subtitle': 'Баланс торгового аккаунта, пополнения, выводы и история операций.', 'wallet.overview': 'Обзор', 'wallet.historyTab': 'Операции',
      'wallet.virtual': 'Баланс торгового аккаунта', 'wallet.virtualHint': 'Новый аккаунт начинается с $0. Стартовый капитал турнира учитывается отдельно.',
      'wallet.available': 'Доступно', 'wallet.inPlay': 'В открытых сделках', 'wallet.history': 'История баланса', 'wallet.noHistory': 'История баланса появится после первых операций.',
      'wallet.real': 'Торговый аккаунт', 'wallet.notConfigured': 'Нужна серверная обработка', 'wallet.realHint': 'Запросы в режиме предпросмотра не являются переводами. Подключите защищённый сервер перед приёмом депозитов и выводов.',
      'wallet.deposit': 'Пополнить', 'wallet.withdraw': 'Вывести', 'wallet.separate': 'Стартовый капитал турнира и баланс торгового аккаунта учитываются отдельно.',
      'wallet.unavailable': 'Нужна серверная обработка', 'wallet.unavailableText': 'В режиме предпросмотра деньги не переводятся. Подключите серверные функции и проверку платежей до приёма реальных переводов.',
      'wallet.recent': 'Последние операции', 'wallet.pending': 'В обработке', 'wallet.noPending': 'Нет операций в обработке', 'wallet.noPendingText': 'Ставки открытых сделок показываются здесь до расчёта.',
      'wallet.noTx': 'Нет операций', 'wallet.noTxText': 'Здесь появятся ваши операции.', 'wallet.closesAt': 'Закроется в',
      'tx.completed': 'Выполнено', 'tx.pending': 'В обработке',
      'tx.type.entry': 'Взнос в турнир', 'tx.type.reward': 'Награда за турнир', 'tx.type.deposit': 'Пополнение', 'tx.type.withdrawal': 'Вывод', 'tx.type.refund': 'Возврат', 'tx.type.bonus': 'Корректировка баланса', 'tx.type.restore': 'Восстановление турнирного баланса', 'tx.type.trade': 'Результат сделки',
      'tx.entry': 'Взнос в турнир {name}', 'tx.reward': 'Приз за {rank} место в {name}', 'tx.refund': 'Возврат взноса: {name}', 'tx.bonus': 'Корректировка баланса', 'tx.restore': 'Баланс турнира восстановлен: {name}', 'tx.trade': 'Сделка по {asset}',

      'notif.allRead': 'Все уведомления прочитаны.', 'notif.unread': 'Непрочитанных: {n}', 'notif.unreadTab': 'Непрочитанные', 'notif.markAll': 'Прочитать все', 'notif.markedAll': 'Все уведомления отмечены прочитанными', 'notif.new': 'Новое',
      'notif.emptyTitle': 'Нет уведомлений', 'notif.emptyText': 'Здесь появятся новости о турнирах, наградах и достижениях.',
      'notif.joined.title': 'Регистрация подтверждена', 'notif.joined.body': 'Вы вступили в турнир {name}.',
      'notif.soon.title': 'Турнир скоро начнётся', 'notif.soon.body': 'Турнир {name} начнётся меньше чем через минуту.',
      'notif.completed.title': 'Турнир завершён', 'notif.completed.body': '{name}: вы заняли {rank} место из {total}.',
      'notif.achievement.title': 'Новое достижение', 'notif.achievement.body': '{name}',
      'notif.rank.title': 'Вы поднялись в рейтинге', 'notif.rank.body': 'Ваша новая позиция — №{rank}.',
      'notif.reward.title': 'Награда зачислена', 'notif.reward.body': '{amount} за турнир {name} добавлены на торговый баланс.',
      'notif.welcome.title': 'Добро пожаловать в PULSE ARENA', 'notif.welcome.body': 'Баланс нового аккаунта — $0. Турнирный капитал учитывается отдельно.',
      'notif.refund.title': 'Взнос возвращён', 'notif.refund.body': 'Взнос за турнир {name} возвращён.',

      'set.subtitle': 'Аккаунт, оформление, язык, уведомления и безопасность.', 'set.account': 'Аккаунт', 'set.publicNote': 'Публичный аватар и никнейм', 'set.email': 'Эл. почта',
      'set.google': 'Аккаунт Google', 'set.password': 'Дополнительный пароль доступа', 'set.passwordHint': 'Локальная блокировка после входа через Google.', 'set.manageGoogle': 'Безопасность Google',
      'set.appearance': 'Оформление', 'set.dark': 'Тёмная тема', 'set.default': 'По умолчанию', 'set.light': 'Светлая тема', 'set.soon': 'Скоро', 'set.language': 'Язык',
      'set.sound': 'Звук', 'set.soundTrades': 'Звуки сделок', 'set.soundTradesHint': 'Мягкие звуки при открытии и закрытии сделки.',
      'set.notifications': 'Уведомления', 'set.nTournaments': 'Уведомления о турнирах', 'set.nTournamentsHint': 'Напоминания перед стартом вашего турнира.',
      'set.nResults': 'Уведомления о результатах', 'set.nResultsHint': 'Итоги сделок и турниров.', 'set.nNews': 'Новости продукта', 'set.nNewsHint': 'Новые функции и события.',
      'set.security': 'Безопасность', 'set.lastSignIn': 'Последний вход', 'set.thisDevice': 'Это устройство', 'set.signoutAll': 'Выйти на всех устройствах', 'set.signoutAllHint': 'Завершить все активные сессии.',
      'set.signoutAllUnavail': 'Разверните доверенную Cloud Function с Firebase Admin Auth revokeRefreshTokens(uid) и подключите к ней эту кнопку. Инструкции приведены в заметках по развёртыванию.',
      'set.sec1': 'Дополнительный пароль и шестизначный PIN — локальная блокировка интерфейса, а не замена серверной аутентификации.', 'set.sec2': 'Баланс и результаты должны защищаться серверными правилами и доверенными функциями.', 'set.sec3': 'Выходите из аккаунта на общих устройствах.',
      'set.danger': 'Опасная зона', 'reset.title': 'Сброс локальных данных', 'reset.hint': 'Удаляет локальные сделки, историю и турниры на этом устройстве. Баланс аккаунта остаётся $0, если администратор его не пополнил.',
      'reset.text': 'Все локальные сделки, операции, турниры и достижения будут удалены. Действие необратимо.', 'reset.confirm': 'Сбросить аккаунт', 'reset.done': 'Аккаунт сброшен',
      'logout.title': 'Выйти из аккаунта?', 'logout.text': 'Чтобы продолжить, придётся снова войти через Google.',

      'sup.subtitle': 'Ответы на вопросы, чат с поддержкой и статус системы.', 'sup.faq': 'Частые вопросы', 'sup.contact': 'Написать в поддержку', 'sup.subject': 'Тема', 'sup.message': 'Сообщение',
      'sup.send': 'Отправить', 'sup.sent': 'Сообщение отправлено', 'sup.status': 'Статус системы', 'sup.stAuth': 'Авторизация', 'sup.stProfile': 'Синхронизация профиля', 'sup.stMarket': 'Котировки', 'sup.stPay': 'Платежи',
      'sup.ok': 'Работает', 'sup.down': 'Недоступно', 'sup.local': 'Только локально', 'sup.legal': 'Правовая информация', 'sup.attribution': 'Графики работают на',
      'faq.q1': 'Как проходит турнир?', 'faq.a1': 'Каждый игрок получает одинаковый стартовый турнирный баланс $1 000 и торгует 15 минут. Побеждает тот, у кого итоговый баланс выше. Взнос — {fee}.',
      'faq.q2': 'Как пополнить аккаунт?', 'faq.a2': 'Новый торговый аккаунт начинается с $0. Для обработки пополнений и выводов требуется защищённый сервер.',
      'faq.q3': 'Есть ли приветственный подарок?', 'faq.a3': 'Нет. Новый торговый аккаунт начинается с $0. Стартовый капитал турнира учитывается отдельно.',
      'faq.q4': 'Как рассчитывается сделка?', 'faq.a4': 'Выберите ПОКУПКА / ВВЕРХ или ПРОДАЖА / ВНИЗ и время экспирации. В момент закрытия официальная цена сравнивается с ценой входа. Верный прогноз приносит доходность актива; при равной цене ставка возвращается.',
      'faq.q5': 'Что значит OTC?', 'faq.a5': 'OTC-активы котируются платформой круглосуточно. У каждого актива своя доходность.',
      'faq.q6': 'Как делятся призы?', 'faq.a6': '2–4 игрока: победитель забирает всё. 5–9 игроков: 70% / 30%. 10–30 игроков: 60% / 25% / 15%.',

      'how.title': 'Как работает PULSE ARENA', 'how.ok': 'ПОНЯТНО',
      'how.s1.t': 'Вступите в турнир', 'how.s1.d': 'Оплатите взнос и получите такой же стартовый турнирный баланс $1 000, как и остальные игроки.',
      'how.s2.t': 'Читайте рынок', 'how.s2.d': 'Откройте терминал, изучите график и совершайте сделки ПОКУПКА / ВВЕРХ или ПРОДАЖА / ВНИЗ с выбранной экспирацией.',
      'how.s3.t': 'Обыграйте игроков', 'how.s3.d': 'Когда таймер закончится, игрок с наибольшим балансом получит основную часть призового фонда.',
      'how.s4.t': 'Поднимайтесь в рейтинге', 'how.s4.d': 'Зарабатывайте рейтинг, очки и достижения и добирайтесь до вершины таблицы лидеров.',
      'how.note': 'Капитал турнира отделён от торгового аккаунта. Для реальных балансов и призов требуется доверенный сервер.',
      'terms.title': 'Условия использования', 'privacy.title': 'Политика конфиденциальности', 'legal.demoNote': 'Краткая версия для демонстрационного релиза. Полный юридический текст необходимо проверить перед запуском.',
      'terms.body': 'PULSE ARENA предоставляет торговые функции и турниры. Балансы и платёжные запросы обрабатываются только при подключённом доверенном сервере и платёжных интеграциях.\n\nВам должно быть не менее 18 лет. Вы отвечаете за безопасность своего аккаунта Google.\n\nРезультаты турниров, рейтинги и награды должны проверяться сервером платформы. Попытки манипулировать ценами, балансами или результатами могут привести к блокировке аккаунта.\n\nСервис предоставляется «как есть». Функции, активы и выплаты могут меняться.',
      'privacy.body': 'Мы используем вход через Google, чтобы идентифицировать вас. Мы храним ваш публичный никнейм и аватар, чтобы другие игроки могли их видеть.\n\nВаша почта нужна только для идентификации аккаунта и никогда не показывается другим игрокам.\n\nИгровые данные хранятся в вашем браузере, а в рабочей версии — на защищённых серверах. Вы можете сбросить игровые данные в настройках.',

      'tr.assets': 'OTC-активы', 'tr.open': 'Открыт', 'tr.timeframe': 'Таймфрейм', 'tr.chartType': 'Тип графика', 'ct.candles': 'Свечи', 'ct.bars': 'Бары', 'ct.line': 'Линия', 'ct.area': 'Зона',
      'tf.seconds': 'Секунды', 'tf.minutes': 'Минуты', 'tf.hours': 'Часы', 'tf.days': 'Дни',
      'tr.vol': 'Объём', 'tr.candleLeft': 'Время до закрытия свечи', 'tr.endTitle': 'Вы достигли конца истории графика', 'tr.endText': 'Для этого таймфрейма доступно только {n} свечей.', 'tr.goLatest': 'К текущему времени',
      'tr.controls': 'Панель торговли', 'tr.acctMain': 'Основной', 'tr.acctTournament': 'Турнир', 'tr.acctTournamentOff': 'Доступно, пока вы участвуете в идущем турнире', 'tr.tBalance': 'Турнирный баланс', 'tr.available': 'Доступный баланс',
      'tr.switchToTournament': 'Торговать в турнире', 'tr.expiration': 'Экспирация', 'tr.closesAt': 'закроется в', 'tr.amount': 'Сумма', 'tr.decrease': 'Уменьшить сумму', 'tr.increase': 'Увеличить сумму',
      'tr.payout': 'Доходность', 'tr.profit': 'Прибыль', 'tr.buyUp': 'ПОКУПКА / ВВЕРХ', 'tr.sellDown': 'ПРОДАЖА / ВНИЗ',
      'tr.settleNote': 'Сделки закрываются по официальной OTC-цене в момент экспирации. При равной цене ставка возвращается.',
      'tr.positions': 'Открытые позиции', 'tr.history': 'История сделок', 'tr.noPositions': 'Нет открытых позиций', 'tr.noPositionsText': 'Совершите сделку ПОКУПКА или ПРОДАЖА, и она появится здесь.',
      'tr.noHistory': 'Сделок нет', 'tr.noHistoryText': 'Здесь появятся ваши завершённые сделки.', 'tr.entry': 'Вход', 'tr.exit': 'Выход', 'tr.now': 'Сейчас', 'tr.potential': 'Потенциал', 'tr.result': 'Результат',
      'hf.all': 'Все', 'hf.win': 'Выигрышные', 'hf.loss': 'Проигрышные', 'hf.active': 'Активные', 'hs.active': 'Активна', 'hs.won': 'Выигрыш', 'hs.lost': 'Проигрыш', 'hs.draw': 'Ничья',
      'dir.up': 'ПОКУПКА', 'dir.down': 'ПРОДАЖА',
      'tr.toast.won': 'Сделка выиграна {amount}', 'tr.toast.lost': 'Сделка закрыта {amount}', 'tr.toast.draw': 'Сделка закрыта по цене входа. Ставка возвращена.', 'tr.settledAway': 'Сделок рассчитано, пока вас не было: {n}',
      'net.restored': 'Соединение восстановлено',

      't.waitingPlayers': 'Ожидание игроков', 't.playersNeeded': 'Нужно ещё: {n}', 't.leaveLocked': 'Выход заблокирован менее чем за две минуты до старта.', 'td.noBots': 'Это реальный турнир. Боты не участвуют.',
      'demo.title': 'Демо с ботами', 'demo.subtitle': 'Личный симуляционный турнир без рейтинга. Он не сохраняется и не влияет на аккаунт.', 'demo.start': 'Начать турнир с ботами', 'demo.end': 'Завершить турнир', 'demo.waiting': 'Начните демо-турнир с ботами, когда будете готовы.', 'demo.active': 'Идёт демо-турнир', 'demo.restore': 'Один раз восстановить до $1 000', 'demo.restoreDone': 'Демо-баланс восстановлен один раз. Средства не списывались.', 'demo.ended': 'Демо завершено. Результаты удалены.', 'demo.you': 'Вы', 'demo.bots': 'Роботы', 'demo.balance': 'Турнирный баланс', 'demo.time': 'Осталось времени', 'demo.free': 'Без взноса, призов, списаний с аккаунта и сохранения статистики.', 'demo.noTrades': 'Демо-сделок пока нет.', 'demo.tradePlaced': 'Демо-сделка открыта.',
      'restore.title': 'Восстановить турнирный баланс?', 'restore.text': 'За $1 турнирный баланс восстановится до $1 000. Это можно сделать один раз за турнир.', 'restore.done': 'Турнирный баланс восстановлен до $1 000.', 'restore.unavailable': 'Восстановление доступно один раз, только когда турнирный баланс равен $0.',
      'admin.title': 'Панель администратора', 'admin.subtitle': 'Инструменты доступны только администратору. Для важных действий требуется доверенный сервер.', 'admin.userSearch': 'Найти пользователя по user ID', 'admin.search': 'Найти пользователя', 'admin.userId': 'ID пользователя', 'admin.balance': 'Торговый баланс', 'admin.setBalance': 'Изменить баланс', 'admin.block': 'Заблокировать аккаунт', 'admin.unblock': 'Разблокировать аккаунт', 'admin.blocked': 'Заблокирован', 'admin.active': 'Активен', 'admin.noUser': 'Пользователь с таким ID не найден.', 'admin.serverRequired': 'Сервер администратора не настроен. Изменения доступны после развёртывания доверенных Cloud Functions.', 'admin.support': 'Обращения в поддержку', 'admin.withdrawals': 'Заявки на вывод', 'admin.archive': 'Архив обработанных', 'admin.process': 'Завершить и архивировать', 'admin.reject': 'Отклонить заявку', 'admin.rejectText': 'Отклонить заявку. Защищённый сервер должен записать необходимый возврат средств.', 'admin.pending': 'На проверке', 'admin.requestInfo': 'Детали заявки', 'admin.timeAgo': 'Создана', 'admin.requestNo': 'Номер заявки', 'admin.reply': 'Ответить на это сообщение', 'admin.sendReply': 'Отправить ответ компании',
      'chat.title': 'Поддержка платформы', 'chat.welcome': 'Добро пожаловать! Поддержка работает ежедневно с 8:00 до 22:00. Время ответа зависит от текущей нагрузки.', 'chat.placeholder': 'Напишите сообщение…', 'chat.send': 'Отправить', 'chat.reply': 'Ответить', 'chat.copy': 'Копировать', 'chat.reaction': 'Реакция', 'chat.open': 'Открыть чат поддержки', 'chat.close': 'Закрыть чат', 'chat.company': 'Поддержка PULSE ARENA', 'chat.you': 'Вы', 'chat.empty': 'Сообщений пока нет. Напишите нам, и ответ появится здесь.', 'chat.offline': 'Сообщения сохраняются в аккаунте после подключения базы поддержки.',
      'wallet.depositTitle': 'Пополнение счёта', 'wallet.depositNotice': 'На этой странице указан только депозит в сети TRON TRC20.', 'wallet.depositAmount': 'Сумма перевода (USD)', 'wallet.depositAddress': 'Адрес для пополнения', 'wallet.depositNetwork': 'Сеть', 'wallet.depositExact': 'Сумма перевода должна точно совпадать с введённой до цента, иначе средства могут быть потеряны.', 'wallet.depositWait': 'Автоматическое зачисление не включено без серверной проверки блокчейна. Не отправляйте средства со страницы предпросмотра.', 'wallet.copyAddress': 'Скопировать адрес', 'wallet.depositPending': 'Заявка на пополнение сохранена.',
      'wallet.withdrawTitle': 'Вывод средств', 'wallet.withdrawNotice': 'Доступен только вывод в криптовалюте. Минимум $10. Комиссия 10%; обработка иногда занимает несколько дней.', 'wallet.currency': 'Актив', 'wallet.network': 'Сеть', 'wallet.address': 'Криптоадрес', 'wallet.amount': 'Сумма (USD)', 'wallet.fee': 'Комиссия 10%', 'wallet.net': 'К получению', 'wallet.submitRequest': 'Создать заявку на вывод', 'wallet.confirmAddress': 'Подтвердите данные вывода', 'wallet.irreversible': 'Неверный адрес или сеть могут привести к безвозвратной потере средств. Возврат невозможен. Заявку нельзя отменить.', 'wallet.confirmOk': 'Понимаю — продолжить', 'wallet.waitSeconds': 'Подождите {n} сек.', 'wallet.requestSent': 'Заявка на вывод создана', 'wallet.minimum': 'Минимальная сумма вывода — $10.', 'wallet.historyWithdrawals': 'Выводы', 'wallet.historyDeposits': 'Пополнения', 'wallet.requestStatus': 'Статус', 'wallet.requestNumber': 'Номер заявки', 'wallet.status.under_review': 'На проверке', 'wallet.status.completed': 'Завершена', 'wallet.status.rejected': 'Отклонена', 'wallet.status.pending': 'В ожидании', 'wallet.noRequests': 'Заявок пока нет.', 'wallet.timeSince': 'Прошло',
      'security.lockTitle': 'Проверка безопасности аккаунта', 'security.password': 'Пароль аккаунта', 'security.passwordHint': 'Подсказка к паролю', 'security.pin': 'Шестизначный PIN', 'security.passLost': 'Если пароль утерян, восстановить аккаунт по соображениям безопасности невозможно. Компания не несёт рисков. Сохраните пароль в надёжном месте.', 'security.setPassword': 'Задать пароль аккаунта', 'security.changePin': 'Задать или сменить PIN', 'security.passwordSaved': 'Парольная блокировка сохранена на этом устройстве.', 'security.pinSaved': 'PIN сохранён на этом устройстве.', 'security.deviceOnly': 'Эти блокировки действуют только на устройстве и не защищают серверные запросы.', 'security.enterPassword': 'Введите пароль аккаунта, чтобы продолжить.', 'security.enterPin': 'Введите шестизначный PIN, чтобы разблокировать сайт.', 'security.wrong': 'Пароль или PIN не подходит.', 'security.passwordSet': 'Пароль настроен', 'security.pinSet': 'PIN настроен', 'security.passwordLength': 'Используйте не менее 8 символов.', 'security.pinLength': 'PIN должен содержать ровно шесть цифр.', 'security.setupHint': 'Настройте дополнительный пароль после входа через Google. Он хранится только на этом устройстве.', 'security.hintRequired': 'Добавьте подсказку длиной не менее трёх символов.', 'security.setPin': 'Задать PIN', 'security.currentPin': 'Текущий PIN', 'security.newPin': 'Новый PIN', 'security.removePin': 'Отключить PIN', 'security.pinRemoved': 'PIN отключён на этом устройстве.', 'security.pinEnabled': 'При открытии сайта потребуется шестизначный PIN.', 'security.pinDisabled': 'Необязательно. Запрашивать PIN при каждом открытии сайта.', 'security.passwordConfigured': 'Запрашивается после входа через Google на этом устройстве.',
      'avatar.zoom': 'Масштаб', 'avatar.drag': 'Перетащите фото, чтобы выбрать область для круглого аватара.', 'chart.tools': 'Инструменты графика', 'chart.cursor': 'Курсор', 'chart.hline': 'Горизонтальная линия', 'chart.vline': 'Вертикальная линия', 'chart.fib': 'Уровни Фибоначчи', 'chart.rect': 'Прямоугольная область', 'chart.clear': 'Очистить рисунки', 'chart.clearConfirm': 'Удалить все сохранённые рисунки с графика на этом устройстве?', 'chart.clickToPlace': 'Нажмите или коснитесь графика, чтобы разместить инструмент.', 'chart.fibStart': 'Нажмите на график дважды, чтобы построить Фибоначчи.', 'chart.rectStart': 'Нажмите дважды, чтобы нарисовать область.', 'chart.drawings': 'Рисунки', 'tr.openedFor': 'Открыта',
      'err.generic': 'Что-то пошло не так. Попробуйте ещё раз.', 'err.network': 'Ошибка сети. Проверьте подключение и повторите попытку.', 'err.session_expired': 'Сессия истекла. Войдите снова.',
      'err.server_unavailable': 'Сервер недоступен. Попробуйте позже.', 'err.backend_required': 'Защищённая обработка платежей не настроена. Перевод не отправлен.', 'err.admin_backend_required': 'Защищённые функции администратора не настроены. Изменения аккаунта не внесены.', 'err.admin_required': 'Это действие доступно только администратору.', 'err.minimum_withdrawal': 'Минимальная сумма вывода — $10.', 'err.exact_cents': 'Укажите сумму точно до двух знаков после запятой.', 'err.invalid_withdrawal': 'Проверьте актив, сеть и адрес получателя.', 'err.restore_unavailable': 'Восстановление доступно один раз, только когда турнирный баланс равен $0.', 'err.demo_not_live': 'Сначала запустите демо-турнир с ботами.', 'err.consent_required': 'Подтвердите возраст 18+ и принятие Условий и Политики конфиденциальности.', 'err.insufficient': 'Недостаточно средств.', 'err.invalid_amount': 'Некорректная сумма сделки.',
      'err.invalid_asset': 'Этот актив недоступен.', 'err.invalid_expiry': 'Некорректное время экспирации.', 'err.too_many_trades': 'Слишком много активных сделок.',
      'err.tournament_not_live': 'Турнир сейчас не идёт.', 'err.expiry_after_end': 'Эта экспирация позже окончания турнира.', 'err.not_found': 'Не найдено.',
      'err.already_joined': 'Вы уже участвуете в этом турнире.', 'err.registration_closed': 'Регистрация закрыта.', 'err.registration_not_open': 'Регистрация ещё не открыта.',
      'err.tournament_full': 'В турнире нет свободных мест.', 'err.username_taken': 'Этот никнейм уже занят.', 'err.avatar_type': 'Выберите изображение PNG, JPG, WEBP или GIF.', 'err.avatar_size': 'Изображение слишком большое (максимум 8 МБ).',
      'err.usernameFormat': '3–16 символов: латиница, цифры, подчёркивание.', 'err.usernameSame': 'Это уже ваш никнейм.',
      'err.subjectShort': 'Укажите тему (не менее 3 символов).', 'err.messageShort': 'Сообщение должно быть не короче 10 символов.',
      'err.authFailed': 'Не удалось войти. Попробуйте ещё раз.', 'err.unauthorizedDomain': 'Домен ({host}) не авторизован в Firebase. Добавьте его в Authentication → Settings → Authorized domains.',
      'err.tooManyRequests': 'Слишком много попыток. Подождите немного.', 'err.userDisabled': 'Этот аккаунт отключён.', 'err.providerDisabled': 'Вход через Google не включён в проекте Firebase.'
    }
  };

  var KEY = 'pulse.lang';
  var lang = 'ru';

  function detect() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var c = String(list[i]).toLowerCase().slice(0, 2);
      if (c === 'ru') return 'ru';
      if (c === 'en') return 'en';
    }
    return 'ru';
  }
  function saved() { try { var v = localStorage.getItem(KEY); return DICT[v] ? v : null; } catch (e) { return null; } }

  function t(key, params) {
    var s = DICT[lang][key];
    if (s == null) s = DICT.en[key];
    if (s == null) return key;
    if (params) s = s.replace(/\{(\w+)\}/g, function (m, k) { return params[k] != null ? params[k] : m; });
    return s;
  }
  function apply(root) {
    root = root || document;
    var q = function (sel) { return root.querySelectorAll ? root.querySelectorAll(sel) : []; };
    Array.prototype.forEach.call(q('[data-i18n]'), function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    Array.prototype.forEach.call(q('[data-i18n-placeholder]'), function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder'))); });
    Array.prototype.forEach.call(q('[data-i18n-title]'), function (el) { el.setAttribute('title', t(el.getAttribute('data-i18n-title'))); });
    Array.prototype.forEach.call(q('[data-i18n-aria]'), function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
  }
  function setLang(l, silent) {
    if (!DICT[l]) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
    document.documentElement.lang = l;
    if (!silent) document.dispatchEvent(new CustomEvent('pulse:lang', { detail: l }));
  }

  window.I18N = {
    dict: DICT,
    t: t,
    apply: apply,
    detect: detect,
    getLang: function () { return lang; },
    locale: function () { return lang === 'ru' ? 'ru-RU' : 'en-US'; },
    setLang: setLang,
    init: function () { lang = saved() || detect(); document.documentElement.lang = lang; return lang; }
  };
  window.I18N.init();
})();
