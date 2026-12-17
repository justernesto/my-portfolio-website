(() => {
  'use strict';

  const terminal = document.querySelector('#terminal');
  const form = terminal.querySelector('form');
  const command = form.querySelector('input');
  const log = terminal.querySelector('[role="log"]');
  const source = terminal.querySelector('#term-from');
  const target = terminal.querySelector('#term-to');
  const scenario = terminal.querySelector('#term-scenario');
  const model = window.PortfolioNetworkModel;
  const lab = window.PortfolioNetworkLab;
  const { diagnose } = window.PortfolioDiagnostics;
  const { byId, findHost, devices, sites, scenarios } = model;
  const history = [];
  let position = 0;
  let draft = '';

  for (const site of sites) {
    const group = document.createElement('optgroup');
    group.label = site.name;
    for (const device of devices.filter(item => item.site === site.id)) {
      group.append(new Option(device.host, device.id));
    }
    source.append(group);
    target.append(group.cloneNode(true));
  }
  for (const item of scenarios) scenario.add(new Option(item.name, item.id));

  function syncControls() {
    const selected = lab.selection();
    source.value = selected.from;
    target.value = selected.to;
    scenario.value = selected.scenario;
    terminal.querySelector('#term-source-ip').textContent = byId.get(selected.from).ip;
    terminal.querySelector('#term-target-ip').textContent = byId.get(selected.to).ip;
    terminal.querySelector('#term-prompt').textContent = byId.get(selected.from).host;
    scenario.classList.toggle('has-fault', selected.scenario !== 'healthy');
  }

  function configure(changes) {
    lab.configure({ ...lab.selection(), ...changes });
    syncControls();
  }
  source.addEventListener('change', () => configure({ from: source.value }));
  target.addEventListener('change', () => configure({ to: target.value }));
  scenario.addEventListener('change', () => configure({ scenario: scenario.value }));

  function traceExample() {
    const route = lab.outageExample;
    const path = model.trace(route.from, route.to, route.scenario);
    const names = path.map(id => byId.get(id).name);
    return {
      text: 'Example · West Branch primary circuit down\n' + names.join(' → ')
        + '\nReached the app server via the backup WAN in ' + (path.length - 1) + ' hops.',
      route, routeLabel: 'Watch this trace in the lab'
    };
  }

  function hostList(filter) {
    const groups = sites.filter(site => !filter || site.id === filter);
    if (!groups.length) return { failed: true, text: 'Usage: hosts [hq | west | east | dc | wan]' };
    return {
      text: 'Use a short name, its .lab.test name, or the IP address.',
      groups
    };
  }

  function hostTable(site) {
    const table = document.createElement('table');
    table.className = 'term-hosts';
    table.createCaption().textContent = site.name;
    for (const device of devices.filter(item => item.site === site.id)) {
      const row = table.insertRow();
      row.insertCell().textContent = device.host;
      row.insertCell().textContent = device.ip;
      row.insertCell().textContent = device.name;
    }
    return table;
  }

  const portfolioCommands = ['whoami', 'projects', 'trace', 'experience', 'skills', 'resume', 'contact'];

  function responseFor(verb, args) {
    const selection = lab.selection();
    const value = args.join(' ');
    switch (verb) {
      case 'ping':
      case 'traceroute':
      case 'nslookup':
        return diagnose(verb, args, selection);
      case 'tracert':
        return diagnose('traceroute', args, selection);
      case 'trace':
        return args.length ? diagnose('traceroute', args, selection) : traceExample();
      case 'hosts':
        return hostList(value);
      case 'source':
      case 'target': {
        const endpoint = verb === 'source' ? 'from' : 'to';
        const device = value ? findHost(value) : byId.get(selection[endpoint]);
        if (!device) return { failed: true, text: 'Unknown ' + verb + '. Type hosts to list lab devices.' };
        configure({ [endpoint]: device.id });
        const label = verb === 'source' ? 'Source' : 'Target';
        return { text: label + ' · ' + device.fqdn + ' (' + device.ip + ')' };
      }
      case 'scenario': {
        const item = scenarios.find(entry => entry.id === value || entry.name.toLowerCase() === value);
        if (value && !item) return { failed: true, text: 'Unknown scenario. Type scenario for available options.' };
        if (item) {
          configure({ scenario: item.id });
          return { text: item.name + ' · ' + item.summary };
        }
        return {
          text: 'Active: ' + scenario.selectedOptions[0].text + '\nSelect a scenario to apply it to the lab.',
          commands: scenarios.map(entry => 'scenario ' + entry.id)
        };
      }
      case 'help':
        return {
          text: [
            'Network diagnostics · All traffic and timings are simulated.',
            'ping [-c 1–5] [host or IP]   Test reachability',
            'traceroute [host or IP]      List each device on the path',
            'nslookup [host or IP]        Look up an address or reverse record',
            'hosts [site]                 Show devices and addresses',
            'source [host or IP]          Show or set the starting device',
            'target [host or IP]          Show or set the destination',
            'scenario [id]                List or change lab conditions',
            'trace                        Try the West WAN failover example',
            '',
            'With no target, ping and traceroute use the selected IP. nslookup uses the selected hostname.',
            'Use ↑ and ↓ for history, clear to reset the display, or exit to close.'
          ].join('\n'),
          commands: ['ping app', 'traceroute dns', 'nslookup 10.40.0.20', ...portfolioCommands]
        };
      case 'whoami':
        return {
          text: 'Ernesto Cardenas · Systems Administrator at Carvana\nSan Bernardino, CA · Remote field services, networking, and AI for IT operations.\n\nPick a target and run a command above, or try typing ping app.',
          links: [['More about me', '#about']],
          commands: ['projects', 'trace', 'experience', 'contact']
        };
      case 'projects':
      case 'ls':
        return {
          text: 'Two AI tools, a network simulator, and hands-on systems labs.',
          links: [['Fielddesk', '#fielddesk'], ['Ops Copilot', '#ops-copilot'], ['All projects', '#work']]
        };
      case 'experience':
        return {
          text: Array.from(document.querySelectorAll('.experience-summary'), row => {
            const [dates, company, role] = row.children;
            return company.textContent + ' · ' + role.textContent + '\n' + dates.firstChild.textContent.trim();
          }).join('\n\n'),
          links: [['Work history', '#experience']]
        };
      case 'skills':
        return { text: 'Networking, systems administration, identity, security monitoring, and AI integration.', links: [['Technical skills', '#toolkit']] };
      case 'resume':
      case 'résumé':
        return { text: 'View my résumé or save a copy as a PDF.', links: [['View résumé', 'resume.html']] };
      case 'contact':
        return {
          text: 'Email me or get in touch on LinkedIn.',
          links: [['nesdancard@gmail.com', 'mailto:nesdancard@gmail.com'], ['LinkedIn', 'https://www.linkedin.com/in/nescardenas']]
        };
      default:
        return { failed: true, text: 'Unknown command. Type help for network and portfolio commands.' };
    }
  }

  function actionButton(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action);
    return button;
  }

  function printResult(input, result, context) {
    const entry = document.createElement('div');
    entry.className = 'terminal-entry';
    const echo = document.createElement('strong');
    echo.textContent = '$ ' + input;
    entry.append(echo);
    if (context) {
      const caption = document.createElement('span');
      caption.className = 'term-context';
      caption.textContent = 'From ' + context;
      entry.append(caption);
    }
    const output = document.createElement('p');
    output.textContent = result.text;
    if (result.failed) output.className = 'term-failure';
    entry.append(output);
    for (const site of result.groups || []) entry.append(hostTable(site));
    for (const [label, href] of result.links || []) {
      const link = document.createElement('a');
      link.textContent = label;
      link.href = href;
      if (href.startsWith('#')) {
        link.addEventListener('click', () => terminal.close());
      } else if (!href.startsWith('mailto:')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      entry.append(link);
    }
    if (result.route && result.route.from !== result.route.to) {
      // Retain this result's endpoints and incident even after the next command.
      const replay = actionButton(result.routeLabel, () => {
        terminal.close();
        lab.showTrace(result.route);
      });
      replay.className = 'term-replay';
      entry.append(replay);
    }
    if (result.retry) entry.append(actionButton(result.retry, () => run(result.retry)));
    if (result.commands) {
      const options = document.createElement('div');
      options.className = 'term-options';
      for (const name of result.commands) options.append(actionButton(name, () => run(name)));
      entry.append(options);
    }
    log.append(entry);
    if (log.childElementCount > 30) log.firstElementChild.remove();
    // Keep the start of a long report visible instead of jumping to its last row.
    log.scrollTop = entry.offsetTop;
  }

  function run(input) {
    const action = input.trim().toLowerCase();
    if (!action) return;
    command.value = '';
    draft = '';
    position = history.length;
    if (action === 'exit') {
      terminal.close();
      return;
    }
    if (action === 'clear') {
      log.replaceChildren();
      return;
    }
    const [verb, ...args] = action.split(/\s+/);
    const result = responseFor(verb, args);
    if (result.target) configure({ to: result.target });
    const context = result.route && result.route !== lab.outageExample
      ? byId.get(result.route.from).host + ' · ' + scenario.selectedOptions[0].text
      : '';
    if (history.at(-1) !== action) history.push(action);
    if (history.length > 30) history.shift();
    position = history.length;
    printResult(action, result, context);
  }

  function openTerminal() {
    syncControls();
    terminal.showModal();
    if (!log.childElementCount) run('whoami');
    if (window.matchMedia('(pointer: fine)').matches) command.focus({ preventScroll: true });
  }

  document.querySelectorAll('.screen-button, .nt-terminal').forEach(button =>
    button.addEventListener('click', openTerminal));
  document.querySelector('[data-nt-ping]').addEventListener('click', () => {
    openTerminal();
    run('ping ' + byId.get(lab.selectedDevice).ip);
  });
  function openLinkedTerminal() {
    if (location.hash === '#terminal' && !terminal.open) openTerminal();
  }
  window.addEventListener('hashchange', openLinkedTerminal);
  openLinkedTerminal();
  terminal.querySelector('.icon-button').addEventListener('click', () => terminal.close());
  terminal.addEventListener('click', event => {
    if (event.target === terminal) {
      const rect = terminal.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) terminal.close();
    }
  });
  for (const button of terminal.querySelectorAll('[data-command]')) {
    button.addEventListener('click', () => {
      const verb = button.dataset.command;
      const device = byId.get(target.value);
      if (verb === 'ping' || verb === 'traceroute') run(verb + ' ' + device.ip);
      else if (verb === 'nslookup') run(verb + ' ' + device.host);
      else run(verb);
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    run(command.value);
  });
  command.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (position === history.length) draft = command.value;
    position = Math.min(history.length, Math.max(0, position + (event.key === 'ArrowUp' ? -1 : 1)));
    command.value = history[position] ?? draft;
  });
})();
