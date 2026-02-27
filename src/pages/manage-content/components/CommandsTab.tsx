
import { useState, useRef, useEffect } from 'react';
import {
  getAllAccounts,
  getAccountByUsername,
  updateAccount,
} from '../../../utils/accountStorage';
import { addUranium, getUraniumBalance } from '../../../utils/uraniumStorage';
import {
  getShopPerks,
  addPurchasedPerk,
  getPurchasedPerks,
} from '../../../utils/shopStorage';

interface LogEntry {
  id: string;
  timestamp: Date;
  input: string;
  output: string;
  status: 'success' | 'error' | 'info';
}

const COMMAND_REFERENCE = [
  {
    syntax: 'give/@user/uranium=<amount>',
    description: 'Give a specific amount of Uranium to a user',
    example: 'give/@john/uranium=1000',
  },
  {
    syntax: 'give/@user/all',
    description: 'Give all perks + 99,999 Uranium to a user',
    example: 'give/@john/all',
  },
  {
    syntax: 'give/@user/perks',
    description: 'Unlock all shop perks for a user',
    example: 'give/@john/perks',
  },
  {
    syntax: 'set/@user/role=admin|guest',
    description: "Change a user's role to admin or guest",
    example: 'set/@john/role=admin',
  },
  {
    syntax: 'set/@user/restrict=true|false',
    description: 'Restrict or unrestrict a user account',
    example: 'set/@john/restrict=true',
  },
  {
    syntax: 'reset/@user/uranium',
    description: "Reset a user's Uranium balance to 0",
    example: 'reset/@john/uranium',
  },
  {
    syntax: 'ban/@user',
    description: 'Ban (restrict) a user from the platform',
    example: 'ban/@john',
  },
  {
    syntax: 'unban/@user',
    description: 'Unban (unrestrict) a user',
    example: 'unban/@john',
  },
  {
    syntax: 'list/users',
    description: 'List all registered users and their roles',
    example: 'list/users',
  },
  {
    syntax: 'list/perks',
    description: 'List all available perks in the shop',
    example: 'list/perks',
  },
];

export function executeAdminCommand(
  rawInput: string
): { output: string; status: 'success' | 'error' | 'info' } {
  const input = rawInput.trim().replace(/^\//, '');
  const parts = input.split('/');

  if (parts.length < 2) {
    return {
      output: `Unknown command: "${input}". Type "help" to see available commands.`,
      status: 'error',
    };
  }

  const action = parts[0].toLowerCase();

  // ── help ──────────────────────────────────────────────────────────────────
  if (action === 'help') {
    const lines = COMMAND_REFERENCE.map((c) => `  ${c.syntax}`).join('\n');
    return { output: `Available commands:\n${lines}`, status: 'info' };
  }

  // ── list ──────────────────────────────────────────────────────────────────
  if (action === 'list') {
    const target = parts[1]?.toLowerCase();
    if (target === 'users') {
      const accounts = getAllAccounts();
      if (accounts.length === 0) return { output: 'No users found.', status: 'info' };
      const lines = accounts.map((a) => {
        const bal = getUraniumBalance(a.id);
        return `  @${a.username} — role: ${a.role} | uranium: ${bal.balance.toLocaleString()} | restricted: ${a.restricted}`;
      });
      return { output: `Users (${accounts.length}):\n${lines.join('\n')}`, status: 'info' };
    }
    if (target === 'perks') {
      const perks = getShopPerks();
      if (perks.length === 0) return { output: 'No perks in shop.', status: 'info' };
      const lines = perks.map((p) => `  [${p.id}] ${p.name} — ${p.price.toLocaleString()} ⚛ (${p.type})`);
      return { output: `Shop Perks (${perks.length}):\n${lines.join('\n')}`, status: 'info' };
    }
    return {
      output: `Unknown list target: "${target}". Use "list/users" or "list/perks".`,
      status: 'error',
    };
  }

  // ── Commands that require @user ───────────────────────────────────────────
  const userPart = parts[1];
  if (!userPart || !userPart.startsWith('@')) {
    return {
      output: `Expected @username as second argument, got "${userPart}".`,
      status: 'error',
    };
  }
  const username = userPart.slice(1);
  const account = getAccountByUsername(username);
  if (!account) {
    return { output: `User "@${username}" not found.`, status: 'error' };
  }

  // ── give ──────────────────────────────────────────────────────────────────
  if (action === 'give') {
    const subCmd = parts[2]?.toLowerCase();
    if (!subCmd)
      return {
        output: 'Missing sub-command after username. E.g. give/@user/uranium=500',
        status: 'error',
      };

    if (subCmd.startsWith('uranium=')) {
      const amountStr = subCmd.split('=')[1];
      const amount = parseInt(amountStr, 10);
      if (isNaN(amount) || amount <= 0) {
        return {
          output: `Invalid uranium amount: "${amountStr}". Must be a positive integer.`,
          status: 'error',
        };
      }
      addUranium(account.id, amount, 'earn', `Admin grant to @${username}`);
      const newBal = getUraniumBalance(account.id);
      return {
        output: `✅ Gave ${amount.toLocaleString()} ⚛ Uranium to @${username}. New balance: ${newBal.balance.toLocaleString()} ⚛`,
        status: 'success',
      };
    }

    if (subCmd === 'all') {
      const perks = getShopPerks();
      perks.forEach((p) => addPurchasedPerk(account.id, p.id));
      addUranium(account.id, 99999, 'earn', `Admin grant (all) to @${username}`);
      const newBal = getUraniumBalance(account.id);
      return {
        output: `✅ Gave all ${perks.length} perks + 99,999 ⚛ Uranium to @${username}. New balance: ${newBal.balance.toLocaleString()} ⚛`,
        status: 'success',
      };
    }

    if (subCmd === 'perks') {
      const perks = getShopPerks();
      const already = getPurchasedPerks(account.id);
      const newOnes = perks.filter((p) => !already.includes(p.id));
      newOnes.forEach((p) => addPurchasedPerk(account.id, p.id));
      return {
        output: `✅ Unlocked ${newOnes.length} new perk(s) for @${username} (${already.length} already owned).`,
        status: 'success',
      };
    }

    return { output: `Unknown give sub-command: "${subCmd}".`, status: 'error' };
  }

  // ── set ───────────────────────────────────────────────────────────────────
  if (action === 'set') {
    const subCmd = parts[2]?.toLowerCase();
    if (!subCmd) return { output: 'Missing sub-command. E.g. set/@user/role=admin', status: 'error' };

    if (subCmd.startsWith('role=')) {
      const role = subCmd.split('=')[1] as 'admin' | 'guest';
      if (role !== 'admin' && role !== 'guest') {
        return { output: `Invalid role: "${role}". Must be "admin" or "guest".`, status: 'error' };
      }
      updateAccount(account.id, { role });
      return { output: `✅ Set @${username}'s role to "${role}".`, status: 'success' };
    }

    if (subCmd.startsWith('restrict=')) {
      const val = subCmd.split('=')[1];
      if (val !== 'true' && val !== 'false') {
        return { output: `Invalid value: "${val}". Must be "true" or "false".`, status: 'error' };
      }
      updateAccount(account.id, { restricted: val === 'true' });
      return {
        output: `✅ @${username} is now ${val === 'true' ? 'restricted' : 'unrestricted'}.`,
        status: 'success',
      };
    }

    return { output: `Unknown set sub-command: "${subCmd}".`, status: 'error' };
  }

  // ── reset ─────────────────────────────────────────────────────────────────
  if (action === 'reset') {
    const subCmd = parts[2]?.toLowerCase();
    if (subCmd === 'uranium') {
      const allBals = JSON.parse(localStorage.getItem('cinemium_uranium_data') || '{}');
      if (allBals[account.id]) {
        allBals[account.id].balance = 0;
        allBals[account.id].totalEarned = 0;
        allBals[account.id].totalSpent = 0;
        allBals[account.id].transactions = [];
        localStorage.setItem('cinemium_uranium_data', JSON.stringify(allBals));
      }
      return { output: `✅ Reset @${username}'s Uranium balance to 0.`, status: 'success' };
    }
    return { output: `Unknown reset target: "${subCmd}". Use "reset/@user/uranium".`, status: 'error' };
  }

  // ── ban / unban ───────────────────────────────────────────────────────────
  if (action === 'ban') {
    updateAccount(account.id, { restricted: true });
    return { output: `✅ @${username} has been banned.`, status: 'success' };
  }

  if (action === 'unban') {
    updateAccount(account.id, { restricted: false });
    return { output: `✅ @${username} has been unbanned.`, status: 'success' };
  }

  return {
    output: `Unknown command: "${action}". Type "help" to see available commands.`,
    status: 'error',
  };
}

const CommandsTab = () => {
  const [input, setInput] = useState('');
  const [log, setLog] = useState<LogEntry[]>([
    {
      id: 'init',
      timestamp: new Date(),
      input: '',
      output: 'Admin Command Terminal ready. Type a command or "help" to see all commands.',
      status: 'info',
    },
  ]);
  const [showReference, setShowReference] = useState(true);
  const logEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const commandHistory = useRef<string[]>([]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [log]);

  const runCommand = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    commandHistory.current.unshift(trimmed);
    if (commandHistory.current.length > 50) commandHistory.current.pop();
    setHistoryIndex(-1);

    const result = executeAdminCommand(trimmed);
    const entry: LogEntry = {
      id: `log_${Date.now()}`,
      timestamp: new Date(),
      input: trimmed,
      output: result.output,
      status: result.status,
    };
    setLog((prev) => [...prev, entry]);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      runCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(historyIndex + 1, commandHistory.current.length - 1);
      setHistoryIndex(next);
      setInput(commandHistory.current[next] ?? '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.max(historyIndex - 1, -1);
      setHistoryIndex(next);
      setInput(next === -1 ? '' : commandHistory.current[next] ?? '');
    }
  };

  const clearLog = () => {
    setLog([
      {
        id: 'cleared',
        timestamp: new Date(),
        input: '',
        output: 'Terminal cleared.',
        status: 'info',
      },
    ]);
  };

  const formatTime = (d: Date) =>
    d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const statusColor = (s: LogEntry['status']) => {
    if (s === 'success') return 'text-emerald-400';
    if (s === 'error') return 'text-red-400';
    return 'text-cyan-300';
  };

  const statusIcon = (s: LogEntry['status']) => {
    if (s === 'success') return 'ri-checkbox-circle-line';
    if (s === 'error') return 'ri-error-warning-line';
    return 'ri-information-line';
  };

  return (
    <div className="flex gap-6 h-[calc(100vh-260px)] min-h-[500px]">
      {/* ── Terminal Panel ── */}
      <div className="flex-1 flex flex-col bg-[#0a0a0a] border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#111] border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
            </div>
            <span className="text-gray-400 text-xs font-mono">admin@cinemium ~ command-terminal</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={clearLog}
              className="text-gray-500 hover:text-gray-300 text-xs font-mono px-2 py-1 rounded hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
            >
              clear
            </button>
            <button
              onClick={() => setShowReference((v) => !v)}
              className="text-gray-500 hover:text-gray-300 text-xs font-mono px-2 py-1 rounded hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {showReference ? 'hide ref' : 'show ref'}
            </button>
          </div>
        </div>

        {/* Log Output */}
        <div
          className="flex-1 overflow-y-auto p-4 font-mono text-sm space-y-3 cursor-text"
          onClick={() => inputRef.current?.focus()}
        >
          {log.map((entry) => (
            <div key={entry.id} className="space-y-1">
              {entry.input && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-600 text-xs select-none">{formatTime(entry.timestamp)}</span>
                  <span className="text-emerald-500 select-none">$</span>
                  <span className="text-white">{entry.input}</span>
                </div>
              )}
              <div className={`flex items-start gap-2 ${statusColor(entry.status)}`}>
                {entry.input && <span className="text-gray-600 text-xs select-none mt-0.5 w-[52px] shrink-0"></span>}
                <div className="flex items-start gap-1.5">
                  <i className={`${statusIcon(entry.status)} text-sm mt-0.5 shrink-0`}></i>
                  <pre className="whitespace-pre-wrap leading-relaxed text-xs">{entry.output}</pre>
                </div>
              </div>
            </div>
          ))}
          <div ref={logEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-gray-800 bg-[#0d0d0d] px-4 py-3 flex items-center gap-3">
          <span className="text-emerald-500 font-mono text-sm select-none shrink-0">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command... (↑↓ for history)"
            className="flex-1 bg-transparent text-white font-mono text-sm outline-none placeholder-gray-700 caret-emerald-400"
            autoFocus
            spellCheck={false}
            autoComplete="off"
          />
          <button
            onClick={runCommand}
            disabled={!input.trim()}
            className="px-4 py-1.5 rounded-md text-xs font-semibold font-mono transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
          >
            RUN
          </button>
        </div>
      </div>

      {/* ── Command Reference Panel ── */}
      {showReference && (
        <div className="w-80 shrink-0 flex flex-col bg-[#0d0d0d] border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800 bg-[#111] flex items-center gap-2">
            <i className="ri-book-2-line text-gray-400 text-sm"></i>
            <span className="text-gray-300 text-sm font-semibold">Command Reference</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {COMMAND_REFERENCE.map((cmd, i) => (
              <button
                key={i}
                onClick={() => {
                  setInput(cmd.example);
                  inputRef.current?.focus();
                }}
                className="w-full text-left p-3 rounded-lg bg-[#111] hover:bg-[#1a1a1a] border border-gray-800 hover:border-gray-700 transition-all duration-150 cursor-pointer group"
              >
                <div className="font-mono text-xs text-emerald-400 group-hover:text-emerald-300 mb-1 break-all">
                  {cmd.syntax}
                </div>
                <div className="text-gray-500 text-xs leading-relaxed">{cmd.description}</div>
                <div className="mt-1.5 flex items-center gap-1">
                  <span className="text-gray-700 text-xs">e.g.</span>
                  <span className="font-mono text-xs text-gray-500 group-hover:text-gray-400">{cmd.example}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="px-4 py-2 border-t border-gray-800">
            <p className="text-gray-700 text-xs font-mono text-center">Click any command to auto-fill</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommandsTab;
