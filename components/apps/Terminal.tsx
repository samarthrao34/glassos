import React, { useState, useRef, useEffect } from 'react';

const Terminal: React.FC = () => {
  const [history, setHistory] = useState<string[]>(['Welcome to GlassOS (Arch Linux x86_64)', 'Kernel: 6.8.9-arch1-1-glass', 'Type "help" for a list of commands.', '']);
  const [input, setInput] = useState('');
  const [isPasswordMode, setIsPasswordMode] = useState(false);
  const [pendingSudoCommand, setPendingSudoCommand] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isPasswordMode]);

  const processCommand = (cmd: string, asRoot: boolean = false) => {
      const args = cmd.trim().split(' ');
      const command = args[0].toLowerCase();
      let output: string[] = [];
      
      // Prompt prefix for the executed command output context if needed
      // but usually we just show the output.

      switch (command) {
        case 'help':
          output.push(
            'GNU bash, version 5.2.26(1)-release (x86_64-pc-linux-gnu)',
            'These shell commands are defined internally.  Type `help` to see this list.',
            '',
            '  neofetch    Display system info',
            '  clear       Clear terminal screen',
            '  pacman      Package manager utility',
            '  echo [txt]  Display text',
            '  whoami      Display current user',
            '  ls          List directory contents',
            '  uname -a    Print system information',
            '  sudo [cmd]  Execute command as root',
          );
          break;
        case 'clear':
          setHistory([]);
          return;
        case 'neofetch':
          const user = asRoot ? 'root' : 'sam';
          output.push(
            `                   -\`                    ${user}@glass-arch`,
            '                  .o+`                   ---------------',
            '                 `ooo/                   OS: GlassOS (Arch Base)',
            '                `+oooo:                  Kernel: 6.8.9-arch1-1-glass',
            '               `+oooooo:                 Uptime: 42 mins',
            '               -+oooooo+:                Packages: 1337 (pacman)',
            '             `/:-:++oooo+:               Shell: zsh 5.9',
            '            `/++++/+++++++:              Resolution: 1920x1080',
            '           `/++++++++++++++:             DE: GlassUI v1.0',
            '          `/+++ooooooooooooo/`           WM: ReactWM',
            '         ./ooosssso++osssssso+`          Theme: Frosted Glass',
            '        .oossssso-````/ossssss+`         Icons: FontAwesome',
            '       -osssssso.      :ssssssso.        Terminal: GlassTerm',
            '      :osssssss/        osssso+++.       CPU: Neural Core i9',
            '     /ossssssss/        +ssssooo/-       GPU: WebGL Renderer',
            '   `/ossssso+/:-        -:/+osssso+      Memory: 16384MiB',
            '  `+sso+:-`                 `.-/+oso:',
            ' `++:.                           `-/+/',
            ' .`                                 `'
          );
          break;
        case 'ls':
          if (asRoot) {
              output.push('Desktop  Documents  Downloads  Music  Pictures  Videos  Public  Templates  glass-config.json  root_secrets.txt');
          } else {
              output.push('Desktop  Documents  Downloads  Music  Pictures  Videos  Public  Templates  glass-config.json');
          }
          break;
        case 'whoami':
          output.push(asRoot ? 'root' : 'sam');
          break;
        case 'uname':
          output.push('Linux glass-arch 6.8.9-arch1-1-glass #1 SMP PREEMPT_DYNAMIC Thu, 02 May 2024 17:48:42 +0000 x86_64 GNU/Linux');
          break;
        case 'pacman':
           if (asRoot) {
               // Normal pacman behavior
               if (args[1] === '-Syu') {
                   output.push(':: Synchronizing package databases...',
                       ' core is up to date',
                       ' extra is up to date',
                       ' community is up to date',
                       ':: Starting full system upgrade...',
                       ' there is nothing to do'
                   );
               } else if (args[1] === '-S') {
                   if (args[2]) {
                      output.push(`resolving dependencies...`,
                      `looking for conflicting packages...`,
                      `Packages (1) ${args[2]}-1.0.0`,
                      ``,
                      `:: Proceed with installation? [Y/n] y`,
                      `(1/1) checking keys in keyring      [######################] 100%`,
                      `(1/1) checking package integrity    [######################] 100%`,
                      `(1/1) loading package files         [######################] 100%`,
                      `(1/1) checking for file conflicts   [######################] 100%`,
                      `(1/1) installing ${args[2]}         [######################] 100%`);
                   } else {
                       output.push('error: no targets specified (use -h for help)');
                   }
               }
               else {
                   output.push('pacman: syntax error');
               }
           } else {
               output.push('error: you cannot perform this operation unless you are root.');
           }
           break;
        case 'echo':
          output.push(args.slice(1).join(' '));
          break;
        default:
          output.push(`zsh: command not found: ${command}`);
      }
      setHistory(prev => [...prev, ...output]);
  }

  const handleInput = (cmd: string) => {
    if (isPasswordMode) {
        setIsPasswordMode(false);
        // PASSWORD CHECK
        if (cmd === '1479') {
            if (pendingSudoCommand && pendingSudoCommand.trim().length > 0) {
                // Execute command as root
                processCommand(pendingSudoCommand, true);
            } else {
                // If sudo was called without arguments
                setHistory(prev => [...prev, 'usage: sudo [command]']);
            }
        } else {
            setHistory(prev => [...prev, 'Sorry, try again.']);
        }
        setPendingSudoCommand(null);
        return;
    }

    const trimmed = cmd.trim();
    if (!trimmed) {
        setHistory(prev => [...prev, `[sam@glass-arch ~]$ `]);
        return;
    }

    // Echo command
    setHistory(prev => [...prev, `[sam@glass-arch ~]$ ${trimmed}`]);

    const args = trimmed.split(' ');
    if (args[0] === 'sudo') {
        setIsPasswordMode(true);
        setPendingSudoCommand(args.slice(1).join(' '));
        setHistory(prev => [...prev, '[sudo] password for sam:']);
    } else {
        processCommand(trimmed, false);
    }
  };

  return (
    <div className="h-full w-full bg-black/80 text-green-400 font-mono p-4 text-sm overflow-y-auto" onClick={() => document.getElementById('term-input')?.focus()}>
      {history.map((line, i) => (
        <div key={i} className="whitespace-pre-wrap leading-tight mb-1">{line}</div>
      ))}
      <div className="flex gap-2">
        {!isPasswordMode && <span className="text-cyan-400">[sam@glass-arch ~]$</span>}
        {isPasswordMode && <span className="text-white">Password: </span>}
        <input
          id="term-input"
          type={isPasswordMode ? "password" : "text"}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleInput(input);
              setInput('');
            }
          }}
          className="bg-transparent outline-none flex-1 text-white caret-white"
          autoFocus
          autoComplete="off"
        />
      </div>
      <div ref={endRef} />
    </div>
  );
};

export default Terminal;